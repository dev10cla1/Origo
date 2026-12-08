/* ===== Reloj: actualiza tiempos sin redibujar ===== */
let diaR=dayStart();
function tick(){
  if(document.hidden)return; /* con la pantalla apagada o la app en segundo plano no se gasta batería */
  if(dayStart()!==diaR){diaR=dayStart();softRender();return} /* ha cambiado el día: rehacer «hoy» */
  const s=state(),n=Date.now();
  if(s.S&&tab!=='hoy'){$('ban').style.display='flex';$('bant').textContent='Durmiendo · '+clock(n-s.S.inicio)}else $('ban').style.display='none';
  if(tab!=='hoy'||!$('wk'))return;
  if($('ago')&&s.last)$('ago').textContent='hace '+dur(n-s.last.inicio);
  if($('pago')&&s.lastPan)$('pago').textContent='hace '+dur(n-s.lastPan.inicio);
  const[lo,hi]=ventana(ageM()),dot=c=>{$('sd').style.background=c;$('sd').style.boxShadow='0 0 0 4px color-mix(in srgb,'+c+' 22%,transparent)'};
  if(s.S){$('wkl').textContent='Durmiendo';$('wk').textContent=clock(n-s.S.inicio);$('wkh').textContent='desde las '+hm(s.S.inicio);$('wbar').style.width='0';dot('#f7c97f')}
  else if(s.lastSleep){
    const mins=(n-s.lastSleep.fin)/60000,p=Math.min(100,mins/hi*100),c=mins>=hi?'var(--hbad,#f29a8d)':mins>=lo?'var(--hwarn,#f2c27d)':'var(--hok,#7fe0c4)';
    $('wkl').textContent='Despierto';$('wk').textContent=dur(n-s.lastSleep.fin);
    $('wkh').textContent=mins>=hi?'Ya pasó su ventana de sueño':mins>=lo?'Buen momento para dormir':'Ventana de sueño: '+lo+'–'+hi+' min';
    $('wbar').style.width=p+'%';$('wbar').style.background=c;dot(c);
  }else{$('wkl').textContent='Estado';$('wk').textContent='Sin siestas aún';$('wkh').textContent='Ventana: '+lo+'–'+hi+' min';$('wbar').style.width='0';dot('#7fe0c4')}
}

/* ===== Familia: tarjeta de Ajustes y autoría en el Resumen ===== */
const porTxt=e=>quien(e)?' · '+esc(quien(e)):'';
function porHoy(L){if(!Sync.on||Sync.miembros.length<2)return'';const t0=dayStart(),c={};L.forEach(e=>{if(e.inicio>=t0&&e.por)c[e.por]=(c[e.por]||0)+1});const k=Object.keys(c);if(!k.length)return'';
  return'<div class="it"><span>Registros de hoy</span><span class="mute" style="text-align:right;max-width:62%">'+k.map(u=>esc(quien({por:u})||'Otro')+': '+c[u]).join(' · ')+'</span></div>'}
function vFam(){
  if(!Sync.on)return'';
  if(!Sync.ready)return'<h2>Familia</h2><div class="card mute">'+esc(Sync.estado)+'</div>';
  const nm=Sync.miembros.map(u=>esc(Sync.nombres[u]||'Sin nombre')+(u===Sync.uid?' (tú)':'')).join(' · ');
  return'<h2>Familia</h2><div class="card"><div class="it"><span>Estado</span><span class="mute" style="text-align:right">'+esc(Sync.estado)+'</span></div>'+
    '<div class="it"><span>Miembros</span><span class="mute" style="text-align:right;max-width:62%">'+nm+'</span></div>'+
    '<div class="it"><span>Código para invitar</span><b style="letter-spacing:2px">'+fmtCod(Sync.fid)+'</b></div>'+
    '<div class="mute" style="margin:6px 0 10px">En el otro móvil: abre Origo, crea su cuenta, pulsa «Me han invitado» y escribe este código.</div>'+
    '<div class="grid"><button class="sec" id="fcp">Copiar código</button><button class="sec" id="fso">Cerrar sesión</button></div>'+
    '<div class="mute" style="margin-top:8px">Sesión: '+esc(Sync.email)+'</div></div>';
}

/* ===== Primer uso ===== */
function onboard(){
  sheet('<div style="text-align:center;margin-bottom:8px"><span style="display:inline-block;background:#f4f7f8;border-radius:16px;padding:10px 18px">'+LOGO(130)+'</span></div><h2 style="margin-top:0;text-align:center">Bienvenidos a Origo</h2><label>Nombre del bebé</label><input id="on" placeholder="Nombre"><label>Fecha de nacimiento (o prevista)</label><input id="of" type="date"><label>Sexo (opcional, para las curvas de la OMS)</label>'+chips('os',[['f','Niña'],['m','Niño']],'')+'',()=>{
    if(!$('on').value.trim()||!$('of').value)return false;
    cfg.nombre=$('on').value.trim();cfg.nac=$('of').value;cfg.sexo=chipVal('os')||cfg.sexo;saveCfg();render()});
  $('shx').style.display='none';
}

/* ===== Preparativos: precio por unidad (amplía 10-panales-preparativos.js) ===== */
/* Acepta «12,50», «12.50» y «1.500» (punto de millar) */
const numD=id=>{let s=String($(id).value).trim();if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'');const v=parseFloat(s.replace(',','.'));return isFinite(v)&&v>0?v:undefined};
const prepForm0=prepForm,prepRead0=prepRead,itemRow0=itemRow;
prepForm=x=>prepForm0(x.pt?Object.assign({},x,{p:undefined}):x)+'<div class="grid"><div><label>Paquetes</label><input id="epq" type="number" inputmode="numeric" value="'+esc(x.paq)+'"></div><div><label>Unidades por paquete</label><input id="eup" type="number" inputmode="numeric" value="'+esc(x.upp)+'"></div></div><label>Precio total (€, opcional; sustituye al precio unidad)</label><input id="ept" type="text" inputmode="decimal" value="'+esc(x.pt)+'">';
prepRead=x=>{if(!prepRead0(x))return false;x.paq=numD('epq');x.upp=numD('eup');x.pt=numD('ept');
  if(x.pt)x.p=x.pt/(x.q||1); /* así los gastos (precio × cantidad) suman el total */
  return true};
itemRow=x=>{let h=itemRow0(x);const u=(x.paq||1)*(x.upp||0);
  if(x.pt&&u){const v=(x.pt/u).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:3});
    h=h.replace('</div><button','<div class="mute">'+v+' € por '+(/toallita/i.test(x.n)?'toallita':'unidad')+'</div></div><button')}
  return h};

/* ===== Preparativos: tallas de ropa y presupuesto ===== */
const TROPA=['0-1 m','3 m','6 m','9 m','12 m'],prepForm1=prepForm,prepRead1=prepRead,itemRow1=itemRow,vPrep1=vPrep,vGastos1=vGastos;
/* «3m», «3 meses» y «3 m» son la misma talla */
const tNorm=t=>String(t||'').toLowerCase().replace(/\s+/g,'').replace(/mes(es)?$/,'m');
prepForm=x=>prepForm1(x)+'<label>Talla (solo ropa; elige o escribe)</label><input id="etl" list="tlr" value="'+esc(x.tl)+'"><datalist id="tlr">'+TROPA.map(t=>'<option value="'+t+'">').join('')+'</datalist>';
prepRead=x=>{if(!prepRead1(x))return false;x.tl=$('etl').value.trim()||undefined;return true};
itemRow=x=>x.tl?itemRow1(x).replace('</div><button',()=>'<div class="mute">Talla '+esc(x.tl)+' · '+(x.q||1)+' ud.</div></div><button'):itemRow1(x);
vPrep=()=>{const fal=TROPA.filter(t=>!prep().some(x=>x.c===CATS[4]&&tNorm(x.tl)===tNorm(t)&&(x.s==='comp'||x.s==='reg')));
  const h=vPrep1(),i=h.indexOf('</summary>',h.indexOf('<span>'+CATS[4]+'</span>'))+10;
  return fal.length?h.slice(0,i)+'<div class="mute" style="color:var(--warn);padding:6px 0">Tallas sin cubrir: '+fal.join(', ')+'</div>'+h.slice(i):h};
const presuCats=()=>[...catsAll(prep()),'Pañales'];
vGastos=()=>{const g=gastos(),B=cfg.presu||{},por=Object.fromEntries(g.porCat);
  const barra=(n,v,max)=>'<div style="margin-top:8px"><div class="row"><span>'+esc(n)+'</span><span class="mute">'+eur(v)+' de '+eur(max)+'</span></div><div class="bar" style="margin-top:4px"><i style="width:'+Math.min(100,Math.round(v/max*100))+'%'+(v>max?';background:var(--warn)':'')+'"></i></div>'+(v>max?'<div style="color:var(--warn)">Te has pasado '+eur(v-max)+'</div>':'')+'</div>';
  const filas=(B.$t?barra('Presupuesto total',g.gast,B.$t):'')+presuCats().filter(c=>B[c]).map(c=>barra(c,por[c]||0,B[c])).join('');
  return vGastos1().slice(0,-6)+filas+'<button class="lnk" data-a="presu">Editar presupuesto</button></div>'};
Object.assign(ACT,{presu(){const B=cfg.presu||{},K=['$t',...presuCats()];
  sheet('<h2 style="margin-top:0">Presupuesto (€)</h2>'+K.map((c,i)=>'<label>'+(i?esc(c):'Total')+'</label><input id="pr'+i+'" type="text" inputmode="decimal" value="'+esc(B[c])+'">').join(''),()=>{
    const N={};K.forEach((c,i)=>{const v=numD('pr'+i);if(v)N[c]=v});cfg.presu=N;saveCfg();render()})}});

/* ===== Preparativos: prioridad y enlace ===== */
const PRI={imp:'Imprescindible',conv:'Conveniente',opc:'Opcional'},prepForm2=prepForm,prepRead2=prepRead,itemRow2=itemRow,vPrep2=vPrep;
const webOk=u=>/^https?:\/\//i.test(u||'');
prepForm=x=>prepForm2(x)+'<label>Prioridad</label><select id="epr"><option value="">Sin indicar</option>'+Object.entries(PRI).map(([k,t])=>'<option value="'+k+'"'+(x.pri===k?' selected':'')+'>'+t+'</option>').join('')+'</select><label>Enlace del producto (opcional)</label><input id="eu" type="url" placeholder="https://" value="'+esc(x.url)+'">'+(webOk(x.url)?'<a class="lnk" href="'+esc(x.url)+'" target="_blank" rel="noopener">Abrir enlace</a>':'');
prepRead=x=>{if(!prepRead2(x))return false;x.pri=$('epr').value||undefined;const u=$('eu').value.trim();x.url=u?(webOk(u)?u:'https://'+u):undefined;return true};
itemRow=x=>x.pri?itemRow2(x).replace('</div><button','<div class="mute">'+PRI[x.pri]+'</div></div><button'):itemRow2(x);
vPrep=()=>{const F=prep().filter(x=>x.pri==='imp'&&x.s==='pend');
  return F.length?vPrep2().replace('<button class="sec" style="width:100%;margin-bottom:10px" data-a="padd">',m=>'<div class="card"><b>Lo imprescindible que falta</b><div class="mute">'+F.map(x=>esc(x.n)).join(', ')+'</div></div>'+m):vPrep2()};

theme();render();
if(!cfg.nombre&&!Sync.on)onboard();
setInterval(tick,1000);setInterval(theme,60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){theme();tick()}});
iniciarFirebase();
/* Pide al navegador que no borre los datos de Origo si el móvil anda justo de espacio */
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(_){}
if('serviceWorker' in navigator&&location.protocol==='https:'){
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='origo-update')toast('Hay una versión nueva de Origo',()=>location.reload(),'Actualizar',20000)});
}
