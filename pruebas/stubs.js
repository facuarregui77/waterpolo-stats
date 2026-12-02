/* Una pantalla de mentira, para poder correr la app fuera del navegador.
   No dibuja nada: sólo deja que el código ande y se le puedan mirar las
   cuentas. Lo usa correr.js, que lo pega delante del código de la app. */
function nuevoEl(id){
  return { id:id, style:{}, dataset:{}, value:'', textContent:'', disabled:false, title:'',
    classList:{add(){},remove(){},toggle(){},contains(){return false}},
    innerHTML:'', className:'',
    appendChild(){}, remove(){}, click(){}, focus(){}, select(){}, setSelectionRange(){},
    addEventListener(){}, querySelector(){ return nuevoEl('x'); }, querySelectorAll(){ return []; } };
}
const _els = {};
globalThis.document = {
  body: nuevoEl('body'), activeElement: null, hidden:false,
  getElementById(id){ if(!_els[id]) _els[id]=nuevoEl(id); return _els[id]; },
  createElement(t){ return nuevoEl(t); },
  querySelectorAll(){ return []; }, querySelector(){ return nuevoEl('q'); },
  addEventListener(){}, execCommand(){ return true; }
};
_els['aviso-partido'] = nuevoEl('aviso-partido'); _els['aviso-partido'].style.display='none';
const _ls = new Map();
globalThis.window = {
  localStorage:{ setItem:(k,v)=>_ls.set(k,String(v)), getItem:k=>_ls.has(k)?_ls.get(k):null, removeItem:k=>_ls.delete(k) },
  sessionStorage:null, addEventListener(){}, print(){}, scrollTo(){}
};
globalThis.localStorage = window.localStorage;
globalThis.navigator = {};
globalThis.location = {protocol:'file:', pathname:'/x.html', search:''};
globalThis.alert = ()=>{};
globalThis.confirm = ()=>true;
globalThis.getComputedStyle = ()=>({fontSize:'16px'});
globalThis.ARCHIVOS = [];
globalThis.Blob = function(p){ this.partes=p; };
globalThis.URL = { createObjectURL(){ return 'blob:x'; }, revokeObjectURL(){} };

/* Lo último que se descargó, para poder revisarlo en las pruebas */
globalThis.ULTIMA_DESCARGA = null;
