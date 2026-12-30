/* ===== Reloj: actualiza tiempos sin redibujar ===== */
let diaR=dayStart();
function tick(){
  if(Sync.verificando||Sync.cambiando||Sync.saliendo)return;
  if(Sync.limitado){if(!document.hidden&&Date.now()-Sync.ultimoTurno>60000)vistaTurno();return}
  if(document.hidden)return; /* con la pantalla apagada o la app en segundo plano no se gasta batería */
  if(dayStart()!==diaR){diaR=dayStart();softRender();return} /* ha cambiado el día: rehacer «hoy» */
  const s=state(),n=Date.now(),enPostura=tab==='mas'&&masSub==='des'&&sub==='pos';
  if(s.posS&&!enPostura){$('ban').style.display='flex';$('ban').dataset.m='pos';$('bant').textContent='Boca abajo · '+clock(n-s.posS.inicio);$('banb').textContent='Parar'}
  else if(s.S&&tab!=='hoy'){$('ban').style.display='flex';$('ban').dataset.m='sue';$('bant').textContent='Durmiendo · '+clock(n-s.S.inicio);$('banb').textContent='Despertó'}
  else if(s.movS&&tab!=='hoy'){$('ban').style.display='flex';$('ban').dataset.m='mov';$('bant').textContent='Contando · '+(s.movS.datos.cnt||0)+' mov. · '+clock(n-s.movS.inicio);$('banb').textContent='Terminar'}
  else{$('ban').style.display='none';$('ban').dataset.m=''}
  if(enPostura&&typeof tickPostura==='function')tickPostura(s,n);
  if($('invitacion') && Sync.vence<=n){
    render();return;
  }
  if(tab!=='hoy')return;
  if($('mwk')){
    if($('mago'))$('mago').textContent=s.lastMov?'hace '+dur(n-s.lastMov):'sin registros';
    if($('mhoy'))$('mhoy').textContent=s.movHoy;
    if(s.movS){
      const c=s.movS.datos.cnt||0;
      $('mwk').textContent=c+' mov. · '+clock(n-s.movS.inicio);
      $('mwh').textContent='Desde las '+hm(s.movS.inicio)+' · '+c+' de 10 orientativos';
      $('mwbar').style.width=Math.min(100,c*10)+'%';
    }
    return;
  }
  if(!$('wk'))return;
  if($('ago')&&s.last)$('ago').textContent='hace '+dur(n-s.last.inicio);
  if($('pago')&&s.lastPan)$('pago').textContent='hace '+dur(n-s.lastPan.inicio);
  const personal=$('ritmo')?.querySelector('[data-vigilia]')?.dataset.vigilia;
  const [lo,hi]=personal?personal.split(',').map(x=>Math.round(x/60000)):ventana(ageM());
  const dot=c=>{$('sd').style.background=c;$('sd').style.boxShadow='0 0 0 4px color-mix(in srgb,'+c+' 22%,transparent)'};
  if(s.S){$('wkl').textContent='Durmiendo';$('wk').textContent=clock(n-s.S.inicio);$('wkh').textContent='desde las '+hm(s.S.inicio);$('wbar').style.width='0';dot('#f7c97f')}
  else if(s.lastSleep){
    const mins=(n-s.lastSleep.fin)/60000,p=Math.min(100,mins/hi*100),c=mins>=hi?'var(--hbad,#f29a8d)':mins>=lo?'var(--hwarn,#f2c27d)':'var(--hok,#7fe0c4)';
    $('wkl').textContent='Despierto';$('wk').textContent=dur(n-s.lastSleep.fin);
    $('wkh').textContent=(personal?'Vigilia habitual':'Referencia por edad')+' · '+lo+'–'+hi+' min';
    $('wbar').style.width=p+'%';$('wbar').style.background=c;dot(c);
  }else{$('wkl').textContent='Estado';$('wk').textContent='Sin siestas aún';$('wkh').textContent='Ventana: '+lo+'–'+hi+' min';$('wbar').style.width='0';dot('#7fe0c4')}
}

/* ===== Familia: tarjeta de Ajustes y autoría en el Resumen ===== */
const porTxt=e=>quien(e)?' · '+esc(quien(e)):'';
function porHoy(L){if(!Sync.on||Sync.miembros.length<2)return'';const t0=dayStart(),c={};L.forEach(e=>{if(e.inicio>=t0&&e.por)c[e.por]=(c[e.por]||0)+1});const k=Object.keys(c);if(!k.length)return'';
  return'<div class="it"><span>Registros de hoy</span><span class="mute" style="text-align:right;max-width:62%">'+k.map(u=>esc(quien({por:u})||'Otro')+': '+c[u]).join(' · ')+'</span></div>'}
function vFam(){
  if(FB_CONF&&Sync.local)return'<h2>Cuenta y familia</h2><div class="card"><div class="mute" style="margin-bottom:10px">Estás usando Origo sin cuenta: los datos se guardan solo en este dispositivo. Puedes iniciar sesión más adelante para compartirlos con tu familia.</div><button class="sec" id="fli" style="width:100%">Entrar con cuenta</button></div>';
  if(!Sync.on)return'';
  if(!Sync.ready)return'<h2>Familia</h2><div class="card mute">'+esc(Sync.estado)+'</div>';
  return'<h2>Familia</h2><div class="card"><div class="it"><span>Estado</span><span class="mute" style="text-align:right">'+esc(Sync.estado)+'</span></div>'+
    panelMiembros()+
    invitacionHTML()+
    '<button class="sec" id="fso">Cerrar sesión</button>'+
    '<div class="mute" style="margin-top:8px">Sesión: '+esc(Sync.email)+'</div></div>';
}

/* ===== Primer uso ===== */
function onboard(){
  sheet('<div style="text-align:center;margin-bottom:8px"><span style="display:inline-block;background:#f4f7f8;border-radius:16px;padding:10px 18px">'+LOGO(130)+'</span></div><h2 style="margin-top:0;text-align:center">Bienvenidos a Origo</h2><label>Nombre del bebé</label><input id="on" placeholder="Nombre"><label>Fecha de nacimiento (o prevista)</label><input id="of" type="date"><label>Sexo (opcional, para las curvas de la OMS)</label>'+chips('os',[['f','Niña'],['m','Niño']],'')+'',()=>{
    if(!$('on').value.trim()||!$('of').value)return false;
    cfg.nombre=$('on').value.trim();cfg.nac=$('of').value;cfg.sexo=chipVal('os')||cfg.sexo;saveCfg();render()});
  $('shx').style.display='none';
}

Sync.verificando=!!(Sync.on&&Sync.fid);
if(Sync.verificando)$('app').textContent='Verificando acceso familiar…';
theme();render();
if(!cfg.nombre&&!Sync.on)onboard();
setInterval(tick,1000);setInterval(theme,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){theme();tick()}});
iniciarFirebase();
/* Pide al navegador que no borre los datos de Origo si el móvil anda justo de espacio */
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(_){}
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.controller?.postMessage('origo-check'),{once:true});
}
if('serviceWorker' in navigator&&location.protocol==='https:'){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='origo-update')toast('Hay una versión nueva de Origo',()=>location.reload(),'Actualizar',20000)});
}
setInterval(()=>{if(!document.hidden&&!Sync.limitado&&!Sync.verificando&&!Sync.cambiando&&!Sync.saliendo&&$('ritmo'))$('ritmo').innerHTML=informeLocal()},60000);
