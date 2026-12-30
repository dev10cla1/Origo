/* ===== Postura (0–6 meses): prevención serena de la plagiocefalia postural =====
   Solo orientativo, sin alertas intrusivas ni tono culpabilizador.
   - Eventos de tummy time: tipo 'postura', con inicio/fin y datos {modo:'crono'|'rapido', min?, nota?}.
   - Orientación en la cuna sincronizada en familia: cfg.postura = {cuna:'cabecero'|'pies', cunaAct, cunaPor}. */
const POS_ETAPAS=[
  {id:0,edad:'0–1 mes',min:5,max:15,tanda:'microsesiones de 1–3 min',
    posturas:'Boca abajo sobre tu pecho semirreclinado (piel con piel o pecho con pecho) o atravesado sobre tu regazo. También ratitos muy breves sobre una superficie firme.',
    estimulos:'Tu rostro a 20–30 cm, voz suave o tarjetas de alto contraste en blanco y negro alternando ambos lados.',
    esperar:'Al inicio aguanta pocos segundos y levanta o gira levemente la cabeza. Es normal que se canse pronto: suman más varios ratitos cortos.'},
  {id:1,edad:'1–3 meses',min:15,max:30,tanda:'tandas de 3–5 min',
    posturas:'En manta o colchoneta firme en el suelo, sobre tus piernas o con una toalla fina enrollada bajo el pecho si agradece un pequeño apoyo.',
    estimulos:'Espejo irrompible a su altura, sonajeros ligeros y tu cara moviéndose despacio de derecha a izquierda para invitarle a seguirte.',
    esperar:'Empieza a elevar la cabeza 45°–90° durante ratos algo más largos y a apoyarse poco a poco en los antebrazos.'},
  {id:2,edad:'3–4 meses',min:30,max:45,tanda:'sesiones de 5–10 min',
    posturas:'En el suelo sobre superficie firme, apoyando codos y antebrazos, alternando con ratitos de juego de lado (supervisado).',
    estimulos:'Juguetes suaves al alcance de ambas manos y objetos que ruedan o suenan suavemente para estimular el giro a los dos lados.',
    esperar:'Sostiene la cabeza con más firmeza, gira con curiosidad hacia ambos lados y empieza a intentar alcanzar juguetes.'},
  {id:3,edad:'4–6 meses',min:45,max:60,tanda:'integrados en juego libre',
    posturas:'Juego libre en el suelo sin restricciones: boca abajo apoyado en las manos, girando sobre sí mismo y ensayando los primeros volteos.',
    estimulos:'Juguetes dispuestos en semicírculo a derecha e izquierda para animarle a pivotar, estirarse y cambiar de apoyo.',
    esperar:'Se empuja con los brazos más estirados, libera una mano para coger objetos y prepara el giro de boca abajo a boca arriba.'}
];
const POS_CONSEJOS=[
  ['Regla del cambio de pañal','Aprovechar 1 o 2 minutos boca abajo tras varios cambios de pañal suma tiempo sin esfuerzo y convierte la postura en un pequeño juego.'],
  ['Limitar hamacas, capazos y sillas de coche','Reduce el tiempo despierto en superficies semirrígidas (la silla de coche, solo para viajar). El porteo ergonómico y el suelo libre descargan el apoyo de la cabeza.'],
  ['Parar antes del llanto','Si se cansa o se incomoda, cámbialo de postura con calma antes de que llore; así asocia el rato boca abajo con un momento agradable.'],
  ['Rodar de lado al cogerlo','En vez de levantarlo recto hacia arriba, gíralo suavemente hacia un lado antes de incorporarlo (alternando izquierda y derecha).'],
  ['Para dormir, siempre boca arriba','Colchón firme, despejado y sin cojines ni posicionadores. La alternancia en la cuna se hace siempre boca arriba.']
];
const POS_SENALES=[
  'Preferencia fija por mirar o apoyar la cabeza siempre hacia el mismo lado, con dificultad para girar al contrario.',
  'Inclinación constante del cuello hacia un hombro.',
  'Aplanamiento que no mejora o se acentúa hacia los 2–3 meses (o asimetría apreciable en orejas o frente).'
];

function posEtapaInfo(){
  const tieneNac=!!cfg.nac,esNacido=nacido();
  if(!tieneNac||!esNacido)return{etapa:POS_ETAPAS[0],superada:false,sinNac:!tieneNac,emb:tieneNac&&!esNacido,meses:0};
  const m=Math.max(0,mesesDe(Date.now()));
  if(m>=6)return{etapa:POS_ETAPAS[3],superada:true,sinNac:false,emb:false,meses:m};
  const idx=m<1?0:m<3?1:m<4?2:3;
  return{etapa:POS_ETAPAS[idx],superada:false,sinNac:false,emb:false,meses:m};
}
function posActiva(){return Store.live().find(e=>e.tipo==='postura'&&!e.fin)}
function posMsHoy(n){
  n=n||Date.now();
  const t0=dayStart(n),t1=t0+864e5;let tot=0;
  Store.live().forEach(e=>{
    if(e.tipo!=='postura')return;
    const f=e.fin||n;
    if(f>t0&&e.inicio<t1)tot+=Math.max(0,Math.min(f,t1)-Math.max(e.inicio,t0));
  });
  return tot;
}
function posMinTxt(ms){
  if(ms<=0)return'0 min';
  if(ms<60000)return Math.max(1,Math.round(ms/1000))+' s';
  return Math.floor(ms/60000)+' min';
}
function posDigInfo(s,n){
  if(!s.last)return null;
  const diff=n-s.last.inicio;
  if(diff<0||diff>=20*60000)return null;
  return Math.max(0,Math.floor(diff/60000));
}
function posToggle(){
  const P=posActiva(),t=Date.now();vibra();
  if(P){
    const fin=Math.max(t,P.inicio+1000);
    Store.patch(P.id,{fin});
    toast('Boca abajo guardado: '+durPos(fin-P.inicio),()=>Store.patch(P.id,{fin:null}));
  }else{
    const e=Store.add({tipo:'postura',inicio:t,fin:null,datos:{modo:'crono'}});
    toast('Boca abajo iniciado',()=>Store.patch(e.id,{borrado:true}));
  }
}
function posRapido(m){
  const mins=+m;if(![2,5].includes(mins))return;
  const fin=Date.now(),inicio=fin-mins*60000;vibra();
  const e=Store.add({tipo:'postura',inicio,fin,datos:{modo:'rapido',min:mins}});
  toast('+'+mins+' min de boca abajo',()=>Store.patch(e.id,{borrado:true}));
}
function posCunaToggle(){
  const prev=(cfg.postura&&cfg.postura.cuna==='pies')?'pies':'cabecero';
  const next=prev==='cabecero'?'pies':'cabecero';
  const prevObj=cfg.postura?Object.assign({},cfg.postura):null;
  cfg.postura=Object.assign({},cfg.postura||{},{cuna:next,cunaAct:Date.now(),cunaPor:(Sync.on&&Sync.uid)?Sync.uid:''});
  saveCfg();vibra();render();
  toast('Cuna alternada a '+(next==='pies'?'Pies':'Cabecero'),()=>{
    if(prevObj)cfg.postura=prevObj;else delete cfg.postura;
    saveCfg();render();
  });
}
function posCunaSvg(lado){
  const cy=lado==='pies'?33:13;
  return'<svg class="pos-svg" viewBox="0 0 36 46" aria-hidden="true">'+
    '<rect x="4" y="3" width="28" height="40" rx="6" fill="none" stroke="currentColor" stroke-width="1.8" opacity=".45"/>'+
    '<line x1="9" y1="7" x2="27" y2="7" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="'+(lado==='cabecero'?'.95':'.35')+'"/>'+
    '<line x1="9" y1="39" x2="27" y2="39" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="'+(lado==='pies'?'.95':'.35')+'"/>'+
    '<circle cx="18" cy="'+cy+'" r="4.5" fill="var(--acc)"/>'+
    '<path d="M13 '+(lado==='pies'?'25':'21')+'h10" stroke="var(--acc)" stroke-width="2" stroke-linecap="round" opacity=".6"/>'+
  '</svg>';
}
function posEtapaCard(et,actual){
  return'<div class="card pos-stage">'+(actual?'<div class="row" style="margin-bottom:6px"><span class="pill">Etapa actual · '+et.edad+'</span><span class="mute">'+et.min+'–'+et.max+' min/día</span></div>':'<div class="row" style="margin-bottom:4px"><b>'+et.edad+'</b><span class="mute">'+et.min+'–'+et.max+' min/día</span></div>')+
    '<div class="pos-bl"><b>Posturas clave:</b> '+et.posturas+'</div>'+
    '<div class="pos-bl"><b>Estímulos:</b> '+et.estimulos+'</div>'+
    '<div class="pos-bl"><b>Qué esperar:</b> '+et.esperar+'</div></div>';
}
function posTimerCard(s,n,etapa,sinNac){
  const P=s.posS,ms=posMsHoy(n),mins=ms/60000,pct=Math.min(100,mins/etapa.max*100);
  const dig=posDigInfo(s,n);
  const hint=mins>=etapa.min
    ?'Dentro de la referencia orientativa de hoy ('+etapa.min+'–'+etapa.max+' min)'
    :'Referencia '+etapa.edad+': '+etapa.min+'–'+etapa.max+' min/día ('+etapa.tanda+')';
  return'<div class="card pos-hero">'+
    '<div class="row"><div><div class="mute">Boca abajo hoy</div><div class="pos-val" id="posmin">'+posMinTxt(ms)+'</div></div>'+
    '<div style="text-align:right"><span class="pill">'+etapa.min+'–'+etapa.max+' min/día</span>'+(P?'<div class="pos-clk" id="posclk">'+clock(n-P.inicio)+'</div>':'')+'</div></div>'+
    '<div class="bar"><i id="posbar" style="width:'+pct.toFixed(1)+'%;background:var(--hok)"></i></div>'+
    '<div class="mute" id="poshint" style="margin-top:7px">'+hint+'</div>'+
    (P?'<div class="mute" style="margin-top:3px">En curso desde las '+hm(P.inicio)+' · despierto y supervisado</div>':'<div class="mute" style="margin-top:3px">Siempre despierto y supervisado. Cada ratito cuenta, sin presión.</div>')+
    (sinNac?'<div class="mute" style="margin-top:4px">Indica la fecha de nacimiento en Ajustes para adaptar la referencia a su edad.</div>':'')+
    '<div id="posdig" class="pos-dig"'+(dig===null?' hidden':'')+'><i class="dot" style="background:var(--warn);margin-right:8px"></i><span id="posdigt">'+(dig!==null?'Última toma hace '+(dig===0?'menos de 1':dig)+' min. Conviene esperar unos 15–20 min para respetar la digestión.':'')+'</span></div>'+
    '<div class="pos-btns">'+
      '<button class="sec pos-main'+(P?' run':'')+'" data-a="postog">'+(P?'Parar':'Iniciar cronómetro')+'</button>'+
      '<button class="sec" data-a="posadd" data-v="2">+2 min</button>'+
      '<button class="sec" data-a="posadd" data-v="5">+5 min</button>'+
    '</div></div>';
}
function posCunaCard(){
  const p=cfg.postura||{},lado=p.cuna==='pies'?'pies':'cabecero',lbl=lado==='pies'?'Pies':'Cabecero',sig=lado==='pies'?'Cabecero':'Pies';
  const por=p.cunaPor?quien({por:p.cunaPor}):'';
  let meta='Siempre boca arriba · alterna la cabeza entre cabecero y pies';
  if(p.cunaAct){
    const hoy=dayStart(),ayer=hoy-864e5;
    const diaTxt=p.cunaAct>=hoy?'hoy a las '+hm(p.cunaAct):p.cunaAct>=ayer?'ayer a las '+hm(p.cunaAct):fdt(p.cunaAct);
    meta='Último cambio: '+diaTxt+(por?' · '+esc(por):'');
  }
  const br=lastBrazo();
  return'<div class="card pos-cuna">'+
    '<div class="pos-cunar">'+posCunaSvg(lado)+
      '<div style="flex:1;min-width:0"><div class="mute">Orientación en la cuna (boca arriba)</div><div class="val" style="margin:2px 0">Toca: '+lbl+'</div><div class="mute">'+meta+'</div></div>'+
      '<button class="sec pos-alt" data-a="poscuna">Cambiar a '+sig+'</button>'+
    '</div>'+
    (br&&BR[br]?'<div class="pos-br">Último biberón anotado: <b>brazo '+BR[br]+'</b> · puedes alternar en la siguiente toma.</div>':'')+
  '</div>';
}
function posHoyCard(s){
  const t0=dayStart(),hoy=s.L.filter(e=>e.tipo==='postura'&&(e.inicio>=t0||!e.fin));
  if(!hoy.length)return'<div class="card mute" style="text-align:center;padding:16px 14px">Sin ratitos boca abajo hoy. Incluso 1 o 2 minutos tras el cambio de pañal suman.</div>';
  return'<div class="card" style="padding:2px 14px">'+hoy.map(e=>evRow(e,false,true)).join('')+'</div>';
}
function posGuiaBloques(etapa,superada){
  const otras=superada?POS_ETAPAS:POS_ETAPAS.filter(x=>x.id!==etapa.id);
  let h=superada?'':'<h2>Guía para esta edad</h2>'+posEtapaCard(etapa,true);
  h+='<details class="card pos-det"><summary><span>'+(superada?'Guía por etapas (0–6 meses)':'Otras etapas (0–6 meses)')+'</span><span class="mute">Ver</span></summary><div style="margin-top:8px">'+
    otras.map(x=>'<div class="pos-sub"><b>'+x.edad+'</b> <span class="mute">· '+x.min+'–'+x.max+' min/día ('+x.tanda+')</span><div class="bl"><b>Posturas:</b> '+x.posturas+'</div><div class="bl"><b>Estímulos:</b> '+x.estimulos+'</div><div class="bl"><b>Qué esperar:</b> '+x.esperar+'</div></div>').join('')+'</div></details>';
  h+='<details class="card pos-det"><summary><span>Consejos prácticos del día a día</span><span class="mute">Ver</span></summary><div style="margin-top:6px">'+
    POS_CONSEJOS.map(([t,d])=>'<div class="pos-tip"><b>'+t+'</b><div class="mute" style="margin-top:2px">'+d+'</div></div>').join('')+'</div></details>';
  return h;
}
function posConsultaCard(){
  return'<div class="card pos-warn"><b>Cuándo consultar pronto</b>'+
    POS_SENALES.map(t=>'<div class="bl">• '+t+'</div>').join('')+
    '<div class="mute" style="margin-top:8px">Consultar a tiempo ayuda: la ventana más eficaz suele ser antes de los 4–5 meses, cuando el cráneo es más moldeable. Esta guía es orientativa y no sustituye la valoración pediátrica.</div>'+
    '<button class="sec" style="width:100%;margin-top:10px" data-a="pospreg">Añadir pregunta para el pediatra</button></div>';
}

function vPos(){
  const s=state(),n=Date.now(),info=posEtapaInfo();
  if(info.emb){
    return'<div class="card" style="margin-top:12px"><b>Postura y boca abajo (0–6 meses)</b><div class="mute" style="margin-top:4px">Esta sección orientativa acompaña los primeros 6 meses tras el nacimiento para favorecer un apoyo variado de la cabeza. Puedes revisar ya los consejos prácticos si quieres.</div></div>'+
      posGuiaBloques(info.etapa,true)+posConsultaCard();
  }
  if(info.superada){
    return'<div class="card" style="margin-top:12px"><div class="row"><b>Etapa principal superada</b><span class="pill">6+ meses</span></div>'+
      '<div class="mute" style="margin-top:6px">A partir de los 6 meses la mayoría de bebés voltean, juegan más tiempo incorporados y apoyan mucho menos la cabeza boca arriba. Ya no suele hacer falta llevar un registro estructurado de boca abajo ni alternar la cuna.</div></div>'+
      '<details class="card pos-det"'+(s.posS?' open':'')+'><summary><span>Registro de boca abajo y alternancia</span><span class="mute">'+(s.posS?'En curso':'Ver')+'</span></summary><div style="margin-top:10px">'+
        posTimerCard(s,n,info.etapa,false)+posCunaCard()+posHoyCard(s)+'</div></details>'+
      posGuiaBloques(info.etapa,true)+
      '<details class="card pos-det"><summary><span>Cuándo consultar con el pediatra</span><span class="mute">Ver</span></summary><div style="margin-top:8px">'+posConsultaCard()+'</div></details>';
  }
  return'<div style="height:10px"></div>'+
    posTimerCard(s,n,info.etapa,info.sinNac)+
    '<h2>Alternancia en familia</h2>'+posCunaCard()+
    '<h2>Hoy</h2>'+posHoyCard(s)+
    posGuiaBloques(info.etapa,false)+
    '<h2>Orientación médica</h2>'+posConsultaCard();
}

function tickPostura(s,n){
  const info=posEtapaInfo(),etapa=info.etapa;
  const ms=posMsHoy(n),mins=ms/60000;
  if($('posclk')&&s.posS)$('posclk').textContent=clock(n-s.posS.inicio);
  if($('posmin'))$('posmin').textContent=posMinTxt(ms);
  if($('posbar'))$('posbar').style.width=Math.min(100,mins/etapa.max*100).toFixed(1)+'%';
  if($('poshint'))$('poshint').textContent=mins>=etapa.min
    ?'Dentro de la referencia orientativa de hoy ('+etapa.min+'–'+etapa.max+' min)'
    :'Referencia '+etapa.edad+': '+etapa.min+'–'+etapa.max+' min/día ('+etapa.tanda+')';
  if($('posdig')){
    const dig=posDigInfo(s,n);
    $('posdig').hidden=dig===null;
    if(dig!==null&&$('posdigt'))$('posdigt').textContent='Última toma hace '+(dig===0?'menos de 1':dig)+' min. Conviene esperar unos 15–20 min para respetar la digestión.';
  }
}

if($('bant'))$('bant').addEventListener('click',()=>{if($('ban').dataset.m==='pos')ACT.irpostura()});

Object.assign(ACT,{
  postog(){posToggle()},
  posadd(v){posRapido(v)},
  poscuna(){posCunaToggle()},
  pospreg(){
    sheet('<h2 style="margin-top:0">Pregunta para el pediatra</h2><div class="mute" style="margin-bottom:8px">Se guardará en Salud → Citas (Preguntas para el pediatra).</div><textarea id="pq1" placeholder="Ej.: Valorar postura de la cabeza o preferencia por un lado">Valorar postura de la cabeza / posible aplanamiento o preferencia de lado</textarea>',()=>{
      const q=$('pq1').value.trim();if(!q)return false;
      cfg.preg=(cfg.preg||[]).concat({id:'q'+Date.now().toString(36),q,ok:false});
      saveCfg();render();
      toast('Pregunta añadida para el pediatra',()=>{tab='cre';sal='cit';render();window.scrollTo(0,0)},'Ver en Citas',7000);
    });
  }
});
