/* ===== Fase 4 + Módulo económico: inventario de pañales, preparativos y gastos ===== */
const TAL=['0','1','2','3','4'],fx=x=>(Math.round(x*10)/10).toString().replace('.',',');
const CATS=['Dormitorio y descanso','Paseo y transporte','Alimentación y lactancia','Higiene y baño','Ropa y complementos','Salud y seguridad','Documentación y trámites'];
const PREP=[[CATS[0],'Cuna o minicuna'],[CATS[0],'Colchón'],[CATS[0],'Sábanas y protector'],[CATS[0],'Saco o manta de dormir'],[CATS[1],'Cochecito'],[CATS[1],'Silla de coche (grupo 0/0+ o evolutiva)'],[CATS[1],'Bolso o mochila de paseo'],[CATS[2],'Biberones y tetinas'],[CATS[2],'Esterilizador'],[CATS[2],'Cojín de lactancia'],[CATS[2],'Baberos y muselinas'],[CATS[3],'Bañera y toallas con capucha'],[CATS[3],'Gel y crema'],[CATS[3],'Cambiador'],[CATS[3],'Toallitas'],[CATS[4],'Bodys y pijamas'],[CATS[4],'Gorro, calcetines y manoplas'],[CATS[4],'Ropa de abrigo'],[CATS[5],'Termómetro, suero y gasas'],[CATS[5],'Cortaúñas y cepillo para bebé'],[CATS[6],'Inscripción del nacimiento y libro de familia'],[CATS[6],'Tarjeta sanitaria del bebé'],[CATS[6],'Elegir pediatra'],[CATS[6],'Trámites de la prestación por nacimiento']];
const OLDC={'Cuna y ropa de cama':CATS[0],'Paseo':CATS[1],'Baño y cambio':CATS[3],'Ropa':CATS[4],'Botiquín':CATS[5]};
const PS={pend:['Pendiente','warnbg','warn'],comp:['Comprado','accbg','acc'],reg:['Regalo','t2','ok'],no:['No necesario','line','mute']};
const TROPA=['0-1 m','3 m','6 m','9 m','12 m'];
const PRI={imp:'Imprescindible',conv:'Conveniente',opc:'Opcional'};
const ECO_IC='<svg viewBox="0 0 24 24"><path d="M17.5 7.5a6 6 0 1 0 0 9M6 10.5h8M6 13.5h7"/></svg>';
let prepOpen={},prepTab='lista',prepFilt='all';

/* Utilidades numéricas, texto y fechas */
const numD=id=>{const el=$(id);if(!el)return undefined;let s=String(el.value).trim();if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'');const v=parseFloat(s.replace(',','.'));return isFinite(v)&&v>0?v:undefined};
const tNorm=t=>String(t||'').toLowerCase().replace(/\s+/g,'').replace(/mes(es)?$/,'m');
const webOk=u=>/^https?:\/\//i.test(u||'');
const eur=v=>{v=+v||0;const r=Math.round(v*100)/100;return r.toLocaleString('es-ES',{minimumFractionDigits:r%1?2:0,maximumFractionDigits:2})+' €'};
const eurU=v=>v.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:3})+' €';
const pl=(n,s,p)=>n+' '+(n===1?s:p);
const itemTot=x=>x.pt>0?+x.pt:(+x.p||0)*(+x.q||1);
const fCorta=f=>{if(!f)return'';const d=new Date(f.length===10?f+'T12:00':f);return isNaN(d)?'':d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})};
const fIso=t=>{const d=new Date(t);return isNaN(d)?'':d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const mesKey=t=>{const d=typeof t==='string'&&t.length>=7?new Date(t.slice(0,10)+'T12:00'):new Date(t);if(isNaN(d))return'';return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const mesLbl=k=>{const[y,m]=k.split('-').map(Number),s=new Date(y,m-1,15).toLocaleDateString('es-ES',{month:'long',year:'numeric'});return s.charAt(0).toUpperCase()+s.slice(1)};

function prep(){
  if(!cfg.prep||cfg.prepV!==2){const cur=cfg.prep||[];cur.forEach(x=>{x.c=OLDC[x.c]||x.c});PREP.forEach(([c,n])=>{if(!cur.some(x=>x.n===n))cur.push({id:'p'+Math.random().toString(36).slice(2,8),c,n,s:'pend'})});cfg.prep=cur;cfg.prepV=2;saveCfg()}
  return cfg.prep}
const catsAll=P=>[...CATS,...new Set(P.map(x=>x.c).filter(c=>!CATS.includes(c)))];
const extraCats=()=>[...new Set((cfg.gastos||[]).map(r=>r.c).filter(Boolean))];
const presuOn=()=>{const B=cfg.presu;if(!B)return false;if(typeof B.on==='boolean')return B.on;return Object.keys(B).some(k=>k!=='on'&&B[k]>0)};
const presuCats=()=>{const B=cfg.presu||{},all=[...new Set([...catsAll(prep()),'Pañales',...extraCats()])];
  const docUsado=B[CATS[6]]>0||prep().some(x=>x.c===CATS[6]&&itemTot(x)>0)||(cfg.gastos||[]).some(r=>r.c===CATS[6]&&r.p>0);
  return all.filter(c=>c!==CATS[6]||docUsado)};

function vPresu(g){
  if(!presuOn())return'<div class="row" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)"><span class="mute">Presupuesto límite: desactivado</span><button class="lnk" data-a="presu">Activar</button></div>';
  const B=cfg.presu||{},byC=Object.fromEntries(g.porCat.map(r=>[r.c,r]));
  const barra=(n,vg,vp,max)=>{
    const est=vg+vp,pg=Math.max(0,Math.min(100,Math.round(vg/max*100))),pp=Math.min(100-pg,Math.round(vp/max*100));
    const msg=vg>max?'<div style="color:var(--warn);font-size:13px;margin-top:3px">Te has pasado '+eur(vg-max)+'</div>':
      est>max?'<div style="color:var(--warn);font-size:13px;margin-top:3px">Con lo pendiente te pasarías '+eur(est-max)+' (estimado: '+eur(est)+')</div>':
      '<div class="mute" style="margin-top:3px">Margen: '+eur(max-est)+(vp>0?' · estimado '+eur(est):'')+'</div>';
    return'<div style="margin-top:10px"><div class="row"><span>'+esc(n)+'</span><span class="mute">'+eur(vg)+' de '+eur(max)+'</span></div><div class="bar2"><i class="bg'+(vg>max?' ov':'')+'" style="width:'+pg+'%"></i>'+(pp>0?'<i class="bp" style="width:'+pp+'%"></i>':'')+'</div>'+msg+'</div>'};
  const filas=(B.$t?barra('Presupuesto total',g.gast,g.prev,B.$t):'')+presuCats().filter(c=>B[c]>0).map(c=>{const r=byC[c]||{gast:0,prev:0};return barra(c,r.gast,r.prev,B[c])}).join('');
  return'<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line)">'+(filas||'<div class="mute">Presupuesto activado sin importes todavía.</div>')+'<div style="margin-top:6px"><button class="lnk" data-a="presu">Configurar presupuesto</button></div></div>'}

function itemRow(x){
  const[l,bg,fg]=PS[x.s],tot=Eco.fila(x,"pe").bruto/100,u=(x.paq||1)*(x.upp||0);
  const pTxt=tot>0?(x.q>1&&!x.pt?eur(tot)+' ('+x.q+' × '+eur(x.p)+')':(x.q>1?eur(tot)+' · ×'+x.q:eur(tot))):x.q>1?'×'+x.q:'';
  const tags=[pTxt,x.aporte&&x.s==="comp"&&"Regalado "+eur(x.aporte),x.prometido&&"Regalo pendiente",x.seg&&'2.ª mano',x.s==='comp'&&x.f&&fCorta(x.f),x.tienda&&esc(x.tienda),x.nota&&esc(x.nota)].filter(Boolean).join(' · ');
  const extra=[
    tot>0&&u&&eurU(tot/u)+' por '+(/toallita/i.test(x.n)?'toallita':'unidad'),
    x.tl&&'Talla '+esc(x.tl)+(x.q>1?' · '+x.q+' ud.':''),
    x.pri&&PRI[x.pri]
  ].filter(Boolean).map(t=>'<div class="mute">'+t+'</div>').join('');
  return'<div class="it" style="gap:8px"><div data-a="pe" data-v="'+x.id+'" style="flex:1;min-width:0;cursor:pointer'+(x.s==='no'?';opacity:.55;text-decoration:line-through':'')+'"><div style="font-size:15px">'+esc(x.n)+'</div>'+(tags?'<div class="mute">'+tags+'</div>':'')+extra+'</div><button class="sec" style="padding:6px 10px;white-space:nowrap;background:var(--'+bg+');color:var(--'+fg+')" data-a="prc" data-v="'+x.id+'">'+(x.s==='reg'&&['prestamo','herencia','muestra'].includes(x.modo)?Eco.tipos[x.modo]:l)+'</button></div>'}

function vPrep(){
  const P=prep(),g=Eco.presupuesto(Eco.libro());
  let h='<h1>Preparativos</h1>'+SG('ptab',[['lista','Lista',IC.prep],['eco','Economía',ECO_IC]],prepTab,1);
  if(prepTab==='eco')return h+vEco();

  const act=P.filter(x=>x.s!=='no'),ok=act.filter(x=>x.s==='comp'||x.s==='reg'),pct=act.length?Math.round(ok.length/act.length*100):0,
    nc=P.filter(x=>x.s==='comp').length,nr=P.filter(x=>x.s==='reg').length,
    impPend=P.filter(x=>x.pri==='imp'&&x.s==='pend'),
    falRopa=TROPA.filter(t=>!P.some(x=>x.c===CATS[4]&&tNorm(x.tl)===tNorm(t)&&(x.s==='comp'||x.s==='reg')));

  h+='<div class="card hero"><div class="row"><div><div class="mute">Preparado</div><div class="val" style="font-size:30px">'+pct+'%</div></div><div class="mute" style="text-align:right">'+ok.length+' de '+act.length+' productos<br>'+nc+' comprados · '+nr+' regalos</div></div><div class="bar"><i style="width:'+pct+'%"></i></div>'+
    '<div class="eco-sum" data-a="ptab" data-v="eco"><span>Neto familiar: <b>'+eur(g.gast)+'</b>'+(g.prev>0?' · Pend.: '+eur(g.prev):'')+'</span><span class="mute">Economía ›</span></div></div>';

  if(impPend.length)h+='<div class="card"><b>Lo imprescindible que falta</b><div class="mute">'+impPend.map(x=>esc(x.n)).join(', ')+'</div></div>';

  h+=T2('pfil',[['all','Todos'],['pend','Pendientes'],['imp','Imprescindibles'],['comp','Comprados'],['sinp','Sin precio'+(g.sinP?' ('+g.sinP+')':'')]],prepFilt,1);
  h+='<button class="sec" style="width:100%;margin-bottom:10px" data-a="padd">Añadir producto</button>';

  const match=x=>{
    if(prepFilt==='pend')return x.s==='pend';
    if(prepFilt==='imp')return x.pri==='imp'&&x.s==='pend';
    if(prepFilt==='comp')return x.s==='comp';
    if(prepFilt==='sinp')return x.s==='comp'&&!(itemTot(x)>0);
    return true;
  };
  let any=false;
  catsAll(P).forEach(c=>{
    const L0=P.filter(x=>x.c===c),L=L0.filter(match);
    if(prepFilt!=='all'&&!L.length)return;
    if(!L0.length&&!CATS.includes(c))return;
    any=true;
    const dn=L0.filter(x=>x.s==='comp'||x.s==='reg').length,na=L0.filter(x=>x.s!=='no').length;
    const ropaAv=c===CATS[4]&&falRopa.length&&(prepFilt==='all'||prepFilt==='pend')?'<div class="mute" style="color:var(--warn);padding:6px 0">Tallas sin cubrir: '+falRopa.join(', ')+'</div>':'';
    h+='<details class="card"'+(prepOpen[c]||prepFilt!=='all'?' open':'')+'><summary data-a="pg" data-v="'+esc(c)+'"><span>'+esc(c)+'</span><span class="mute">'+(prepFilt==='all'?dn+'/'+na:L.length)+'</span></summary>'+ropaAv+(L.length?L.map(itemRow).join(''):'<div class="mute" style="padding:8px 0">Sin productos.</div>')+(prepFilt==='all'?'<button class="lnk" data-a="padd" data-v="'+esc(c)+'">+ Añadir aquí</button>':'')+'</details>';
  });
  if(!any)h+='<div class="card mute" style="text-align:center;padding:18px 14px">No hay productos con este filtro.</div>';
  return h+'<div class="mute" style="margin:6px 2px">Toca un producto para editarlo y el estado para cambiarlo.</div>';
}

function prepForm(x){
  const P=prep(),pm=( !(x.s==='reg'&&!x.modo&&x.vr)&&x.q>1&&!x.pt&&x.p)?'ud':'tot',pv=x.s==='reg'&&!x.modo&&x.vr?x.vr:pm==='ud'?x.p:(x.pt||itemTot(x)||''),
    showF=x.s==='comp'||x.s==='reg'||!!x.f,showVr=!!x.seg,openPk=!!(x.paq||x.upp),openDet=!!(x.tl||x.pri||x.url);
  return'<label>Nombre</label><input id="en" value="'+esc(x.n)+'">'+
    '<label>Categoría</label><select id="ec">'+catsAll(P).map(c=>'<option'+(c===x.c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select><input id="ecn" placeholder="o crea una categoría nueva" style="margin-top:-4px">'+
    '<label>Estado</label>'+chips('es',[['pend','Pendiente'],['comp','Comprado'],['reg','Regalo'],['no','No necesario']],x.s)+
    '<label>Precio</label>'+chips('pm',[['tot','Precio total'],['ud','Por unidad']],pm)+
    '<div class="grid"><div><label id="epl">'+(pm==='ud'?'Precio unidad (€)':'Precio total (€)')+'</label><input id="ep" type="text" inputmode="decimal" value="'+esc(pv)+'"></div><div><label>Cantidad</label><input id="eq" type="number" inputmode="numeric" placeholder="1" value="'+esc(x.q)+'"></div></div>'+
    '<details class="fdet"'+(openPk?' open':'')+'><summary>Desglosar paquetes (precio por unidad)</summary><div class="grid"><div><label>Paquetes</label><input id="epq" type="number" inputmode="numeric" value="'+esc(x.paq)+'"></div><div><label>Unidades por paquete</label><input id="eup" type="number" inputmode="numeric" value="'+esc(x.upp)+'"></div></div></details>'+
    '<div id="efbox"'+(showF?'':' hidden')+'><label>Fecha de compra o recepción</label><input id="ef" type="date" value="'+esc(x.f||'')+'"></div>'+
    '<label>Condición</label>'+chips('eseg',[['0','Nuevo'],['1','2.ª mano']],x.seg?'1':'0')+
    ecoCampos(x,'pe')+
    '<div id="evrbox"'+(showVr?'':' hidden')+'><label>Precio nuevo de referencia (€)</label><input id="evr" inputmode="decimal" value="'+esc(x.s==='reg'&&!x.modo?'':x.vr)+'"></div>'+
    '<label>Tienda o procedencia</label><input id="et" value="'+esc(x.tienda)+'"><label>Notas</label><input id="eo" value="'+esc(x.nota)+'">'+
    '<details class="fdet"'+(openDet?' open':'')+'><summary>Más detalles (prioridad, talla, enlace)</summary>'+
      '<label>Prioridad</label><select id="epr"><option value="">Sin indicar</option>'+Object.entries(PRI).map(([k,t])=>'<option value="'+k+'"'+(x.pri===k?' selected':'')+'>'+t+'</option>').join('')+'</select>'+
      '<label>Talla (solo ropa; elige o escribe)</label><input id="etl" list="tlr" value="'+esc(x.tl)+'"><datalist id="tlr">'+TROPA.map(t=>'<option value="'+t+'">').join('')+'</datalist>'+
      '<label>Enlace del producto (opcional)</label><input id="eu" type="url" placeholder="https://" value="'+esc(x.url)+'">'+(webOk(x.url)?'<a class="lnk" href="'+esc(x.url)+'" target="_blank" rel="noopener">Abrir enlace</a>':'')+
    '</details>';
}
function prepRead(x){
  const n=$('en').value.trim();if(!n)return false;
  const q=parseInt($('eq').value),qn=q>0?q:undefined,pr=numD('ep'),pm=chipVal('pm')||'tot',s=chipVal('es')||x.s,seg=chipVal('eseg')==='1';
  const u=$('eu').value.trim(),f=$('ef').value||undefined;
  if(!ecoLeer(x,'pe',pm==='ud'?pr*(qn||1):pr))return false;
  Object.assign(x,{
    n,c:$('ecn').value.trim()||$('ec').value,s,q:qn,
    pt:pm==='tot'?pr:undefined,
    p:pr?(pm==='tot'?pr/(qn||1):pr):undefined,
    paq:numD('epq'),upp:numD('eup'),
    f:f||(x.s!==s&&['comp','reg'].includes(s)?dkey(0):undefined),
    seg:seg||undefined,vr:numD('evr'),
    tienda:$('et').value.trim(),nota:$('eo').value.trim(),
    pri:$('epr').value||undefined,tl:$('etl').value.trim()||undefined,
    url:u?(webOk(u)?u:'https://'+u):undefined
  });
  return true;
}

/* Reacción instantánea de chips en los formularios de Preparativos y Presupuesto */
document.addEventListener('click',e=>{
  const b=e.target.closest('.chips button');if(!b)return;const pid=b.parentNode.id;
  if(pid==='pm'&&$('epl'))$('epl').textContent=b.dataset.v==='ud'?'Precio unidad (€)':'Precio total (€)';
  if(pid==='pron'&&$('prbox'))$('prbox').hidden=b.dataset.v!=='1';
  if(pid==='es'||pid==='eseg'){
    const s=chipVal('es'),sg=chipVal('eseg')==='1';
    if($('efbox')){$('efbox').hidden=!['comp','reg'].includes(s)&&!$('ef').value;if(['comp','reg'].includes(s)&&!$('ef').value)$('ef').value=dkey(0)}
    if($('evrbox'))$('evrbox').hidden=!sg;
  }
  if(pid==='gseg'&&$('gvrbox'))$('gvrbox').hidden=b.dataset.v!=='1';
});

function gastoForm(r){
  const cats=[...new Set([...CATS.filter(c=>c!==CATS[6]),...extraCats(),'Otros'])],openPk=!!(r.paq||r.upp),
    openMas=!!(r.seg||r.tienda||r.nota||openPk);
  return'<label>Concepto</label><input id="gn2" placeholder="Ej.: Toallitas, leche, farmacia" value="'+esc(r.n)+'">'+
    '<label>Categoría</label><select id="gc2">'+cats.map(c=>'<option'+(c===r.c?' selected':'')+'>'+esc(c)+'</option>').join('')+'</select>'+
    '<div class="grid"><div><label>Valor total (€)</label><input id="gp2" type="text" inputmode="decimal" value="'+esc(r.p)+'"></div><div><label>Fecha</label><input id="gf2" type="date" value="'+esc(r.f||(r.id?'':dkey(0)))+'"></div></div>'+
    ecoCampos(r,'ged')+
    '<details class="fdet"'+(openMas?' open':'')+'><summary>Más detalles (2.ª mano, paquetes, tienda, nota)</summary>'+
      '<label>Condición</label>'+chips('gseg',[['0','Nuevo'],['1','2.ª mano']],r.seg?'1':'0')+
      '<div id="gvrbox"'+(r.seg?'':' hidden')+'><label>Precio nuevo de referencia (€, opcional)</label><input id="gvr2" type="text" inputmode="decimal" value="'+esc(r.vr)+'"></div>'+
      '<details class="fdet"'+(openPk?' open':'')+'><summary>Desglosar paquetes (precio por unidad)</summary><div class="grid"><div><label>Paquetes</label><input id="gpq2" type="number" inputmode="numeric" value="'+esc(r.paq)+'"></div><div><label>Unidades por paquete</label><input id="gup2" type="number" inputmode="numeric" value="'+esc(r.upp)+'"></div></div></details>'+
      '<label>Tienda (opcional)</label><input id="gt2" value="'+esc(r.tienda)+'"><label>Notas (opcional)</label><input id="go2" value="'+esc(r.nota)+'">'+
    '</details>';
}
function gastoRead(r){
  const n=$('gn2').value.trim(),p=numD('gp2');if(!n||!ecoLeer(r,'ged',p))return false;
  const f=$('gf2').value||(r.id?'':dkey(0)),seg=chipVal('gseg')==='1';
  Object.assign(r,{n,c:$('gc2').value,p,f,t:f?new Date(f+'T12:00').getTime():undefined,seg:seg||undefined,vr:seg?numD('gvr2'):undefined,paq:numD('gpq2'),upp:numD('gup2'),tienda:$('gt2').value.trim(),nota:$('go2').value.trim()});
  return true;
}

/* ===== Pañales ===== */
function consumo(){
  const n=Date.now(),L=Store.live().filter(e=>e.tipo==='panal');if(!L.length)return null;
  const first=Math.min(...L.map(e=>e.inicio)),dias=Math.max(1,Math.min(7,(n-first)/864e5)),u=L.filter(e=>e.inicio>=n-7*864e5).length;
  return{dia:u/dias,sem:u/dias*7,ok:(n-first)>=2*864e5};
}
function panPrecioMed(){
  const M=(cfg.panMov||[]).filter(m=>!m.soloStock&&m.tipo==='compra'&&m.precio>0&&m.uds>0);
  const p=M.reduce((a,m)=>a+Math.max(0,m.precio-(m.aporte||0)),0),u=M.reduce((a,m)=>a+m.uds,0);
  return u>0?p/u:0;
}
/* Estimación orientativa de pañales en el primer año (bebé de peso medio). Por talla: días de vida en que se suele usar [desde, hasta) y pañales al día.
   La talla 0 solo se cuenta si el primer peso registrado es menor de 3 kg (entonces la talla 1 empieza a las 2 semanas). */
const PEST={'0':[0,14,10],'1':[0,42,10],'2':[42,120,8],'3':[120,270,6.5],'4':[270,365,5.5]};
function estPan(){
  const p=medidas().find(e=>e.datos.peso&&(!cfg.nac||mesesDe(e.inicio)<0.5)),peq=!!(p&&+p.datos.peso<3),
    nac=cfg.nac&&!nacFut()?new Date(cfg.nac).getTime():null,hoy=nac?Math.max(0,(Date.now()-nac)/864e5):0,ia=TAL.indexOf(cfg.talla),R={};
  TAL.forEach((t,i)=>{let[a,b,r]=PEST[t];if(t==='0'&&!peq){R[t]={tot:0,fal:0,r};return}if(t==='1'&&peq)a=14;
    const tot=Math.round((b-a)*r/10)*10;let rest=Math.max(0,b-Math.max(a,hoy));
    if(ia>=0&&i<ia)rest=0;else if(ia===i)rest=Math.max(rest,7); /* la talla en uso manda sobre la edad */
    R[t]={tot,fal:Math.round(rest*r/10)*10,r,sup:!!nac&&rest===0,a,b}});
  return{R,nac:!!nac,peq,tot:TAL.reduce((s,t)=>s+R[t].tot,0)}}
const semM=d=>d<56?Math.round(d/7)+' sem.':Math.round(d/30.4)+' meses';
function vEst(S){
  const E=estPan(),fal=TAL.reduce((s,t)=>s+Math.max(0,E.R[t].fal-(S[t]||0)),0),pm=panPrecioMed();
  let h='<h2>Estimación del primer año</h2><div class="card" style="padding:2px 14px">';
  TAL.forEach(t=>{const e=E.R[t],u=S[t]||0;if(!e.tot&&!u)return;
    const nec=E.nac?e.fal:e.tot,dif=u-nec,pc=nec?Math.min(100,Math.round(u/nec*100)):100;
    const est=e.sup?(u?'<span class="mute">Superada · sobran '+u+'</span>':'<span class="mute">Superada</span>'):!nec?'<span class="mute">No suele hacer falta</span>':dif>=0?'<b style="color:var(--ok)">Cubierta'+(dif?' (+'+dif+')':'')+'</b>':'<b style="color:var(--warn)">Faltan ~'+(-dif)+'</b>';
    h+='<div class="it" style="display:block;padding:11px 0"><div class="row"><b>Talla '+t+'</b>'+est+'</div><div class="mute" style="margin-top:2px">'+(e.sup?'Por edad o talla ya no se usa (≈'+e.tot+' en total)':'Tienes '+u+' de ~'+nec+(E.nac&&nec<e.tot?' que aún harían falta (≈'+e.tot+' en total)':' estimados'))+(e.tot?' · '+(e.a?'de '+semM(e.a)+' ':'desde el nacimiento ')+'a '+semM(e.b)+', unos '+fx(e.r)+' al día':' · solo si pesa menos de 3 kg')+'</div>'+(nec&&!e.sup?'<div class="bar" style="margin-top:6px"><i style="width:'+pc+'%;background:var(--'+(dif>=0?'ok':'mint')+')"></i></div>':'')+'</div>'});
  h+='</div><div class="mute" style="margin:6px 2px 10px">Total aproximado en el primer año: unos '+E.tot.toLocaleString('es-ES')+' pañales'+(fal?' · te faltarían unos '+fal.toLocaleString('es-ES')+(pm?' (~'+eur(Math.round(fal*pm))+' al precio medio actual)':''):'')+'. Es orientativo: cada bebé cambia de talla según su peso; marca la talla en uso para ajustar.'+(E.peq?'':' La talla 0 solo se cuenta si el primer peso registrado es menor de 3 kg.')+'</div>';
  return h}
function vPan(){
  const S=cfg.stock||{},inf=cfg.panInfo||{},tot=TAL.reduce((a,t)=>a+(S[t]||0),0),c=consumo(),pm=panPrecioMed(),mx=Math.max(1,...TAL.map(t=>S[t]||0)),act=cfg.talla,i=TAL.indexOf(act),sig=i>=0?TAL.slice(i+1).find(t=>(S[t]||0)>0):null;
  let h='<h1>Pañales</h1><div class="card hero" style="margin-top:12px"><div class="mute">Pañales disponibles</div><div class="val" style="font-size:34px">'+tot+'</div><div class="mute">'+(act?'Talla en uso: '+act+(sig?' · siguiente con stock: talla '+sig:''):'Toca una talla para marcarla como en uso')+'</div>'+(c&&c.ok&&tot?'<div class="mute" style="margin-top:6px">Con tu consumo actual, unos '+Math.floor(tot/c.dia)+' días en total (orientativo)</div>':'')+'</div><button class="sec" style="width:100%;margin-bottom:6px" data-a="pana">Registrar compra o regalo</button>';
  h+='<h2>Existencias por talla</h2><div class="card" style="padding:2px 14px">'+TAL.map(t=>{const u=S[t]||0,m=inf[t]||{},nom=[m.marca,m.modelo].filter(Boolean).join(' ');
    return'<div class="it ev" data-a="pant" data-v="'+t+'" style="display:block;padding:11px 0"><div class="row"><b>Talla '+t+(act===t?' <span class="pill">en uso</span>':t===sig?' <span class="pill" style="background:var(--t2);color:var(--ok)">siguiente</span>':'')+'</b><b>'+u+'</b></div><div class="bar" style="background:var(--line);margin-top:6px"><i style="width:'+Math.round(u/mx*100)+'%;background:var('+(act===t?'--acc':'--mint')+')"></i></div>'+(nom?'<div class="mute" style="margin-top:4px">'+esc(nom)+(m.upp?' · paquetes de '+m.upp:'')+'</div>':'')+'</div>'}).join('')+'</div>'+vEst(S);
  h+='<h2>Consumo</h2><div class="card">';
  if(!c)h+='<div class="mute">Aún no hay pañales registrados en Hoy.</div>';
  else if(!c.ok)h+='<div class="mute">Necesito al menos 2 días de registros para calcular el consumo.</div>';
  else{const d=act&&S[act]?Math.floor(S[act]/c.dia):null;
    h+='<div class="it"><span>Media diaria</span><b>'+fx(c.dia)+' pañales</b></div><div class="it"><span>Consumo semanal</span><b>'+Math.round(c.sem)+' pañales</b></div>'+(d!==null?'<div class="it"><span>Talla '+act+' en uso</span><b style="color:var(--'+(d<7?'warn':'ink')+')">unos '+d+' días</b></div>':'')+(d!==null&&d<7?'<div class="mute" style="margin-top:6px">La talla '+act+' podría agotarse pronto.</div>':'');}
  if(pm>0)h+='<div class="it"><span>Precio medio pagado</span><b>'+eurU(pm)+'/pañal</b></div>'+(c&&c.ok?'<div class="it"><span>Gasto mensual estimado</span><b>~'+eur(Math.round(c.dia*30.4*pm))+'/mes</b></div>':'');
  h+='<div class="mute" style="margin-top:8px">Estimaciones orientativas basadas en tu consumo real de los últimos 7 días. Cambian con la edad y el cambio de talla.</div></div>';
  const M=(cfg.panMov||[]).slice().sort((a,b)=>b.t-a.t).slice(0,8);
  if(M.length)h+='<h2>Movimientos</h2><div class="card" style="padding:2px 14px">'+M.map(m=>{
    const pu=m.tipo==='compra'&&m.precio>0&&m.uds>0?' · '+eurU((m.precio-(m.aporte||0))/m.uds)+'/pañal':'';
    return'<div class="it"><div><b style="font-size:15px">'+({compra:'Compra',regalo:'Regalo',ajuste:'Ajuste'})[m.tipo]+' · talla '+m.talla+'</b><div class="mute">'+new Date(m.t).toLocaleDateString('es-ES',{day:'numeric',month:'short'})+(m.paq&&m.tipo!=='ajuste'?' · '+m.paq+' × '+m.upp:'')+(m.soloStock?' · Solo stock':m.precio?' · '+eur(m.precio):'')+pu+([m.marca,m.modelo].filter(Boolean).length?' · '+esc([m.marca,m.modelo].filter(Boolean).join(' ')):'')+(m.nota?' · '+esc(m.nota):'')+'</div>'+(m.tipo==='ajuste'?'':'<button class="lnk" data-a="epan" data-v="'+esc(m.id)+'">Editar importe</button>')+'</div><div class="row" style="gap:6px"><b style="color:var(--'+(m.uds<0?'warn':'ok')+')">'+(m.uds>0?'+':'')+m.uds+'</b><button class="lnk" aria-label="Quitar" data-a="pdelm" data-v="'+m.id+'">×</button></div></div>'}).join('')+'</div>';
  return h;
}
function vMas(){
  if(masSub){const T={eco:()=>vEco(true),des:vDes,pan:vPan,prep:vPrep,aju:vAju};return T[masSub]()}
  const R=[['eco','Economía','Compras, regalos y previsiones',ECO_IC],['pan','Pañales','Existencias, compras y consumo',IC.panal],['prep','Preparativos','Lista de productos y economía',IC.prep],['des','Desarrollo','Diario, hitos, postura y alimentación',IC.alim],['aju','Ajustes','Perfil del bebé, tema y copia de seguridad',ico.aju]];
  return'<h1>Más</h1><div class="card" style="padding:0 14px;margin-top:12px">'+R.map(([k,t,d,ic])=>'<div class="it mi" data-a="mas" data-v="'+k+'"><div class="ic g0">'+ic+'</div><div style="flex:1"><b>'+t+'</b><div class="mute">'+d+'</div></div><span class="mute">›</span></div>').join('')+'</div>';
}

/* Acciones de Preparativos, Economía y Pañales */
Object.assign(ACT,{
  ptab(v){prepTab=v;render()},
  pfil(v){prepFilt=v;render()},
  pgo(v){prepTab='lista';prepFilt=v;render()},
  pg(c){prepOpen[c]=!prepOpen[c]},
  prc(id){const x=prep().find(p=>p.id===id);x.s={pend:'comp',comp:'reg',reg:'no',no:'pend'}[x.s];
    if(x.s==='reg'){x.modo='regalo';delete x.aporte;delete x.pagador}
    if(x.s!=='pend')delete x.prometido;
    if(['comp','reg'].includes(x.s)&&!x.f)x.f=dkey(0);
    saveCfg();render();
    if(x.s==='comp'&&!(itemTot(x)>0))toast('Marcado como comprado',()=>ACT.pe(id),'Añadir precio',6000)},
  pe(id){const x=prep().find(p=>p.id===id);sheet('<h2 style="margin-top:0">Producto</h2>'+prepForm(x)+'<div class="grid"><button class="sec" data-a="pmv" data-v="'+id+':-1">Subir</button><button class="sec" data-a="pmv" data-v="'+id+':1">Bajar</button></div><button class="sec bad" style="width:100%;margin:10px 0" data-a="pdel" data-v="'+id+'">Eliminar producto</button>',()=>{if(!prepRead(x))return false;saveCfg();render()})},
  padd(c){const x={n:'',c:c||CATS[0],s:'pend'};sheet('<h2 style="margin-top:0">Nuevo producto</h2>'+prepForm(x),()=>{if(!prepRead(x))return false;x.id='p'+Math.random().toString(36).slice(2,8);prep().push(x);saveCfg();render()})},
  pmv(v){const[id,d]=v.split(':'),P=prep(),i=P.findIndex(x=>x.id===id),c=P[i].c;let j=i+ +d;while(j>=0&&j<P.length&&P[j].c!==c)j+=+d;closeSheet();if(j<0||j>=P.length)return;[P[i],P[j]]=[P[j],P[i]];saveCfg();render()},
  pdel(id){closeSheet();const P=prep(),i=P.findIndex(x=>x.id===id),x=P.splice(i,1)[0];ecoQuitarTicket(x);saveCfg();render();toast('Producto eliminado',()=>{P.splice(i,0,x);saveCfg();render()})},
  presu(){
    const B=cfg.presu||{},on=presuOn(),K=['$t',...presuCats()];
    sheet('<h2 style="margin-top:0">Presupuesto límite</h2>'+
      chips('pron',[['0','Sin límite'],['1','Con presupuesto']],on?'1':'0')+
      '<div class="mute" style="margin:-4px 0 10px">Si prefieres solo llevar la cuenta de lo gastado sin fijar un tope, déjalo en «Sin límite».</div>'+
      '<div id="prbox"'+(on?'':' hidden')+'>'+ecoInput('prmes','Límite mensual (€)',B.$mes)+K.map((c,i)=>'<label>'+(i?esc(c):'Presupuesto total (€)')+'</label><input id="pr'+i+'" type="text" inputmode="decimal" value="'+esc(B[c])+'">').join('')+'</div>',()=>{
      const act=chipVal('pron')==='1';
      if(!act){cfg.presu=Object.assign({},B,{on:false});saveCfg();render();toast('Presupuesto límite desactivado',null);return}
      const N={on:true,$mes:numD("prmes")};K.forEach((c,i)=>{const v=numD('pr'+i);if(v)N[c]=v});
      cfg.presu=N;saveCfg();render();toast('Presupuesto guardado',null);
    });
  },
  gadd(modo){
    const r={n:'',c:CATS[3],f:dkey(0),modo:modo||'compra'};
    sheet('<h2 style="margin-top:0">Nuevo movimiento</h2>'+gastoForm(r),()=>{
      if(!gastoRead(r))return false;r.id='g'+Date.now().toString(36);
      cfg.gastos=(cfg.gastos||[]).concat(r);saveCfg();render();
      toast('Movimiento guardado',()=>ACT.gdel(r.id));
    });
  },
  ged(id){
    const r=(cfg.gastos||[]).find(x=>x.id===id);if(!r)return;
    sheet('<h2 style="margin-top:0">Editar movimiento</h2>'+gastoForm(r)+'<button class="sec bad" style="width:100%;margin:10px 0" data-a="gdel" data-v="'+id+'">Eliminar gasto</button>',()=>{
      if(!gastoRead(r))return false;saveCfg();render();
    });
  },
  gdel(id){
    closeSheet();const L=cfg.gastos||[],i=L.findIndex(x=>x.id===id);if(i<0)return;
    const x=L.splice(i,1)[0];cfg.gastos=L;ecoQuitarTicket(x);saveCfg();render();
    toast('Gasto eliminado',()=>{cfg.gastos=(cfg.gastos||[]).slice();cfg.gastos.splice(i,0,x);saveCfg();render()});
  },
  pant(t){panel('<h2 style="margin-top:0">Talla '+t+' · '+((cfg.stock||{})[t]||0)+' unidades</h2><div class="pg"><button data-a="pana" data-v="'+t+'">'+IC.panal+'Añadir</button><button data-a="padj" data-v="'+t+'">'+IC.medida+'Ajustar</button></div>'+(cfg.talla===t?'':'<button class="sec" style="width:100%" data-a="tal2" data-v="'+t+'">Usar esta talla</button>'))},
  tal2(t){closeSheet();cfg.talla=t;saveCfg();render()},
  stka(t){ACT.pana(t)},
  pana(t){const tl=t||cfg.talla||'1',inf=(cfg.panInfo||{})[tl]||{};
    sheet('<h2 style="margin-top:0">Registrar pañales</h2>'+chips('mt',[['compra','Compra'],['regalo','Regalo']],'compra')+'<label>Talla</label><select id="mtl">'+TAL.map(x=>'<option'+(x===tl?' selected':'')+'>'+x+'</option>').join('')+'</select><label>Marca</label><input id="mmk" value="'+esc(inf.marca)+'"><label>Modelo</label><input id="mmo" value="'+esc(inf.modelo)+'"><div class="grid"><div><label>Paquetes</label><input id="mpq" type="number" inputmode="numeric" value="1"></div><div><label>Unidades por paquete</label><input id="mup" type="number" inputmode="numeric" value="'+esc(inf.upp)+'"></div></div><label>Valor total de los pañales (€)</label><input id="mpr" type="text" inputmode="decimal" placeholder="También si son un regalo">'+ecoCampos({},'epan')+'<label>Fecha</label><input id="mdt" type="date" value="'+dkey(0)+'"><label>Notas</label><input id="mnt">',()=>{
      const paq=+$('mpq').value,upp=+$('mup').value,pr=numD('mpr');if(!(paq>0)||!(upp>0))return false;
      const f=$('mdt').value,mv={id:'m'+Date.now().toString(36),t:f===dkey(0)?Date.now():new Date(f+'T12:00').getTime(),talla:$('mtl').value,tipo:chipVal('mt'),paq,upp,uds:paq*upp,marca:$('mmk').value.trim(),modelo:$('mmo').value.trim(),nota:$('mnt').value.trim()};
      if(!ecoLeer(mv,'epan',pr))return false;
      if(pr>0)mv.precio=pr;
      cfg.panMov=(cfg.panMov||[]).concat(mv);cfg.stock=cfg.stock||{};cfg.stock[mv.talla]=(cfg.stock[mv.talla]||0)+mv.uds;cfg.panInfo=cfg.panInfo||{};cfg.panInfo[mv.talla]={marca:mv.marca,modelo:mv.modelo,upp};if(!cfg.talla)cfg.talla=mv.talla;
      saveCfg();render();toast('+'+mv.uds+' pañales de talla '+mv.talla,()=>ACT.pdelm(mv.id))})},
  padj(t){const cur=(cfg.stock||{})[t]||0;sheet('<h2 style="margin-top:0">Ajustar talla '+t+'</h2><label>Unidades que hay ahora</label><input id="aj" type="number" inputmode="numeric" value="'+cur+'"><label>Motivo (opcional)</label><input id="ajn" placeholder="Ej.: recuento, regalo a otra familia">',()=>{
      const v=parseInt($('aj').value);if(!(v>=0)||v===cur)return false;
      cfg.panMov=(cfg.panMov||[]).concat({id:'m'+Date.now().toString(36),t:Date.now(),talla:t,tipo:'ajuste',uds:v-cur,nota:$('ajn').value.trim()});cfg.stock=cfg.stock||{};cfg.stock[t]=v;saveCfg();render()})},
  pdelm(id){const M=cfg.panMov||[],m=M.find(x=>x.id===id);if(!m)return;cfg.stock[m.talla]=Math.max(0,(cfg.stock[m.talla]||0)-m.uds);cfg.panMov=M.filter(x=>x.id!==id);ecoQuitarTicket(m);saveCfg();render()},
  elim(id){closeSheet();const e=Store.ev.find(x=>x.id===id),tl=e.tipo==='panal'&&e.datos.talla;if(tl){cfg.stock[tl]=(cfg.stock[tl]||0)+1;saveCfg()}Store.patch(id,{borrado:true});toast('Registro eliminado',()=>{if(tl){cfg.stock[tl]=Math.max(0,(cfg.stock[tl]||0)-1);saveCfg()}Store.patch(id,{borrado:false})})}
});
