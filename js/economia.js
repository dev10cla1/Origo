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

const ecoUI={vista:'resumen',grupo:'cat',desde:'',hasta:'',privado:false,busca:'',tipo:''};
const ecoBtn=(accion,texto,v='')=>'<button class="sec" data-a="'+accion+'" data-v="'+esc(v)+'">'+esc(texto)+'</button>';
const ecoImporte=n=>eur(n/100);
const ecoLinea=(titulo,n)=>'<div class="it"><span>'+esc(titulo)+'</span><b>'+ecoImporte(n)+'</b></div>';
const ecoInput=(id,titulo,v='',tipo='text')=>'<label for="'+id+'">'+esc(titulo)+'</label><input id="'+id+'" type="'+tipo+'" value="'+esc(v)+'">';
const ecoCheck=(id,titulo,activo)=>'<label class="ecoin"><input type="checkbox" id="'+id+'" '+(activo?'checked':'')+'>'+esc(titulo)+'</label>';
const ecoOpts=(items,sel)=>Object.entries(items).map(([v,t])=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(t)+'</option>').join('');

function ecoCampos(x,origen){
  const r=Eco.fila(x,origen), rapido=origen==='ged',pan=origen==='epan';
  const modos=rapido?Object.fromEntries(Object.entries(Eco.tipos).filter(([k])=>k!=='pendiente')):
    {regalo:'Regalo',herencia:'Heredado',muestra:'Muestra gratuita',prestamo:'Préstamo'};
  const grupo=(id,visible,h)=>'<div id="'+id+'"'+(visible?'':' hidden')+'>'+h+'</div>';
  return '<div class="ecoficha">'+
    (!pan?grupo('emodoBox',rapido||x.s==='reg','<label>Forma de adquisición</label><select id="emodo">'+ecoOpts(modos,r.tipo)+'</select>'):'')+
    (origen==='pe'?grupo('epromBox',x.s==='pend',ecoCheck('eprom','Me lo van a regalar',x.prometido)):'')+
    grupo('epagoBox',['compra','parcial'].includes(r.tipo),
      ecoInput('epagador','Quién paga en casa',x.pagador)+
      ecoInput('eaporte','Parte regalada del total (€)',x.aporte||'')+
      '<div class="mute">Si cuesta 500 € y te regalan 300 €, indica 500 € arriba y 300 € aquí.</div>')+
    '<div class="mute" id="ereparto" aria-live="polite"></div>'+
    grupo('edonBox',r.regalo||['compra','prestamo','pendiente'].includes(r.tipo),
      ecoInput('edon','De quién viene (opcional)',x.donante)+ecoCheck('egracias','Ya di las gracias',x.gracias))+
    ecoCheck('eest','El valor es aproximado',r.estimado)+
    (pan?ecoCheck('estock','Solo stock · ya registrado en Economía',x.soloStock):'')+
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
  if(e.target.id!=='eticket')return;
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
// El plazo de deshacer es de cinco segundos. No borrar un ticket restaurado.
function ecoQuitarTicket(x){
  const k=x.ticket;
  if(!k)return;
  setTimeout(()=>{
    if([cfg.prep,cfg.panMov,cfg.gastos].some(lista=>lista?.some(r=>r.ticket===k)))return;
    if(k in FOT){delete FOT[k];saveFot()}
  },6000);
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
  const input=$('eticket');
  if(input.files.length&&(input.pendiente||!input.foto))return fallo('Espera a que termine la foto o elige otra imagen.');
  const anterior=x.ticket;
  let ticket=anterior;
  if(input.files.length){
    ticket='f'+Date.now().toString(36);
    FOT[ticket]=input.foto;
    if(!saveFot()){delete FOT[ticket];return fallo('No se pudo guardar el ticket.')}
  }else if($('equitar')?.checked)ticket=undefined;
  if(anterior&&anterior!==ticket){delete FOT[anterior];saveFot()}
  Object.assign(x,{modo,aporte:aporte||undefined,pagador:$('epagoBox').hidden?'':$('epagador').value.trim(),
    donante:$('edonBox').hidden?'':$('edon').value.trim(),gracias:$('egracias').checked,
    estimado:$('eest').checked,prometido:s==='pend'&&$('eprom').checked,
    mensual:modo==='compra'&&!!$('emensual')?.checked,soloStock:!!$('estock')?.checked,
    garantia:$('egar').value,devolver:$('edev').value,ticket});
  return true;
}

function ecoFiltrar(L){
  const {desde,hasta,busca,tipo}=ecoUI;
  return L.filter(r=>(!desde||r.fecha>=desde)&&(!hasta||r.fecha&&r.fecha<=hasta)&&
    (!tipo||r.tipo===tipo)&&(!busca||[r.nombre,r.cat,r.x.pagador,r.x.donante,r.x.tienda]
      .join(' ').toLowerCase().includes(busca.toLowerCase())));
}

function ecoResumen(L){
  const t=Eco.total(L), pct=t.valor?Math.round(t.donado/t.valor*100):0;
  const estimados=L.filter(r=>r.estimado&&r.valor).length;
  const faltan=L.filter(r=>!r.bruto&&!r.previsto&&r.tipo!=='prestamo').length;
  const promesas=Eco.suma(L.filter(r=>r.tipo==='promesa'),'bruto');
  return '<div class="card ecohero"><div class="mute">Valor adquirido · incluye regalos</div>'+
    '<strong>'+ecoImporte(t.valor)+'</strong><div class="ecoBar"><i style="width:'+(t.valor?100-pct:0)+'%"></i><i style="width:'+pct+'%"></i></div>'+
    '<div class="grid"><div>Pagado en casa<b>'+ecoImporte(t.pagado)+'</b></div><div>Regalado · '+pct+' %<b>'+ecoImporte(t.donado)+'</b></div></div>'+
    (t.credito?ecoLinea('Dinero recibido y recuperado',t.credito):'')+
    ecoLinea('Desembolso neto familiar',t.neto)+
    '<div class="mute">El neto descuenta dinero recibido, devoluciones, reembolsos y ventas. Los préstamos quedan fuera. Registra cada aportación una sola vez, como regalo parcial o como dinero recibido.</div>'+
    (estimados?'<p>'+pl(estimados,'valor estimado','valores estimados')+'</p>':'')+
    (faltan?'<p>'+pl(faltan,'movimiento sin valorar','movimientos sin valorar')+'</p>':'')+'</div>'+
    '<div class="card">'+ecoLinea('Ahorro de segunda mano',t.ahorro)+ecoLinea('Equivalente nuevo estimado',t.valor+t.ahorro)+
    ecoLinea('Pendiente de comprar',t.prev)+ecoLinea('Regalos prometidos',promesas)+
    ecoLinea('Valor previsto con pendientes',t.valor+t.prev+promesas)+ecoLinea('Neto previsto en casa',t.neto+t.prev)+
    '<div class="mute">'+L.filter(r=>r.previsto&&!r.bruto).length+' pendientes sin precio. Los importes desconocidos no se suman.</div></div>';
}

function ecoPrevision(L){
  const hoy=dkey(0),mes=hoy.slice(0,7),inicio=new Date(mes+'-01T12:00');
  const clave=i=>mesKey(new Date(inicio.getFullYear(),inicio.getMonth()+i,1));
  const mensual=i=>Eco.total(L.filter(r=>r.mes===clave(i)&&r.fecha<=hoy)).neto;
  const actual=mensual(0),anterior=mensual(-1),tope=presuOn()?Eco.cent(cfg.presu.$mes):0;
  let h='<h2>Este mes</h2><div class="card">'+ecoLinea('Neto hasta hoy',actual)+
    (L.some(r=>r.mes===clave(-1))?ecoLinea('Mes anterior completo',anterior):'<p class="mute">Sin registros el mes anterior.</p>');
  const anteriorParcial=Eco.total(L.filter(r=>r.mes===clave(-1)&&r.fecha.slice(8)<=hoy.slice(8))).neto;
  if(anteriorParcial>0&&actual>=0){
    const variacion=Math.round(100*(actual-anteriorParcial)/anteriorParcial);
    h+='<p class="mute">'+(variacion?Math.abs(variacion)+' % '+(variacion>0?'más':'menos'):'Mismo gasto')+
      ' que hasta esta fecha del mes anterior, según lo registrado.</p>';
  }
  if(tope){
    h+=ecoLinea('Límite mensual',tope)+ecoLinea(actual>tope?'Exceso':'Disponible',Math.abs(tope-actual));
    if(actual>=tope*.8)h+='<p class="ecoaviso">Has utilizado el '+Math.round(actual/tope*100)+' % de tu presupuesto mensual.</p>';
  }
  const plazos=L.flatMap(r=>[['Garantía',r.x.garantia],['Devolución',r.x.devolver]]
    .filter(([,f])=>f>=hoy&&f<=dkey(30)).map(([k,f])=>esc(k+' · '+r.nombre+' · '+fCorta(f))));
  if(plazos.length)h+='<h3>Vencen en los próximos 30 días</h3>'+plazos.join('<br>');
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
  h+='</div><h2>Próximo mes · '+esc(mesLbl(clave(1)))+'</h2><div class="card">'+
    ecoLinea('Compras mensuales',fijo)+(recurrentes.length?'<p class="mute">'+recurrentes.map(r=>esc(r.nombre)).join(' · ')+'</p>':'')+
    (meses>=2?ecoLinea('Gastos rápidos habituales',variable):'<p class="mute">Para calcular la media hacen falta gastos rápidos en dos de los tres meses cerrados.</p>');
  if(valido)h+=ecoLinea('Valor del consumo de pañales',Eco.cent(c.dia*dias*precio))+
    ecoLinea('Reposición estimada',pan)+'<p class="mute">La talla actual duraría hasta el '+fCorta(dkey(Math.floor(stock/c.dia)))+'. Incluye las existencias regaladas.</p>';
  else h+='<p class="mute">Para prever pañales hacen falta talla, compras con precio y al menos dos días de seguimiento.</p>';
  if(valido||fijo||variable){
    h+=ecoLinea('Previsión mensual parcial',pred);
    if(tope&&pred>tope)h+='<p class="ecoaviso">La previsión supera el límite en '+ecoImporte(pred-tope)+'.</p>';
    if(cfg.nac){
      const fin=new Date(cfg.nac+'T12:00');fin.setFullYear(fin.getFullYear()+1);
      const diasRestantes=Math.max(0,(fin-new Date((hoy<cfg.nac?cfg.nac:hoy)+'T12:00'))/864e5);
      const registrado=Eco.total(L.filter(r=>r.fecha>=cfg.nac&&r.fecha<fIso(fin)&&r.fecha<=hoy)).neto;
      if(diasRestantes)h+=ecoLinea('Primer año · neto estimado',registrado+Math.round(pred*diasRestantes/30.44));
    }
  }
  return h+'<p class="mute">La previsión suma pagos mensuales, media de gastos rápidos de los meses con datos y reposición de pañales. Para el primer año se añade al neto desde el nacimiento una proyección al mismo ritmo. Excluye preparativos pendientes y futuras ayudas.</p></div>';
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

function ecoMovimientos(L){
  return '<div class="card">'+(L.map(r=>{
    const x=r.x,link=esc(x.id),tags=[Eco.tipos[r.tipo],r.cat,r.fecha||'Sin fecha',x.pagador,x.donante,
      r.estimado&&'Estimado',x.gracias&&r.regalo&&'Agradecido',x.mensual&&'Mensual',x.seg&&'2.ª mano',x.tienda,x.nota];
    const uds=(x.paq||1)*x.upp;
    if(uds&&r.bruto)tags.push(eurU(r.bruto/100/uds)+'/ud.');
    const foto=x.ticket&&FOT[x.ticket];
    return '<div class="ecomov"><button data-a="'+r.origen+'" data-v="'+link+'"><span>'+esc(r.nombre)+'</span><b>'+
      (r.bruto?ecoImporte(r.bruto):'Sin precio')+' ›</b></button><div class="mute">'+esc(tags.filter(Boolean).join(' · '))+'</div>'+
      (r.tipo==='parcial'?'<div>En casa '+ecoImporte(r.pagado)+' · Regalo '+ecoImporte(r.donado)+'</div>':'')+
      (foto?'<details><summary>Ver ticket</summary><img style="max-width:100%" alt="Ticket" src="'+esc(foto)+'"></details>':'')+
      (x.mensual?ecoBtn('erepetir','Registrar este mes',x.id):'')+'</div>';
  }).join('')||'No hay movimientos con estos filtros.')+'</div>';
}

function vEco(){
  const todos=Eco.libro(),u=ecoUI,v=u.vista;
  if(u.privado)return '<div class="card">Importes ocultos en esta pantalla.</div>'+ecoBtn('eocultar','Mostrar economía');
  const filtro=[u.desde&&'Desde '+u.desde,u.hasta&&'Hasta '+u.hasta,u.busca,Eco.tipos[u.tipo]].filter(Boolean).join(' · ');
  const L=ecoFiltrar(todos);
  let h='<div class="eco"><div class="row"><button class="lnk" data-a="efiltro">Filtrar ›</button><button class="lnk" data-a="eocultar">Ocultar importes</button></div>'+
    (filtro?'<p>'+esc(filtro)+' <button class="lnk" data-a="elimFiltro">Quitar filtros</button></p>':'')+
    '<div class="grid">'+ecoBtn('gadd','+ Movimiento')+ecoBtn('gadd','+ Regalo','regalo')+'</div>'+
    T2('evista',[['resumen','Resumen'],['mov','Movimientos'],['reg','Regalos'],['pre','Presupuestos'],['stats','Estadísticas'],['inf','Informes']],v,1);
  if(v==='resumen')h+=ecoResumen(L)+(filtro?'':ecoPrevision(todos));
  if(v==='mov')h+=ecoMovimientos(L.filter(r=>u.tipo||r.tipo!=='pendiente'||r.bruto));
  if(v==='reg'){
    const regalos=L.filter(r=>r.regalo),rep=Eco.grupos(regalos,r=>r.nombre.trim().toLowerCase()).filter(g=>g.filas.length>1);
    h+='<h2>Recibido en productos y dinero</h2>'+ecoGrafico(regalos,'donante')+
      '<p class="mute">'+regalos.filter(r=>r.previsto).length+' pendientes · '+regalos.filter(r=>!r.bruto).length+' sin valorar</p>'+
      (rep.length?'<p>Posibles repetidos · '+rep.map(g=>esc(g.k)).join(', ')+'</p>':'')+ecoMovimientos(regalos);
  }
  if(v==='pre')h+='<p>Presupuesto familiar global · sin filtros</p><div class="card">'+vPresu(Eco.presupuesto(todos))+'</div>'+ecoPrevision(todos);
  if(v==='stats')h+=T2('egrupo',[['cat','Categoría'],['mes','Mes'],['etapa','Etapa'],['pagador','Pagador']],u.grupo,1)+ecoGrafico(L,u.grupo);
  if(v==='inf')h+='<div class="card"><h2>Informe económico</h2><p>Incluye los movimientos seleccionados. El CSV contiene nombres y notas. Guarda los archivos en privado.</p>'+
    ecoBtn('epdf','Imprimir / PDF')+' '+ecoBtn('ecocp','Copiar resumen')+' '+ecoBtn('ecocsv','Exportar CSV')+'</div>'+ecoResumen(L);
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
  evista(v){ecoUI.vista=v;render()},
  egrupo(v){ecoUI.grupo=v;render()},
  eocultar(){ecoUI.privado=!ecoUI.privado;render()},
  elimFiltro(){Object.assign(ecoUI,{desde:'',hasta:'',tipo:'',busca:''});render()},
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
  epan(id){
    const x=cfg.panMov.find(m=>m.id===id);if(!x)return;
    sheet('<h2>Pañales · talla '+esc(x.talla)+'</h2>'+chips('mt',[['compra','Compra'],['regalo','Regalo']],x.tipo)+
      ecoInput('mpr','Valor total (€)',x.precio)+ecoCampos(x,'epan'),()=>{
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
