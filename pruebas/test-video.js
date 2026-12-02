function assert(c,m){ if(!c){ console.error('FALLO: '+m); process.exitCode=1; } else console.log('  ok · '+m); }

console.log('== El video del partido y los cortes ==');

/* ---------- Sacar el codigo del video de cualquier link ---------- */
const links = [
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'link normal'],
  ['https://youtu.be/dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'link corto'],
  ['https://youtu.be/dQw4w9WgXcQ?t=120', 'dQw4w9WgXcQ', 'link corto con minuto'],
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=PL123', 'dQw4w9WgXcQ', 'link con lista'],
  ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'link de insertar'],
  ['https://www.youtube.com/live/dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'transmision en vivo'],
  ['https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'link del celular'],
  ['dQw4w9WgXcQ', 'dQw4w9WgXcQ', 'solo el codigo'],
  ['  https://youtu.be/dQw4w9WgXcQ  ', 'dQw4w9WgXcQ', 'con espacios de mas']
];
links.forEach(function(p){ assert(idDeYoutube(p[0]) === p[1], p[2] + ': ' + idDeYoutube(p[0])); });
['', 'cualquier cosa', 'https://vimeo.com/12345', null].forEach(function(t){
  assert(idDeYoutube(t) === '', 'no se come lo que no es de YouTube: ' + JSON.stringify(t));
});

/* ---------- Sin video, las jugadas se cargan igual que siempre ---------- */
S = estadoInicial();
S.equipo = 'Nautico'; P().equipo = 'Nautico'; P().rival = 'Regatas';
assert(segundoDeVideo() === null, 'sin video no hay segundo que anotar');
registrar('local', 1, 'gol');
assert(P().eventos[0].tv === undefined, 'la jugada queda sin minuto de video');
assert(jugadasConVideo().length === 0, 'y no aparece en la lista del video');
assert(cortesDelPartido().length === 0, 'ni genera cortes');

/* ---------- Con el video andando ---------- */
let frenado = false, siguiendo = false, estado = 1, donde = 125.4;
ytPlayer = {
  getCurrentTime: function(){ return donde; },
  getPlayerState: function(){ return estado; },
  pauseVideo: function(){ frenado = true; estado = 2; },
  playVideo:  function(){ siguiendo = true; estado = 1; },
  seekTo: function(s){ donde = s; },
  stopVideo: function(){}
};
S = estadoInicial();
S.equipo = 'Nautico'; P().equipo = 'Nautico'; P().rival = 'Regatas';
P().video = {id:'dQw4w9WgXcQ', url:'https://youtu.be/dQw4w9WgXcQ'};
const jl = equipoObj('local').jugadores;
jl[1].nombre = 'Perez Juan';
jl[0].nombre = 'Gomez Ana';

assert(segundoDeVideo() === 125, 'mirando el video sabe en que segundo va');

/* Al tocar al jugador el video se frena y queda marcado ese segundo */
abrirPanel('local', 1);
assert(frenado === true, 'al abrir el panel el video se frena');
donde = 999;                                   /* el video no se movio, pero por las dudas */
registrar('local', 1, 'gol');
const g = P().eventos[P().eventos.length-1];
assert(g.tv === 125, 'la jugada queda anotada en el segundo en que se vio: ' + g.tv);
cerrarPanel();
assert(siguiendo === true, 'al cerrar el panel el video sigue solo');
assert(segundoDeVideo() === 999, 'despues vuelve a leer el reloj del video');

/* Si el video ya estaba frenado, no arranca solo */
siguiendo = false; estado = 2; donde = 300;
abrirPanel('local', 1); cerrarPanel();
assert(siguiendo === false, 'si el video estaba en pausa, queda en pausa');

/* ---------- Las jugadas que van a cada carpeta ---------- */
S = estadoInicial();
S.equipo = 'Nautico'; P().equipo = 'Nautico'; P().rival = 'Regatas';
P().video = {id:'x', url:'https://youtu.be/dQw4w9WgXcQ'};
equipoObj('local').jugadores[1].nombre = 'Perez Juan';
equipoObj('local').jugadores[0].nombre = 'Gomez Ana';
estado = 2;                                     /* el video frenado, para que no se mueva */
function marcar(eq, idx, acc, seg){ donde = seg; vidSegundoPanel = null; registrar(eq, idx, acc); }

marcar('local', 1, 'gol',  600);   /* gol                      -> Goles */
marcar('local', 1, 'cga',  700);   /* contragol                -> Goles + Contragolpes */
marcar('local', 1, 'peng', 800);   /* penal convertido         -> Goles + Penales */
marcar('local', 2, 'pene', 900);   /* penal errado             -> Penales */
marcar('local', 0, 'par', 1000);   /* atajada                  -> Atajadas */
marcar('local', 3, 'supj',1100);   /* superioridad nuestra     -> Hombre de mas */
marcar('rival', 3, 'supj',1200);   /* superioridad del rival   -> Hombre de menos */
marcar('local', 4, 'rob', 1300);   /* un robo no genera corte */

const cortes = cortesDelPartido();
function de(carpeta){ return cortes.filter(function(c){ return c.carpeta === carpeta; }); }
assert(de('Goles').length === 3, 'van 3 a Goles (gol, contragol y penal gol): ' + de('Goles').length);
assert(de('Contragolpes').length === 1, 'el contragol tambien va a Contragolpes');
assert(de('Penales').length === 2, 'los dos penales van a Penales');
assert(de('Atajadas').length === 1, 'la atajada va a Atajadas');
assert(de('Hombre de mas').length === 1, 'nuestra superioridad va a Hombre de mas');
assert(de('Hombre de menos').length === 1, 'la del rival va a Hombre de menos');
assert(cortes.length === 9, 'en total son 9 videitos (hay jugadas que van a dos carpetas): ' + cortes.length);
assert(!cortes.some(function(c){ return c.nombre.indexOf('Robo') >= 0; }), 'el robo no genera ningun corte');

/* Cada corte empieza antes y termina despues de la jugada */
const gol = de('Goles')[0];
assert(gol.desde === 588 && gol.hasta === 606, 'el gol se corta de 588 a 606: ' + gol.desde + '-' + gol.hasta);
assert(gol.desde < gol.hasta, 'nunca termina antes de empezar');
assert(cortes.every(function(c){ return c.desde >= 0; }), 'ningun corte arranca en negativo');
const sup = de('Hombre de mas')[0];
assert(sup.hasta - sup.desde === 36, 'la superioridad se corta mas larga: ' + (sup.hasta - sup.desde) + 's');

/* Una jugada en el segundo 5 no puede arrancar antes del principio */
marcar('local', 1, 'gol', 5);
assert(cortesDelPartido().some(function(c){ return c.desde === 0; }), 'una jugada del arranque corta desde 0');

/* ---------- Los nombres de archivo ---------- */
assert(nombreSano('Perez/Juan: el "10"') === 'Perez-Juan- el -10-', 'saca los caracteres que Windows no acepta');
assert(nombreSano('   a    b   ') === 'a b', 'junta los espacios de mas');
assert(nombreSano('x'.repeat(200)).length === 70, 'y no deja nombres eternos');
assert(de('Goles')[0].nombre.indexOf('GOL') >= 0, 'el nombre del archivo dice que jugada es');
assert(de('Goles')[0].nombre.indexOf('Perez Juan') >= 0, 'y de quien fue');

/* ---------- Sacar el video no borra las jugadas ---------- */
const antes = jugadasConVideo().length;
quitarVideo();
assert(P().video === null, 'se puede sacar el video del partido');
assert(jugadasConVideo().length === antes, 'y las jugadas marcadas quedan igual');

process.exit(process.exitCode || 0);
