/* El primer miembro sigue siendo administrador. Las cuentas antiguas sin
   perfil conservan el acceso familiar hasta que el administrador lo cambie. */
const ROLES={
  turno:'Cuidador · tomas y pañales',consulta:'Cuidador · solo consulta',
  toma:'Cuidador · anotar tomas',panal:'Cuidador · anotar pañales',
  madre:'Madre · acceso completo',padre:'Padre · acceso completo',familia:'Familiar · acceso completo'
};
const completos=rol=>['familia','padre','madre'].includes(rol);
const esAdmin=()=>!!Sync.uid&&Sync.miembros[0]===Sync.uid;
const famDoc=(...ruta)=>Sync.F.doc(Sync.db,'familias',Sync.fid,...ruta);
const famCol=k=>Sync.F.collection(Sync.db,'familias',Sync.fid,k);
const opcionesRol=rol=>Object.entries(ROLES).map(([k,v])=>'<option value="'+k+'"'+(rol===k?' selected':'')+'>'+v+'</option>').join('');
const codigoActual=()=>[Sync.fid,Sync.inv.clave].join('').match(/.{4}/g).join('-')+'-'+Sync.inv.rol.toUpperCase();
const vigente=()=>Sync.inv&&Sync.inv.clave!==Sync.canje&&Sync.vence>Date.now();
const escucha=(ref,fn,error=fbErr)=>Sync.unsub.push(Sync.F.onSnapshot(ref,fn,error));

function anotarCambio(batch,accion,ref=''){
  batch.set(famDoc('historial',nuevoCod()+nuevoCod()),{por:Sync.uid,fecha:Sync.F.serverTimestamp(),accion,ref});
}
function escucharAdmin(){
  Sync.adminActivo=true;
  const pintar=()=>{if(tab==='mas'&&masSub==='aju')softRender()};
  escucha(famDoc('privado','invitacion'),s=>{
    Sync.inv=s.exists()?s.data():null;
    Sync.vence=(Sync.inv?.fecha?.toMillis?.()||0)+900000;
    pintar();
  });
  escucha(famCol('perfiles'),q=>{
    Sync.roles={};
    q.forEach(d=>Sync.roles[d.id]=d.data().rol);
    pintar();
  });
}

function panelMiembros(){
  const listado=Sync.miembros.map((uid,i)=>{
    const rol=Sync.roles?.[uid]||'familia';
    const titulo=esc(Sync.nombres[uid]||'Sin nombre')+(uid===Sync.uid?' (tú)':'');
    return '<div class="it"><div><b>'+titulo+'</b><div class="mute">'+
      (!i?'Administrador':esAdmin()?ROLES[rol]:uid===Sync.uid?ROLES[Sync.rol]:'Miembro')+
      '</div></div>'+(i&&esAdmin()?'<button class="lnk" data-a="fperfil" data-v="'+i+'">Gestionar</button>':'')+'</div>';
  }).join('');
  return '<h3>Miembros · '+Sync.miembros.length+' de 6</h3>'+listado+
    (esAdmin()?'<button class="lnk" data-a="fhist">Historial de cambios ›</button>':'')+
    '<button class="lnk" data-a="fturno">Resumen de turno ›</button>';
}
const avisoRoles='<p class="mute">Los cuidadores consultan tomas y pañales. Elige qué pueden añadir. El acceso completo permite ver y editar también salud, Economía, fotos y tickets.</p>';
function invitacionHTML(){
  if(!esAdmin())return '<p class="mute">El administrador gestiona invitaciones y permisos.</p>';
  if(Sync.miembros.length>=6)return '<p>Familia completa.</p>';
  return '<h3>Invitación individual</h3>'+avisoRoles+(vigente()?
    '<div id="invitacion"><b>'+ROLES[Sync.inv.rol]+'</b><p>Un uso · hasta las '+hm(Sync.vence)+
    '. Comparte el código solo con la persona invitada.</p><details><summary>Mostrar código</summary><b style="overflow-wrap:anywhere">'+
    esc(codigoActual())+'</b></details><button class="sec" id="fcp">Copiar código</button></div>':
    '<label for="frol">Permisos de la invitación</label><select id="frol">'+opcionesRol('turno')+'</select>')+
    '<button class="sec" id="invitar" data-abierta="'+Number(!!vigente())+'">'+(vigente()?'Cerrar invitación':'Crear invitación · 15 min')+'</button>';
}
async function cambiarInvitacion(ev){
  const btn=ev.currentTarget,abrir=btn.dataset.abierta!=='1',F=Sync.F;
  if(!navigator.onLine)return toast('Necesitas conexión para gestionar invitaciones.',null);
  const rol=$('frol')?.value;
  if(abrir&&completos(rol)&&!confirm('¿Dar acceso completo, incluidos datos médicos, Economía y fotos?'))return;
  btn.disabled=true;
  try{
    const b=F.writeBatch(Sync.db),ref=famDoc('privado','invitacion');
    if(abrir)b.set(ref,{clave:nuevoCod()+nuevoCod(),fecha:F.serverTimestamp(),rol});
    else b.delete(ref);
    anotarCambio(b,abrir?'Invitación · '+ROLES[rol]:'Invitación cerrada');
    await b.commit();
    toast(abrir?'Invitación creada':'Invitación cerrada',null);
  }catch(_){toast('No se pudo cambiar la invitación. Revisa los permisos.',null)}
  finally{btn.disabled=false}
}
async function aceptarCodigo(c,n){
  const fid=c.slice(0,8),clave=c.slice(8,24),rol=c.slice(24).toLowerCase();
  if(!Object.hasOwn(ROLES,rol)||clave.length!==16)throw {code:'permission-denied'};
  const {F,db,uid}=Sync,b=F.writeBatch(db);
  b.update(F.doc(db,'familias',fid),'miembros',F.arrayUnion(uid),new F.FieldPath('nombres',uid),n,'canje',clave);
  b.set(F.doc(db,'familias',fid,'perfiles',uid),{rol});
  b.set(F.doc(db,'usuarios',uid),{fid});
  await b.commit();
  return fid;
}

async function cambiarPerfil(uid,rol){
  if(!esAdmin()||uid===Sync.uid||!Sync.miembros.includes(uid))return;
  if(!navigator.onLine)return toast('Necesitas conexión para cambiar los permisos.',null);
  const b=Sync.F.writeBatch(Sync.db);
  if(rol)b.set(famDoc('perfiles',uid),{rol});
  else{
    const nombres={...Sync.nombres};delete nombres[uid];
    b.update(famDoc(),{miembros:Sync.miembros.filter(u=>u!==uid),nombres});
    b.delete(famDoc('perfiles',uid));
    b.delete(famDoc('privado','invitacion'));
  }
  anotarCambio(b,rol?'Perfil · '+ROLES[rol]:'Acceso retirado',uid);
  try{await b.commit();toast(rol?'Permisos guardados':'Acceso retirado',null)}
  catch(_){toast('No se pudo aplicar el cambio. Comprueba los permisos.',null)}
}

Object.assign(ACT,{
  fperfil(i){
    const uid=Sync.miembros[i];if(!esAdmin()||!uid||uid===Sync.uid)return;
    const nombre=Sync.nombres[uid]||'este miembro';
    sheet('<h2>'+esc(nombre)+'</h2>'+avisoRoles+'<select aria-label="Perfil" id="fperfil">'+
      opcionesRol(Sync.roles?.[uid]||'familia')+'</select><p class="mute">Al retirar el acceso se cierra la invitación activa. No se pueden recuperar copias ya descargadas.</p>'+
      '<button class="sec bad" id="fquitar">Retirar acceso</button>',()=>{
        const rol=$('fperfil').value;
        if(!confirm('¿Asignar a '+nombre+' el perfil '+ROLES[rol]+'?'))return false;
        cambiarPerfil(uid,rol);
      });
    $('fquitar').onclick=()=>{if(confirm('¿Retirar el acceso de '+nombre+'?')){closeSheet();cambiarPerfil(uid,null)}};
  },
  async fhist(){
    if(!esAdmin())return;
    try{
      const F=Sync.F;
      const q=await F.getDocs(F.query(famCol('historial'),F.orderBy('fecha','desc'),F.limit(40)));
      if(!esAdmin())return;
      panel('<h2>Últimos cambios</h2><p class="mute">Actividad registrada por Origo desde esta actualización. Hasta 40 cambios.</p>'+
        (q.docs.map(s=>{
          const d=s.data(),f=d.fecha?.toMillis?.();
          return '<div class="it"><div>'+esc(d.accion)+(Sync.nombres[d.ref]?' · '+esc(Sync.nombres[d.ref]):'')+
            '<div class="mute">'+esc(Sync.nombres[d.por]||'Antiguo miembro')+(f?' · '+fCorta(f)+' '+hm(f):'')+'</div></div></div>';
        }).join('')||'Aún no hay cambios.'),'Cerrar');
    }catch(_){toast('No se pudo cargar el historial.',null)}
  },
  fturno(){panel('<h2>Cambio de turno</h2>'+resumenTurno(),'Cerrar')},
  ftoma(){sheetToma()},
  fpanal(){panelPanal()},
  fsalir(){salir()}
});

function resumenTurno(){
  const ahora=Date.now(),L=Store.live().filter(e=>['toma','panal'].includes(e.tipo)&&e.inicio<=ahora);
  const recientes=L.filter(e=>e.inicio>ahora-864e5);
  return '<h2>Últimas 24 horas</h2>'+['toma','panal'].map(tipo=>{
    const lista=recientes.filter(e=>e.tipo===tipo),e=lista[0];
    return '<div class="it"><div><b>'+(tipo==='toma'?'Tomas':'Pañales')+' · '+lista.length+
      '</b><div class="mute">'+(e?'Último registro a las '+hm(e.inicio)+' · hace '+dur(ahora-e.inicio):'Sin registros')+'</div></div></div>';
  }).join('')+'<h2>Actividad reciente</h2>'+recientes.slice(0,12).map(e=>
    '<div class="it"><span>'+esc(evInfo(e).filter(Boolean).join(' · '))+porTxt(e)+'</span><b>'+hm(e.inicio)+'</b></div>').join('');
}
function vistaTurno(){
  Sync.ultimoTurno=Date.now();
  document.body.classList.remove('hoy');
  $('ban').style.display='none';
  $('app').innerHTML='<h1>Mi turno</h1><p>'+esc(ROLES[Sync.rol])+'</p>'+
    '<div class="grid">'+(['toma','turno'].includes(Sync.rol)?'<button class="sec" data-a="ftoma">+ Toma</button>':'')+
    (['panal','turno'].includes(Sync.rol)?'<button class="sec" data-a="fpanal">+ Pañal</button>':'')+'</div>'+
    '<div class="card">'+resumenTurno()+'</div><p class="mute">Solo se muestran tomas y pañales. Las correcciones las realiza la familia.</p>'+
    '<button class="sec" data-a="fsalir">Cerrar sesión</button>';
}

function limpiarFamilia(){
  Sync.unsub.splice(0).forEach(fn=>fn());
  Sync.ready=false;Sync.firstFam=false;Sync.adminActivo=false;Sync.roles={};Sync.inv=null;
  Sync.pend.clear();Sync.fotKnown.clear();Sync.askedFot.clear();
  Sync.nombres={};Sync.miembros=[];Store.ev=[];cfg={};FOT=fotProxy({});
  Object.keys(localStorage).filter(k=>/^(bebe\.|origo\.(fid|miem|nom|base|pend|seen|rol)$)/.test(k))
    .forEach(k=>localStorage.removeItem(k));
  $('rep').style.display='none';$('repb').replaceChildren();$('app').replaceChildren();$('sh').replaceChildren();
  clearTimeout(tt);undoFn=null;pendFoto=null;
  $('ban').style.display='none';$('toast').style.display='none';closeSheet();
  tab='hoy';masSub=null;
}
async function limpiarCache(){
  const {F,db}=Sync;
  if(!db||!F.terminate)return;
  try{await F.terminate(db);await F.clearIndexedDbPersistence(db)}
  catch(_){console.warn('No se pudo borrar la caché compartida de Firestore. Cierra las demás pestañas.') }
}
async function renovarAcceso(retirado){
  if(Sync.cambiando||Sync.saliendo)return;
  Sync.cambiando=true;
  const fid=Sync.fid;
  limpiarFamilia();Sync.fid=null;
  gate('<h2>Actualizando permisos…</h2>');
  // Un permiso denegado también puede deberse a un despliegue incompleto.
  // Nunca se elimina el vínculo remoto de la cuenta por un error de lectura.
  if(retirado)sessionStorage.setItem('origo.sinAcceso',Sync.uid);
  else {LS.set('origo.fid',fid);LS.set('origo.rol','verificar')}
  await limpiarCache();
  location.reload();
}
function errorAcceso(e){
  if(String(e.code).includes('permission'))renovarAcceso(true);
  else fbErr(e);
}
async function comprobarPerfil(fid,subirTodo){
  const F=Sync.F;
  Sync.fid=fid;
  const ref=famDoc('perfiles',Sync.uid);
  const leer=s=>s.exists()?s.data().rol:'familia';
  let rol;
  try{rol=leer(await (F.getDocFromServer||F.getDoc)(ref))}
  catch(e){
    if(String(e.code).includes('permission')){await renovarAcceso(true);return}
    rol=LS.get('origo.rol',null);
    if(!rol||!completos(rol)||LS.get('origo.fid','')!==fid){
      gate('<h2>Conecta para verificar tu acceso</h2><button id="reconectar" class="sec">Reintentar</button>');
      $('reconectar').onclick=()=>location.reload();return;
    }
  }
  if(Sync.cambiando||Sync.saliendo)return;
  if(!completos(rol)&&LS.get('origo.fid','')===fid&&completos(LS.get('origo.rol','familia'))){
    LS.set('origo.rol',rol);
    await renovarAcceso(false);return;
  }
  Sync.rol=rol;Sync.limitado=!completos(rol);
  if(Sync.limitado){
    limpiarFamilia();Sync.ready=true;
    const consulta=F.query(famCol('eventos'),F.where('tipo','in',['toma','panal']));
    escucha(consulta,q=>{
      if(!Sync.limitado||Sync.cambiando||Sync.saliendo)return;
      const L=[];
      q.forEach(s=>{
        try{
          const e=leerRegistro(s);
          if(e&&['toma','panal'].includes(e.tipo))L.push(e);
        }catch(_){}
      });
      Store.ev=L;render();
    },errorAcceso);
  }else await arrancar(fid,subirTodo);
  LS.set('origo.fid',fid);LS.set('origo.rol',rol);
  escucha(ref,s=>{
    if(s.metadata?.fromCache)return;
    const siguiente=leer(s);
    if(siguiente===Sync.rol)return;
    if(completos(Sync.rol)&&completos(siguiente)){
      Sync.rol=siguiente;LS.set('origo.rol',siguiente);softRender();
    }else renovarAcceso(false);
  },errorAcceso);
  Sync.verificando=false;
  if(Sync.gate)endGate();
  render();
}
function leerRegistro(s){
  const d=s.data();
  const e=d.j?leerJSON(d.j):{tipo:d.tipo,inicio:d.inicio,datos:d.datos,fin:null,borrado:d.borrado,por:d.por,id:s.id};
  if(!eventoValido(e)||e.tipo!==d.tipo||e.inicio!==d.inicio)return null;
  e.id=s.id;
  return e;
}
async function guardarTurno(tipo,datos,inicio){
  if(!['turno',tipo].includes(Sync.rol)||!navigator.onLine||!Sync.ready)return toast('Revisa la conexión y tus permisos.',null);
  const id=nuevoCod()+nuevoCod(),b=Sync.F.writeBatch(Sync.db);
  b.set(famDoc('eventos',id),{tipo,datos,inicio:inicio||Date.now(),por:Sync.uid,borrado:false,act:Sync.F.serverTimestamp()});
  anotarCambio(b,'Registro de turno · '+tipo,id);
  try{await b.commit();toast('Registro compartido con la familia',null)}
  catch(_){toast('No se pudo guardar el registro. Revisa tus permisos.',null)}
}
