/* Libro derivado. Cada origen conserva sus identificadores y sus unidades.
   Se redondea una vez por movimiento y se suma en céntimos. */
const Eco = (() => {
  const tipos = {compra:'Compra', parcial:'Regalo parcial', regalo:'Regalo', herencia:'Heredado',
    muestra:'Muestra gratuita', prestamo:'Préstamo', promesa:'Regalo pendiente', pendiente:'Pendiente',
    dinero:'Dinero recibido', devolucion:'Devolución', venta:'Venta', reembolso:'Reembolso'};
  const gratuitos = ['regalo','herencia','muestra'];
  const abonos = ['dinero','venta','reembolso','devolucion'];
  const cent = v => Number.isFinite(+v) && v>0 ? Math.round((+v+Number.EPSILON)*100) : 0;
  const suma = (L,k) => L.reduce((s,x)=>s+x[k],0);
  function fila(x,origen) {
    const prepItem=origen==='pe', pan=origen==='epan';
    let tipo=x.modo||'compra';
    if(prepItem){
      if(x.s==='pend')tipo=x.prometido?'promesa':'pendiente';
      if(x.s==='reg')tipo=['herencia','muestra','prestamo'].includes(tipo)?tipo:'regalo';
      if(x.s==='comp')tipo=x.aporte?'parcial':'compra';
    }
    if(pan)tipo=x.tipo==='regalo'?'regalo':x.aporte?'parcial':'compra';
    const antiguo=prepItem && x.s==='reg' && !x.modo && x.vr>0;
    const bruto=cent(pan?x.precio:prepItem?(antiguo?x.vr:itemTot(x)):x.p);
    const previsto=['pendiente','promesa'].includes(tipo);
    const credito=abonos.includes(tipo)?bruto:0;
    const valor=previsto||tipo==='prestamo'||abonos.includes(tipo)?0:bruto;
    const donado=gratuitos.includes(tipo)?valor:tipo==='parcial'?Math.min(valor,cent(x.aporte)):0;
    const pagado=valor-donado;
    const ahorro=x.seg && valor && !antiguo ? Math.max(0,cent(x.vr)-valor):0;
    const fecha=pan?fIso(x.t):x.f||(x.t?fIso(x.t):'');
    return {x,origen,tipo,fecha,mes:fecha.slice(0,7),bruto,valor,donado,pagado,credito,ahorro,
      neto:pagado-credito,prev:tipo==='pendiente'?bruto:0,previsto,estimado:!!(antiguo||x.estimado),
      regalo:gratuitos.includes(tipo)||['parcial','dinero','promesa'].includes(tipo),
      nombre:pan?'Pañales talla '+x.talla+(x.marca?' · '+x.marca:''):x.n,
      cat:pan?'Pañales':x.c||'Otros'};
  }
  function libro(){
    return [...prep().filter(x=>x.s!=='no').map(x=>fila(x,'pe')),
      ...(cfg.gastos||[]).map(x=>fila(x,'ged')),
      ...(cfg.panMov||[]).filter(x=>x.tipo!=='ajuste'&&!x.soloStock).map(x=>fila(x,'epan'))]
      .sort((a,b)=>b.fecha.localeCompare(a.fecha));
  }
  function total(L){
    return Object.fromEntries(['valor','donado','pagado','credito','neto','ahorro','prev'].map(k=>[k,suma(L,k)]));
  }
  function grupos(L,clave){
    const map=new Map();
    for(const r of L){
      const k=clave(r)||'Sin indicar';
      if(!map.has(k))map.set(k,[]);
      map.get(k).push(r);
    }
    return [...map].map(([k,filas])=>({k,filas,...total(filas)}));
  }
  function presupuesto(L){
    const t=total(L);
    return {gast:t.neto/100,prev:t.prev/100,sinP:L.filter(r=>r.origen==='pe'&&r.tipo==='compra'&&!r.bruto).length,
      porCat:grupos(L,r=>r.cat).map(g=>({c:g.k,gast:g.neto/100,prev:g.prev/100}))};
  }
  function etapa(r){
    if(!r.fecha)return 'Sin fecha';
    if(!cfg.nac)return 'Sin fecha de nacimiento';
    if(r.fecha<cfg.nac)return 'Embarazo';
    const a=new Date(cfg.nac+'T12:00'),b=new Date(r.fecha+'T12:00');
    const m=12*(b.getFullYear()-a.getFullYear())+b.getMonth()-a.getMonth()-(b.getDate()<a.getDate()?1:0);
    return m<12?'Mes '+(m+1):'Año '+(1+Math.floor(m/12));
  }
  return {tipos,gratuitos,abonos,cent,suma,fila,libro,total,grupos,presupuesto,etapa};
})();

const ecoUI={vista:'resumen',sub:'stats',mfil:'all',grupo:'cat',desde:'',hasta:'',privado:false,busca:'',tipo:''};
const ecoBtn=(accion,texto,v='',cls='')=>'<button class="sec'+(cls?' '+cls:'')+'" data-a="'+accion+'" data-v="'+esc(v)+'">'+esc(texto)+'</button>';
const ecoImporte=n=>eur(n/100);
const ecoLinea=(titulo,n)=>'<div class="it"><span>'+esc(titulo)+'</span><b>'+ecoImporte(n)+'</b></div>';
const ecoInput=(id,titulo,v='',tipo='text')=>'<label for="'+id+'">'+esc(titulo)+'</label><input id="'+id+'" type="'+tipo+'" value="'+esc(v)+'">';
const ecoCheck=(id,titulo,activo)=>'<label class="ecoin"><input type="checkbox" id="'+id+'" '+(activo?'checked':'')+'>'+esc(titulo)+'</label>';
const ecoOpts=(items,sel)=>Object.entries(items).map(([v,t])=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(t)+'</option>').join('');
const ECO_SVG={
  ojo:'<svg viewBox="0 0 24 24"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  ojoOff:'<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 10.6a2.8 2.8 0 0 0 3.8 3.8M9.4 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.9M6.2 6.6A17 17 0 0 0 2.5 12s3.5 6.5 9.5 6.5a9.4 9.4 0 0 0 4.3-1"/></svg>',
  filtro:'<svg viewBox="0 0 24 24"><path d="M4 5h16l-6.2 7.2V19l-3.6-1.8v-5z"/></svg>',
  exportar:'<svg viewBox="0 0 24 24"><path d="M12 4v11M8 8l4-4 4 4M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"/></svg>',
  compra:'<svg viewBox="0 0 24 24"><path d="M6 8h12l1 12H5L6 8zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  regalo:'<svg viewBox="0 0 24 24"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2 0-4-1-4-2.5S9.5 3 11 4.2 12 8 12 8zm0 0c2 0 4-1 4-2.5S14.5 3 13 4.2 12 8 12 8z"/></svg>',
  abono:'<svg viewBox="0 0 24 24"><path d="M12 5v14M7 14l5 5 5-5"/></svg>',
  pend:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></svg>'
};
const FOTO_IC='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3.2"/><path d="M7.5 5l1.2-2h6.6l1.2 2"/></svg>';
const fotoId=()=>'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
function fotoCampo(x){
  const cur=x&&x.foto&&FOT[x.foto];
  return '<div class="fbox">'+
    '<label for="efoto">Foto (opcional)</label>'+
    '<div id="efotoPrev">'+(cur?'<img class="fprev" src="'+esc(cur)+'" alt="Foto guardada">':x&&x.foto?'<div class="mute" style="margin:4px 0">Foto guardada…</div>':'')+'</div>'+
    '<input type="file" id="efoto" accept="image/*">'+
    '<div id="efotoMsg" class="mute"></div>'+
    (x&&x.foto?'<div id="efotoQuitWrap">'+ecoCheck('efotoQuitar','Quitar foto actual',false)+'</div>':'')+
    '</div>';
}
function fotoThumb(k,nom){
  if(!k)return'';
  const src=FOT[k];
  return '<button type="button" class="fthumb'+(src?'':' fthumb-ld')+'" data-a="verfoto" data-v="'+esc(k)+'" aria-label="Ver foto'+(nom?' de '+esc(nom):'')+'">'+(src?'<img src="'+esc(src)+'" alt="">':FOTO_IC)+'</button>';
}
function ecoBorrarSiLibre(k,skip){
  if(!k)return;
  if([cfg.prep,cfg.panMov,cfg.gastos].some(lista=>lista?.some(r=>r!==skip&&(r.ticket===k||r.foto===k))))return;
  if(k in FOT){delete FOT[k];saveFot()}
}

function ecoCampos(x,origen){
  const r=Eco.fila(x,origen), rapido=origen==='ged',pan=origen==='epan';
  const modos=rapido?Object.fromEntries(Object.entries(Eco.tipos).filter(([k])=>k!=='pendiente')):
    {regalo:'Regalo',herencia:'Heredado',muestra:'Muestra gratuita',prestamo:'Préstamo'};
  const grupo=(id,visible,h)=>'<div id="'+id+'"'+(visible?'':' hidden')+'>'+h+'</div>';
  const openOpc=!!(x.donante||x.gracias||r.estimado||x.soloStock||r.regalo);
  return '<div class="ecoficha">'+
    (!pan?grupo('emodoBox',rapido||x.s==='reg','<label>Forma de adquisición</label><select id="emodo">'+ecoOpts(modos,r.tipo)+'</select>'):'')+
    (origen==='pe'?grupo('epromBox',x.s==='pend',ecoCheck('eprom','Me lo van a regalar',x.prometido)):'')+
    grupo('epagoBox',['compra','parcial'].includes(r.tipo),
      ecoInput('epagador','Quién paga en casa',x.pagador)+
      ecoInput('eaporte','Parte regalada del total (€)',x.aporte||'')+
      '<div class="mute">Si cuesta 500 € y te regalan 300 €, indica 500 € arriba y 300 € aquí.</div>')+
    '<div class="mute" id="ereparto" aria-live="polite"></div>'+
    '<details class="fdet"'+(openOpc?' open':'')+'><summary>Opciones de origen y valor</summary>'+
      grupo('edonBox',r.regalo||['compra','prestamo','pendiente'].includes(r.tipo),
        ecoInput('edon','De quién viene (opcional)',x.donante)+ecoCheck('egracias','Ya di las gracias',x.gracias))+
      ecoCheck('eest','El valor es aproximado',r.estimado)+
      (pan?ecoCheck('estock','Solo stock · ya registrado en Economía',x.soloStock):'')+
    '</details>'+
    '<details class="fdet"><summary>Ticket, plazos y seguimiento</summary>'+
      ecoInput('egar','Fin de garantía',x.garantia,'date')+ecoInput('edev','Devolver antes de',x.devolver,'date')+
      (rapido?ecoCheck('emensual','Prever esta compra cada mes',x.mensual)+
        '<div class="mute">Actívalo solo en el último pago de cada serie. No se crean cargos automáticos.</div>':'')+
      '<label>Foto del ticket · visible para la familia</label><input type="file" id="eticket" accept="image/*">'+
      '<div id="eticketMsg" class="mute">Evita incluir datos bancarios o personales.</div>'+
      (x.ticket?ecoCheck('equitar','Quitar el ticket',false):'')+'</details></div>';
}

document.addEventListener('change',e=>{
  if(e.target.id==='emodo')ecoActualizar();
  if(e.target.id==='eticket'){
    const input=e.target,file=input.files[0];
    if(!file)return;
    input.pendiente=true;
    $('eticketMsg').textContent='Preparando imagen…';
    leerFoto(file,f=>{
      if(!input.isConnected||file!==input.files[0])return;
      input.pendiente=false;
      input.foto=f&&f.length<950000?f:null;
      $('eticketMsg').textContent=input.foto?'Ticket listo':'Imagen no válida o demasiado grande';
    });
  }else if(e.target.id==='efoto'){
    const input=e.target,file=input.files[0];
    if(!file)return;
    input.pendiente=true;
    if($('efotoMsg'))$('efotoMsg').textContent='Preparando imagen…';
    leerFoto(file,f=>{
      if(!input.isConnected||file!==input.files[0])return;
      input.pendiente=false;
      input.foto=f&&f.length<950000?f:null;
      if($('efotoMsg'))$('efotoMsg').textContent=input.foto?'Foto lista':'Imagen no válida o demasiado grande';
      if(input.foto&&$('efotoPrev'))$('efotoPrev').innerHTML='<img class="fprev" src="'+esc(input.foto)+'" alt="Vista previa">';
      if(input.foto&&$('efotoQuitWrap')){$('efotoQuitWrap').hidden=true;if($('efotoQuitar'))$('efotoQuitar').checked=false}
    });
  }
});
function ecoActualizar(){
  if(!$('epagoBox'))return;
  const s=$('es')?chipVal('es'):null;
  const tipo=s?(s==='reg'?$('emodo').value:s==='comp'?'compra':'pendiente'):
    $('mt')?(chipVal('mt')==='regalo'?'regalo':'compra'):$('emodo').value;
  if(s){
    $('emodoBox').hidden=s!=='reg';
    $('epromBox').hidden=s!=='pend';
  }
  $('epagoBox').hidden=!['compra','parcial'].includes(tipo);
  $('edonBox').hidden=['venta','reembolso','devolucion'].includes(tipo);
  ecoReparto();
}
function ecoReparto(){
  if(!$('ereparto'))return;
  const total=Eco.cent($('ep')?numD('ep')*(chipVal('pm')==='ud'?numD('eq')||1:1):
    numD($('mpr')?'mpr':'gp2'));
  const parte=Eco.cent(numD('eaporte'));
  $('ereparto').textContent=!$('epagoBox').hidden&&parte?
    (parte<total?'En casa '+ecoImporte(total-parte)+' · Regalado '+ecoImporte(parte):
     'Revisa la parte regalada. Para un regalo completo elige Regalo.'):'';
}
document.addEventListener('input',e=>{
  if(['eaporte','ep','gp2','eq','mpr'].includes(e.target.id))ecoReparto();
});
// El plazo de deshacer es de cinco segundos. No borrar una foto o ticket restaurado.
function ecoQuitarTicket(x){
  [x&&x.ticket,x&&x.foto].filter(Boolean).forEach(k=>{
    setTimeout(()=>{
      if([cfg.prep,cfg.panMov,cfg.gastos].some(lista=>lista?.some(r=>r.ticket===k||r.foto===k)))return;
      if(k in FOT){delete FOT[k];saveFot()}
    },6000);
  });
}
document.addEventListener('click',e=>{
  if(e.target.closest('#es button,#mt button,#pm button'))ecoActualizar();
});
function ecoLeer(x,origen,total){
  const s=origen==='pe'?chipVal('es'):null;
  let modo=s?(s==='reg'?$('emodo').value:s==='comp'?'compra':'pendiente'):
    origen==='epan'?(chipVal('mt')==='regalo'?'regalo':'compra'):$('emodo').value;
  const aporte=['compra','parcial'].includes(modo)?numD('eaporte'):0;
  const fallo=msg=>{
    let aviso=$('ecoError');
    if(!aviso){
      aviso=document.createElement('p');
      aviso.id='ecoError';aviso.setAttribute('role','alert');aviso.className='ecoaviso';
      $('shs').parentNode.before(aviso);
    }
    aviso.textContent=msg;aviso.scrollIntoView({block:'nearest'});
    return false;
  };
  const precio=origen==='pe'?'ep':origen==='ged'?'gp2':'mpr';
  for(const id of [precio,...($('epagoBox').hidden?[]:['eaporte'])]){
    const raw=$(id).value.trim();
    if(raw&&!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:[.,]\d{1,2})?$/.test(raw))
      return fallo('Usa un importe positivo con un máximo de dos decimales.');
  }
  if(modo==='parcial'||aporte){
    if(!Eco.cent(aporte)||Eco.cent(aporte)>=Eco.cent(total))return fallo('La parte regalada debe ser mayor que cero y menor que el total.');
    modo='parcial';
  }
  if(origen==='ged'&&!Eco.cent(total)&&!Eco.gratuitos.includes(modo)&&!['promesa','prestamo'].includes(modo))
    return fallo('Indica el importe total.');
  const input=$('eticket'),fIn=$('efoto');
  if(input.files.length&&(input.pendiente||!input.foto))return fallo('Espera a que termine la foto o elige otra imagen.');
  if(fIn&&fIn.files.length&&(fIn.pendiente||!fIn.foto))return fallo('Espera a que termine la foto o elige otra imagen.');
  const anterior=x.ticket,antFoto=x.foto;
  let ticket=anterior,foto=antFoto,nuevoT=null,nuevoF=null;
  if(input.files.length){
    ticket=fotoId();nuevoT=ticket;
    FOT[ticket]=input.foto;
    if(!saveFot()){delete FOT[ticket];return fallo('No se pudo guardar el ticket.')}
  }else if($('equitar')?.checked)ticket=undefined;
  if(fIn&&fIn.files.length){
    foto=fotoId();nuevoF=foto;
    FOT[foto]=fIn.foto;
    if(!saveFot()){
      delete FOT[foto];
      if(nuevoT){delete FOT[nuevoT];saveFot()}
      return fallo('No se pudo guardar la foto.');
    }
  }else if($('efotoQuitar')?.checked)foto=undefined;
  if(anterior&&anterior!==ticket)ecoBorrarSiLibre(anterior,x);
  if(antFoto&&antFoto!==foto)ecoBorrarSiLibre(antFoto,x);
  Object.assign(x,{modo,aporte:aporte||undefined,pagador:$('epagoBox').hidden?'':$('epagador').value.trim(),
    donante:$('edonBox').hidden?'':$('edon').value.trim(),gracias:$('egracias').checked,
    estimado:$('eest').checked,prometido:s==='pend'&&$('eprom').checked,
    mensual:modo==='compra'&&!!$('emensual')?.checked,soloStock:!!$('estock')?.checked,
    garantia:$('egar').value,devolver:$('edev').value,ticket,foto});
  if(!x.foto)delete x.foto;
  if(!x.ticket)delete x.ticket;
  return true;
}

function ecoFiltrar(L){
  const {desde,hasta,busca,tipo}=ecoUI;
  return L.filter(r=>(!desde||r.fecha>=desde)&&(!hasta||r.fecha&&r.fecha<=hasta)&&
    (!tipo||r.tipo===tipo)&&(!busca||[r.nombre,r.cat,r.x.pagador,r.x.donante,r.x.tienda]
      .join(' ').toLowerCase().includes(busca.toLowerCase())));
}

function ecoResumen(L,compacto){
  const t=Eco.total(L), pct=t.valor?Math.round(t.donado/t.valor*100):0, pc=t.valor?100-pct:0;
  const estimados=L.filter(r=>r.estimado&&r.valor).length;
  const faltan=L.filter(r=>!r.bruto&&!r.previsto&&r.tipo!=='prestamo').length;
  const promesas=Eco.suma(L.filter(r=>r.tipo==='promesa'),'bruto');
  const avisos=[estimados&&pl(estimados,'valor estimado','valores estimados'),faltan&&pl(faltan,'movimiento sin valorar','movimientos sin valorar')].filter(Boolean).join(' · ');
  const desglose=ecoLinea('Valor adquirido',t.valor)+
    (t.credito?ecoLinea('Dinero recibido y recuperado',t.credito):'')+
    ecoLinea('Ahorro de segunda mano',t.ahorro)+
    ecoLinea('Equivalente nuevo estimado',t.valor+t.ahorro)+
    ecoLinea('Pendiente de comprar',t.prev)+
    ecoLinea('Regalos prometidos',promesas)+
    ecoLinea('Valor previsto con pendientes',t.valor+t.prev+promesas)+
    ecoLinea('Neto previsto en casa',t.neto+t.prev)+
    '<div class="mute" style="margin-top:8px">El neto descuenta dinero recibido, devoluciones, reembolsos y ventas. Los préstamos quedan fuera. '+L.filter(r=>r.previsto&&!r.bruto).length+' pendientes sin precio.</div>';
  return '<div class="card ecohero">'+
    '<div class="ecohero-lbl">Desembolso neto familiar</div>'+
    '<strong>'+ecoImporte(t.neto)+'</strong>'+
    '<div class="ecoBar"><i style="width:'+pc+'%"></i><i style="width:'+pct+'%"></i></div>'+
    (t.valor?'<div class="eco-pct"><span>'+pc+' %</span><span>'+pct+' %</span></div>':'')+
    '<div class="eco-cols"><div><span class="eco-cl">En casa</span><b>'+ecoImporte(t.pagado)+'</b></div><div><span class="eco-cl">Regalado · '+pct+' %</span><b>'+ecoImporte(t.donado)+'</b></div></div>'+
    (avisos?'<div class="mute eco-avisos">'+avisos+'</div>':'')+
    (compacto?'':'<details class="eco-det"><summary><span>Ver desglose completo</span><span aria-hidden="true">›</span></summary><div class="eco-detb">'+desglose+'</div></details>')+
    '</div>';
}

function ecoPrevision(L,plegable){
  const hoy=dkey(0),mes=hoy.slice(0,7),inicio=new Date(mes+'-01T12:00');
  const clave=i=>mesKey(new Date(inicio.getFullYear(),inicio.getMonth()+i,1));
  const mensual=i=>Eco.total(L.filter(r=>r.mes===clave(i)&&r.fecha<=hoy)).neto;
  const actual=mensual(0),anterior=mensual(-1),tope=presuOn()?Eco.cent(cfg.presu.$mes):0;
  const anteriorParcial=Eco.total(L.filter(r=>r.mes===clave(-1)&&r.fecha.slice(8)<=hoy.slice(8))).neto;
  const varTxt=(anteriorParcial>0&&actual>=0)?(()=>{
    const variacion=Math.round(100*(actual-anteriorParcial)/anteriorParcial);
    return (variacion?Math.abs(variacion)+' % '+(variacion>0?'más':'menos'):'Mismo gasto')+' que hasta esta fecha del mes anterior.';
  })():'';
  const plazos=L.flatMap(r=>[['Garantía',r.x.garantia],['Devolución',r.x.devolver]]
    .filter(([,f])=>f>=hoy&&f<=dkey(30)).map(([k,f])=>esc(k+' · '+r.nombre+' · '+fCorta(f))));
  const recurrentes=L.filter(r=>r.x.mensual&&r.tipo==='compra'&&r.fecha<=hoy);
  const fijo=Eco.suma(recurrentes,'pagado');
  const base=L.filter(r=>r.origen==='ged'&&r.tipo==='compra'&&!r.x.mensual&&
    r.mes>=clave(-3)&&r.mes<mes&&!recurrentes.some(a=>a.nombre===r.nombre&&a.cat===r.cat));
  const meses=new Set(base.map(r=>r.mes)).size;
  const variable=meses>=2?Math.round(Eco.suma(base,'pagado')/meses):0;
  const c=consumo(),precio=panPrecioMed(),stock=(cfg.stock||{})[cfg.talla]||0;
  const valido=c?.ok&&c.dia>0&&precio>0&&cfg.talla;
  const dias=new Date(inicio.getFullYear(),inicio.getMonth()+2,0).getDate();
  const resto=new Date(inicio.getFullYear(),inicio.getMonth()+1,0).getDate()-new Date().getDate();
  const disponibles=valido?Math.max(0,stock-c.dia*resto):0;
  const pan=valido?Eco.cent(Math.max(0,Math.ceil(c.dia*dias-disponibles))*precio):0;
  const pred=fijo+variable+pan;
  const prevBody=ecoLinea('Compras mensuales',fijo)+
    (recurrentes.length?'<div class="mute" style="margin:-4px 0 8px">'+recurrentes.map(r=>esc(r.nombre)).join(' · ')+'</div>':'')+
    (meses>=2?ecoLinea('Gastos rápidos habituales',variable):'<div class="mute" style="margin:6px 0">Para la media hacen falta gastos rápidos en dos de los tres meses cerrados.</div>')+
    (valido?ecoLinea('Consumo estimado de pañales',Eco.cent(c.dia*dias*precio))+ecoLinea('Reposición estimada',pan)+'<div class="mute" style="margin:4px 0">La talla actual duraría hasta el '+fCorta(dkey(Math.floor(stock/c.dia)))+'.</div>'
      :'<div class="mute" style="margin:6px 0">Para prever pañales hacen falta talla, compras con precio y dos días de seguimiento.</div>')+
    ((valido||fijo||variable)?ecoLinea('Previsión mensual parcial',pred)+
      (tope&&pred>tope?'<div class="ecoaviso" style="margin:6px 0">La previsión supera el límite en '+ecoImporte(pred-tope)+'.</div>':'')+
      (cfg.nac?(()=>{
        const fin=new Date(cfg.nac+'T12:00');fin.setFullYear(fin.getFullYear()+1);
        const diasRestantes=Math.max(0,(fin-new Date((hoy<cfg.nac?cfg.nac:hoy)+'T12:00'))/864e5);
        const registrado=Eco.total(L.filter(r=>r.fecha>=cfg.nac&&r.fecha<fIso(fin)&&r.fecha<=hoy)).neto;
        return diasRestantes?ecoLinea('Primer año · neto estimado',registrado+Math.round(pred*diasRestantes/30.44)):'';
      })():''):'')+
    '<div class="mute" style="margin-top:8px">Excluye preparativos pendientes y futuras ayudas.</div>';
  const pctMes=tope?Math.max(0,Math.min(100,Math.round(actual/tope*100))):0;
  let h='<div class="card eco-mes">'+
    '<div class="row"><span class="eco-mlbl">Este mes</span>'+(tope?'<span class="mute">Límite '+ecoImporte(tope)+'</span>':'<button class="lnk" data-a="presu">Fijar límite ›</button>')+'</div>'+
    '<div class="row" style="align-items:baseline;margin-top:4px"><strong class="eco-mval">'+ecoImporte(actual)+'</strong>'+
      (tope?'<span class="mute">'+(actual>tope?'Exceso '+ecoImporte(actual-tope):'Disponible '+ecoImporte(tope-actual))+'</span>':
      (L.some(r=>r.mes===clave(-1))?'<span class="mute">Anterior '+ecoImporte(anterior)+'</span>':''))+'</div>'+
    (tope?'<div class="bar2" style="margin-top:10px"><i class="bg'+(actual>=tope*.8?' ov':'')+'" style="width:'+pctMes+'%"></i></div>':'')+
    (tope&&actual>=tope*.8?'<div class="ecoaviso" style="margin-top:8px;font-size:13px">Has usado el '+Math.round(actual/tope*100)+' % del presupuesto mensual.</div>':'')+
    (varTxt?'<div class="mute" style="margin-top:8px">'+varTxt+'</div>':'')+
    (plazos.length?'<div class="mute" style="margin-top:8px"><b style="color:var(--ink)">Próximos vencimientos (30 días)</b><br>'+plazos.join('<br>')+'</div>':'')+
    (plegable?'<details class="eco-det"><summary><span>Previsión próximo mes · '+esc(mesLbl(clave(1)))+'</span><span aria-hidden="true">›</span></summary><div class="eco-detb">'+prevBody+'</div></details>':'')+
    '</div>';
  if(!plegable)h+='<h2>Próximo mes · '+esc(mesLbl(clave(1)))+'</h2><div class="card">'+prevBody+'</div>';
  return h;
}

function ecoGrafico(L,grupo){
  const claves={cat:r=>r.cat,mes:r=>r.mes||'Sin fecha',etapa:Eco.etapa,
    pagador:r=>r.x.pagador||'Sin asignar',donante:r=>r.x.donante||'Sin indicar'};
  const don=grupo==='donante',personal=grupo==='pagador';
  const datos=personal?L.filter(r=>r.pagado):don?L.filter(r=>!r.previsto):L.filter(r=>!r.previsto||r.bruto);
  const G=Eco.grupos(datos,claves[grupo]);
  const importe=g=>personal?g.pagado:don?g.donado+g.credito:g.valor;
  if(grupo!=='mes')G.sort((a,b)=>importe(b)-importe(a));
  const max=Math.max(1,...G.map(importe));
  return '<div class="card">'+(G.map(g=>{
    const titulo=grupo==='mes'&&/^\d{4}-\d{2}$/.test(g.k)?mesLbl(g.k):g.k;
    const propio=personal?g.pagado:don?0:g.pagado;
    return '<div class="ecostat"><div class="row"><b>'+esc(titulo)+'</b><b>'+ecoImporte(importe(g))+'</b></div>'+
      '<div class="ecoBar"><i style="width:'+propio/max*100+'%"></i><i style="width:'+(importe(g)-propio)/max*100+'%"></i></div>'+
      '<div class="mute">'+(personal?'Pagado antes de abonos':don?pl(g.filas.length,'regalo','regalos'):
        'En casa '+ecoImporte(g.pagado)+' · Regalos '+ecoImporte(g.donado)+' · Neto '+ecoImporte(g.neto)+(g.prev?' · Pendiente '+ecoImporte(g.prev):''))+'</div></div>';
  }).join('')||'Sin movimientos para esta selección.')+'</div>';
}

function ecoMovRow(r){
  const x=r.x,link=esc(x.id);
  const esAbono=Eco.abonos.includes(r.tipo),esGrat=Eco.gratuitos.includes(r.tipo),esPend=r.previsto||r.tipo==='prestamo';
  const cls=esAbono?'abo':esGrat?'reg':esPend?'pen':'com';
  const ic=esAbono?ECO_SVG.abono:esGrat?ECO_SVG.regalo:esPend?ECO_SVG.pend:ECO_SVG.compra;
  const fTxt=r.fecha?fCorta(r.fecha):'Sin fecha';
  const tags=[Eco.tipos[r.tipo],r.cat,fTxt,x.pagador,x.donante,
    r.estimado&&'Estimado',x.gracias&&r.regalo&&'Agradecido',x.mensual&&'Mensual',x.seg&&'2.ª mano',x.tienda,x.nota];
  const uds=(x.paq||1)*x.upp;
  if(uds&&r.bruto)tags.push(eurU(r.bruto/100/uds)+'/ud.');
  const imp=r.bruto?(esAbono?'+'+ecoImporte(r.bruto):esGrat?ecoImporte(r.bruto):r.tipo==='parcial'?'−'+ecoImporte(r.pagado):esPend?ecoImporte(r.bruto):'−'+ecoImporte(r.bruto)):'Sin precio';
  const foto=x.ticket&&FOT[x.ticket],thumb=fotoThumb(x.foto,r.nombre);
  return '<div class="ecomov"><div class="eco-row">'+
    (thumb||'')+
    '<button type="button" class="eco-main" data-a="'+r.origen+'" data-v="'+link+'">'+
    (thumb?'':'<span class="eco-mi '+cls+'" aria-hidden="true">'+ic+'</span>')+
    '<span class="eco-mt"><span class="eco-mn">'+esc(r.nombre)+'</span><span class="mute">'+esc(tags.filter(Boolean).join(' · '))+'</span></span>'+
    '<b class="eco-ma '+cls+'">'+imp+'</b></button></div>'+
    (r.tipo==='parcial'?'<div class="mute eco-sub">Total '+ecoImporte(r.bruto)+' · En casa '+ecoImporte(r.pagado)+' · Regalo '+ecoImporte(r.donado)+'</div>':'')+
    (foto?'<details class="eco-sub"><summary class="mute">Ver ticket</summary><img style="max-width:100%;border-radius:10px;margin-top:6px" alt="Ticket" src="'+esc(foto)+'"></details>':'')+
    (x.mensual?'<div class="eco-sub">'+ecoBtn('erepetir','Registrar este mes',x.id)+'</div>':'')+'</div>';
}

function ecoMovimientos(L,agrupar){
  if(!L.length)return '<div class="card mute" style="text-align:center;padding:24px 14px">No hay movimientos con estos filtros.</div>';
  if(!agrupar)return '<div class="card">'+L.map(ecoMovRow).join('')+'</div>';
  const byM=new Map();
  for(const r of L){
    const k=r.mes||'sin';
    if(!byM.has(k))byM.set(k,[]);
    byM.get(k).push(r);
  }
  return [...byM].map(([k,rows])=>'<div class="day">'+(k==='sin'?'Sin fecha':esc(mesLbl(k)))+'</div><div class="card" style="padding:2px 14px">'+rows.map(ecoMovRow).join('')+'</div>').join('');
}

function vEco(conTitulo){
  const todos=Eco.libro(),u=ecoUI,v=u.vista;
  const filtro=[u.desde&&'Desde '+u.desde,u.hasta&&'Hasta '+u.hasta,u.busca,Eco.tipos[u.tipo]].filter(Boolean).join(' · ');
  const iconos='<div class="eco-icos">'+
    '<button class="eco-ico'+(u.privado?' on':'')+'" data-a="eocultar" aria-label="'+(u.privado?'Mostrar importes':'Ocultar importes')+'" title="'+(u.privado?'Mostrar importes':'Ocultar importes')+'">'+(u.privado?ECO_SVG.ojoOff:ECO_SVG.ojo)+'</button>'+
    (u.privado?'':'<button class="eco-ico'+(filtro?' on':'')+'" data-a="efiltro" aria-label="Filtrar movimientos" title="Filtrar">'+ECO_SVG.filtro+'</button>'+
    '<button class="eco-ico" data-a="einf" aria-label="Informes y exportar" title="Informes">'+ECO_SVG.exportar+'</button>')+
    '</div>';
  const head=conTitulo?'<div class="eco-head"><h1>Economía</h1>'+iconos+'</div>':'<div class="eco-bar-top">'+iconos+'</div>';
  if(u.privado)return '<div class="eco">'+head+'<div class="card" style="text-align:center;padding:24px 14px"><div class="mute" style="margin-bottom:12px">Importes ocultos en esta pantalla.</div>'+ecoBtn('eocultar','Mostrar economía')+'</div></div>';
  const L=ecoFiltrar(todos);
  let h='<div class="eco">'+head+
    (filtro?'<div class="eco-fchip"><span>'+esc(filtro)+'</span><button class="lnk" data-a="elimFiltro">Quitar</button></div>':'')+
    '<div class="seg eco-seg">'+[['resumen','Resumen'],['mov','Movimientos'],['analisis','Análisis']].map(([k,l])=>'<button data-a="evista" data-v="'+k+'" class="'+(v===k?'on':'')+'"><span>'+l+'</span></button>').join('')+'</div>';

  if(v==='resumen'){
    h+=ecoResumen(L)+(filtro?'':ecoPrevision(todos,true))+
      '<button class="sec eco-cta" data-a="gadd">+ Añadir movimiento</button>';
  }else if(v==='mov'){
    const mOpts=[['all','Todos'],['compra','Compras'],['reg','Regalos'],['pend','Pendientes']];
    const base=L.filter(r=>{
      if(u.tipo)return true;
      if(u.mfil==='compra')return r.tipo==='compra'||r.tipo==='parcial';
      if(u.mfil==='reg')return r.regalo;
      if(u.mfil==='pend')return r.previsto;
      return r.tipo!=='pendiente'||r.bruto;
    });
    h+=T2('emfil',mOpts,u.mfil)+ecoMovimientos(base,true)+
      '<button class="sec eco-cta" data-a="gadd">+ Añadir movimiento</button>';
  }else{
    h+=T2('esub',[['stats','Gráficos'],['reg','Regalos'],['pre','Presupuesto']],u.sub);
    if(u.sub==='stats'){
      h+=T2('egrupo',[['cat','Categoría'],['mes','Mes'],['etapa','Etapa'],['pagador','Pagador']],u.grupo,1)+ecoGrafico(L,u.grupo);
    }else if(u.sub==='reg'){
      const regalos=L.filter(r=>r.regalo),rep=Eco.grupos(regalos,r=>r.nombre.trim().toLowerCase()).filter(g=>g.filas.length>1);
      h+='<h2>Recibido en productos y dinero</h2>'+ecoGrafico(regalos,'donante')+
        '<div class="mute" style="margin:6px 2px 10px">'+regalos.filter(r=>r.previsto).length+' pendientes · '+regalos.filter(r=>!r.bruto).length+' sin valorar</div>'+
        (rep.length?'<div class="card ecoaviso">Posibles repetidos · '+rep.map(g=>esc(g.k)).join(', ')+'</div>':'')+
        ecoMovimientos(regalos,false);
    }else{
      h+='<div class="card"><div class="mute" style="margin-bottom:4px">Presupuesto familiar global · sin filtros</div>'+vPresu(Eco.presupuesto(todos))+'</div>'+ecoPrevision(todos,false);
    }
  }
  return h+'</div>';
}

function ecoInforme(){
  const L=ecoFiltrar(Eco.libro()),t=Eco.total(L);
  const texto=['Origo · Economía',[ecoUI.desde,ecoUI.hasta,ecoUI.busca,Eco.tipos[ecoUI.tipo]].filter(Boolean).join(' · '),
    'Valor adquirido '+ecoImporte(t.valor),'Pagado en casa '+ecoImporte(t.pagado),
    'Regalos en especie '+ecoImporte(t.donado),'Abonos '+ecoImporte(t.credito),
    'Desembolso neto '+ecoImporte(t.neto),'Ahorro de segunda mano '+ecoImporte(t.ahorro),
    'Pendiente de comprar '+ecoImporte(t.prev)];
  for(const grupo of [Eco.grupos(L,r=>r.cat),Eco.grupos(L,r=>r.mes||'Sin fecha')]){
    texto.push('');
    for(const g of grupo)texto.push(g.k+' · Valor '+ecoImporte(g.valor)+' · Neto '+ecoImporte(g.neto));
  }
  return {texto:texto.join('\n'),L};
}
Object.assign(ACT,{
  evista(v){
    if(v==='reg'||v==='pre'||v==='stats'){ecoUI.vista='analisis';ecoUI.sub=v;render();return}
    if(v==='inf'){ACT.einf();return}
    ecoUI.vista=v;render();
  },
  esub(v){ecoUI.sub=v;render()},
  emfil(v){ecoUI.mfil=v;render()},
  egrupo(v){ecoUI.grupo=v;render()},
  eocultar(){ecoUI.privado=!ecoUI.privado;render()},
  elimFiltro(){Object.assign(ecoUI,{desde:'',hasta:'',tipo:'',busca:''});render()},
  einf(){
    const L=ecoFiltrar(Eco.libro()),filtro=[ecoUI.desde&&'Desde '+ecoUI.desde,ecoUI.hasta&&'Hasta '+ecoUI.hasta,ecoUI.busca,Eco.tipos[ecoUI.tipo]].filter(Boolean).join(' · ');
    panel('<h2 style="margin-top:0">Informes y exportación</h2>'+
      '<div class="mute" style="margin-bottom:12px">'+(filtro?'Filtro activo: '+esc(filtro)+'. ':'Incluye todos los movimientos. ')+'El CSV contiene nombres y notas. Guarda los archivos en privado.</div>'+
      '<div class="pg" style="grid-template-columns:1fr;margin-bottom:12px">'+
        '<button data-a="epdf" style="height:56px;flex-direction:row;gap:8px;font-size:16px">Imprimir / PDF</button>'+
        '<button data-a="ecocp" style="height:56px;flex-direction:row;gap:8px;font-size:16px">Copiar resumen</button>'+
        '<button data-a="ecocsv" style="height:56px;flex-direction:row;gap:8px;font-size:16px">Exportar CSV</button>'+
      '</div>'+
      ecoResumen(L,true),'Cerrar');
  },
  efiltro(){
    const u=ecoUI;
    sheet('<h2>Filtrar movimientos</h2>'+ecoInput('ebusca','Producto, categoría o persona',u.busca)+
      '<label>Tipo</label><select id="etipo">'+ecoOpts({'':'Todos',...Eco.tipos},u.tipo)+'</select>'+
      ecoInput('edesde','Desde',u.desde,'date')+ecoInput('ehasta','Hasta',u.hasta,'date')+
      '<p class="mute">Al filtrar por fechas se omiten los movimientos sin fecha.</p>',()=>{
      const desde=$('edesde').value,hasta=$('ehasta').value;
      if(desde&&hasta&&desde>hasta){toast('Revisa el orden de las fechas',null);return false}
      Object.assign(u,{desde,hasta,tipo:$('etipo').value,busca:$('ebusca').value.trim()});render();
    });
  },
  verfoto(k){
    const src=k&&FOT[k];
    if(!src){toast('Foto no disponible todavía',null);return}
    panel('<div class="flight"><img src="'+esc(src)+'" alt="Foto del producto"></div>','Cerrar');
  },
  epan(id){
    const x=cfg.panMov.find(m=>m.id===id);if(!x)return;
    sheet('<h2>Pañales · talla '+esc(x.talla)+'</h2>'+chips('mt',[['compra','Compra'],['regalo','Regalo']],x.tipo)+
      ecoInput('mpr','Valor total (€)',x.precio)+fotoCampo(x)+ecoCampos(x,'epan'),()=>{
      const precio=numD('mpr');
      if(!ecoLeer(x,'epan',precio))return false;
      x.tipo=chipVal('mt');x.precio=precio;saveCfg();render();
    });
  },
  erepetir(id){
    const x=cfg.gastos.find(g=>g.id===id);if(!x)return;
    if(x.f>=dkey(0).slice(0,7)){toast('Este pago ya está registrado este mes',null);return}
    const r={...x,id:'g'+Date.now().toString(36),f:dkey(0),ticket:undefined,garantia:'',devolver:''};
    sheet('<h2>Confirmar pago mensual</h2>'+gastoForm(r),()=>{
      if(!gastoRead(r))return false;
      x.mensual=false;cfg.gastos.push(r);saveCfg();render();
    });
  },
  ecocp(){
    const {texto}=ecoInforme();
    if(!navigator.clipboard)return panel('<pre style="white-space:pre-wrap">'+esc(texto)+'</pre>');
    navigator.clipboard.writeText(texto).then(()=>toast('Resumen copiado',null),()=>toast('No se pudo copiar',null));
  },
  epdf(){
    const {texto,L}=ecoInforme();
    $('repb').innerHTML='<h1>Economía</h1><p style="white-space:pre-line">'+esc(texto)+'</p>'+
      '<table class="rt"><thead><tr><th>Concepto</th><th>Importe</th><th>Neto</th></tr></thead><tbody>'+
      L.map(r=>'<tr><td>'+esc([r.fecha,r.nombre,Eco.tipos[r.tipo],r.estimado?'Estimado':''].filter(Boolean).join(' · '))+'</td><td>'+
        (r.bruto?ecoImporte(r.bruto):'—')+'</td><td>'+ecoImporte(r.neto)+'</td></tr>').join('')+'</tbody></table>';
    $('rep').classList.add('ecoRep');$('rep').style.display='block';$('rep').scrollTop=0;
    $('reps').hidden=!navigator.share;
  },
  ecocsv(){
    const quote=v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
    const euros=n=>(n/100).toFixed(2).replace('.',',');
    const rows=[['Fecha','Origen','Categoría','Concepto','Tipo','Cantidad','Importe','Valor adquirido','Pagado','Regalado','Abonos','Neto','Pendiente propio','Ahorro','Estimado','Pagador','Donante','Tienda','Segunda mano','Notas'].join(';')];
    for(const r of ecoFiltrar(Eco.libro())){
      const x=r.x;
      rows.push([r.fecha,{pe:'Preparativos',epan:'Pañales',ged:'Movimiento'}[r.origen],r.cat,r.nombre,Eco.tipos[r.tipo],
        x.uds||x.q||1,r.bruto?euros(r.bruto):'',...[r.valor,r.pagado,r.donado,r.credito,r.neto,r.prev,r.ahorro].map(euros),
        r.estimado?'Sí':'No',x.pagador,x.donante,x.tienda,x.seg?'Sí':'No',x.nota]
        .map((v,i)=>i>=6&&i<=13?v:quote(v)).join(';'));
    }
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.join('\r\n')],{type:'text/csv;charset=utf-8'}));
    a.download='origo-economia-'+dkey(0)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
});
