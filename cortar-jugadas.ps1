# Toma el archivo de cortes que baja la app (cortes-....json), se baja el video
# de YouTube del partido y deja cada jugada en su carpeta: Goles, Contragolpes,
# Penales, Atajadas, Hombre de mas y Hombre de menos.
#
# Uso: doble clic en "CORTAR JUGADAS.bat", o arrastrar el .json encima.
#
# La primera vez descarga lo que falta (unos 100 MB). Despues es rapido.

param([string]$Archivo = "")

$ErrorActionPreference = "Continue"
$OutputEncoding = [Console]::OutputEncoding = [Text.Encoding]::UTF8
$env:PYTHONWARNINGS = "ignore"

function Titulo($t) {
    Write-Host ""
    Write-Host "  $t" -ForegroundColor Cyan
    Write-Host "  ---------------------------------------------------------"
}
function Paso($t)  { Write-Host "  $t" }
function Listo($t) { Write-Host "  $t" -ForegroundColor Green }
function Aviso($t) { Write-Host "  $t" -ForegroundColor Yellow }
function Frenar($t) {
    Write-Host ""
    Write-Host "  $t" -ForegroundColor Red
    Write-Host ""
    exit 1
}

Titulo "Cortar las jugadas del partido"

# --- 1. El archivo de cortes --------------------------------------------
if (-not $Archivo) {
    $desc = Join-Path $env:USERPROFILE "Downloads"
    $ult = Get-ChildItem -LiteralPath $desc -Filter "cortes-*.json" -File -ErrorAction SilentlyContinue |
           Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($ult) {
        $Archivo = $ult.FullName
        Paso "Uso el ultimo que bajaste: $($ult.Name)"
    } else {
        Write-Host "  Arrastra el archivo de cortes sobre este .bat, o pega aca su ubicacion."
        Write-Host "  (Es el que baja la app con el boton 'Bajar los cortes'.)"
        Write-Host ""
        $Archivo = Read-Host "  Archivo"
    }
}
$Archivo = $Archivo.Trim().Trim('"')
if (-not (Test-Path -LiteralPath $Archivo)) { Frenar "No encuentro ese archivo. Volve a intentar." }

try {
    $d = Get-Content -Raw -LiteralPath $Archivo -Encoding UTF8 | ConvertFrom-Json
} catch {
    Frenar "Ese archivo no se entiende. Tiene que ser el que baja la app con 'Bajar los cortes'."
}
if (-not $d.video)  { Frenar "El archivo no trae el link del video. Cargalo en la app y volve a bajarlo." }
if (-not $d.cortes -or @($d.cortes).Count -eq 0) { Frenar "El archivo no trae ninguna jugada marcada." }

$cortes = @($d.cortes)
$partido = if ($d.partido) { $d.partido } else { "Partido" }
Paso "Partido: $partido"
Paso "Jugadas para cortar: $($cortes.Count)"

# --- 2. Herramientas -----------------------------------------------------
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Frenar "Falta Python. Instalalo desde la Microsoft Store (buscalo como 'Python 3') y volve a correr esto."
}
function AsegurarPaquete($modulo, $paquete, $queEs) {
    & python -c "import $modulo" 2>$null
    if ($LASTEXITCODE -ne 0) {
        Paso "Instalando $queEs (una sola vez, puede tardar unos minutos)..."
        & python -m pip install --quiet --disable-pip-version-check --upgrade $paquete 2>&1 | Out-Null
        & python -c "import $modulo" 2>$null
        if ($LASTEXITCODE -ne 0) { Frenar "No pude instalar $queEs. Fijate que tengas internet y volve a intentar." }
        Listo "$queEs instalado"
    }
}
AsegurarPaquete "imageio_ffmpeg" "imageio-ffmpeg" "el cortador de video"
AsegurarPaquete "yt_dlp" "yt-dlp" "el bajador de videos"
$ffmpeg = & python -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"
if (-not (Test-Path -LiteralPath $ffmpeg)) { Frenar "No encuentro el cortador de video. Volve a correr esto." }

# --- 3. Donde queda todo -------------------------------------------------
function Sano($t) {
    $x = [regex]::Replace([string]$t, '[\\/:*?"<>|]', '-')
    return $x.Trim()
}
$destino = Join-Path (Split-Path -Parent $Archivo) ("Jugadas - " + (Sano $partido))
New-Item -ItemType Directory -Force -Path $destino | Out-Null
$video = Join-Path $destino "(video completo).mp4"

# --- 4. El video ---------------------------------------------------------
if (Test-Path -LiteralPath $video) {
    Paso "El video ya estaba bajado, lo reuso."
} else {
    Paso "Bajando el video de YouTube (lo mas lento; una sola vez)..."
    $bajar = @("-m", "yt_dlp", "--no-playlist", "--quiet", "--no-warnings", "--progress",
              "-f", "bv*[height<=720]+ba/b[height<=720]/b", "--merge-output-format", "mp4",
              "--ffmpeg-location", "$ffmpeg", "-o", "$video", "$($d.video)")
    & python @bajar
    if (-not (Test-Path -LiteralPath $video)) {
        Paso "Reintentando con tu sesion de Chrome..."
        & python @bajar --cookies-from-browser chrome
    }
    if (-not (Test-Path -LiteralPath $video)) {
        Frenar @"
No pude bajar ese video. Puede ser que sea privado, o que YouTube pida iniciar sesion.
Si lo tenes en la compu, copialo a:
  $video
y volve a correr esto: usa ese y no baja nada.
"@
    }
    Listo "Video bajado"
}

# --- 5. Los recortes -----------------------------------------------------
Paso "Cortando las jugadas..."
$hechos = 0; $fallados = 0
foreach ($c in $cortes) {
    $carpeta = Join-Path $destino (Sano $c.carpeta)
    New-Item -ItemType Directory -Force -Path $carpeta | Out-Null
    $salida = Join-Path $carpeta ((Sano $c.nombre) + ".mp4")
    $desde = [double]$c.desde
    $dura  = [math]::Max(1, [double]$c.hasta - $desde)
    & "$ffmpeg" -y -v error -ss $desde -i "$video" -t $dura `
        -c:v libx264 -preset veryfast -crf 23 -c:a aac -movflags +faststart "$salida" 2>&1 | Out-Null
    if (Test-Path -LiteralPath $salida) {
        $hechos++
        Write-Host ("    " + (Sano $c.carpeta) + " / " + (Sano $c.nombre))
    } else {
        $fallados++
        Aviso "    no pude cortar: $($c.nombre)"
    }
}

Write-Host ""
if ($hechos -gt 0) { Listo "Listo: $hechos videitos" } else { Frenar "No salio ningun videito. Fijate que el video se haya bajado bien." }
if ($fallados -gt 0) { Aviso "$fallados no salieron (puede que la jugada caiga despues del final del video)" }
Write-Host ""
Write-Host "  Quedo todo en:" -ForegroundColor White
Write-Host "  $destino"
Write-Host ""
Write-Host "  Adentro hay una carpeta por cada cosa: Goles, Contragolpes, Penales,"
Write-Host "  Atajadas, Hombre de mas y Hombre de menos."
Write-Host "  El video entero queda ahi tambien, por si queres cortar otras jugadas"
Write-Host "  despues sin volver a bajarlo. Si no lo necesitas, borralo."
Write-Host ""
