/* Cálculos locales. Ventanas de 24 h para cantidades y hora local para hábitos. */
function patrones(registros, ahora, meses = null) {
  const min=60000, h=60*min, dia=24*h;
  const lista=registros.filter(e=>!e.borrado && Number.isFinite(e.inicio) &&
    e.inicio<=ahora && (e.inicio>=ahora-8*dia ||
    (e.tipo==='sueno' && (!e.fin || e.fin>ahora-8*dia)))).sort((a,b)=>a.inicio-b.inicio);
  const tomas=lista.filter(e=>e.tipo==='toma'), panales=lista.filter(e=>e.tipo==='panal');
  const deposicion=e=>['ambos','caca'].includes(e.datos?.k);
  const fecha=t=>new Date(t).toDateString();
  const horario=t=>new Date(t).getHours();
  const deDia=t=>horario(t)>=7 && horario(t)<21;

  // Unir solapamientos antes de calcular totales, vigilia y tramos nocturnos.
  const suenos=[];
  for(const e of lista){
    if(e.tipo!=='sueno')continue;
    const activo=e.fin==null || e.fin===0, fin=activo?ahora:e.fin;
    if(!Number.isFinite(fin)||fin>ahora||fin<e.inicio||(!activo&&fin===e.inicio))continue;
    const previo=suenos.at(-1);
    if(previo && e.inicio<=previo.fin){
      previo.fin=Math.max(previo.fin,fin);
      previo.activo ||= activo;
    }else suenos.push({inicio:e.inicio,fin,activo});
  }
  function descanso(hasta){
    let total=0,nocturno=0;
    for(const e of suenos){
      const a=Math.max(hasta-dia,e.inicio), b=Math.min(hasta,e.fin);
      if(b<=a)continue;
      total+=b-a;
      if(hasta!==ahora)continue;
      const noche=new Date(a);
      noche.setHours(21,0,0,0);
      if(horario(a)<7)noche.setDate(noche.getDate()-1);
      while(+noche<b){
        const manana=new Date(noche);
        manana.setDate(manana.getDate()+1);
        manana.setHours(7,0,0,0);
        nocturno=Math.max(nocturno,Math.min(+manana,b)-Math.max(+noche,a));
        noche.setDate(noche.getDate()+1);
      }
    }
    return {total,nocturno};
  }

  // Antes de dos meses se priorizan cuatro días si ya hay suficientes muestras.
  const diasDe=serie=>new Set(serie.map(x=>fecha(x.t))).size;
  const suficiente=serie=>serie.length>=6 && diasDe(serie)>=3;
  function estimar(serie,base){
    let datos=serie.filter(x=>x.t>=ahora-7*dia);
    if(!suficiente(datos))return null;
    if(meses!==null && meses<2){
      const recientes=datos.filter(x=>x.t>=ahora-4*dia);
      if(suficiente(recientes))datos=recientes;
    }
    if(base!=null){
      const similares=datos.filter(x=>deDia(x.origen)===deDia(base));
      if(suficiente(similares))datos=similares;
    }
    datos.sort((a,b)=>a.ms-b.ms);
    const q=p=>datos[Math.round((datos.length-1)*p)].ms;
    const mediana=q(.5), dispersion=(q(.75)-q(.25))/mediana;
    const estable=dispersion<=.75, dias=diasDe(datos);
    const confianza=!estable?'baja':datos.length>=12 && dias>=5 && dispersion<=.3?'alta':'media';
    const limites=[Math.max(min,Math.min(q(.25),mediana-10*min)),Math.max(q(.75),mediana+10*min)];
    const rango=estable && base!=null && base+limites[1]>ahora ? limites.map(x=>base+x) : null;
    return {mediana,muestras:datos.length,dias,estable,confianza,rango,limites};
  }
  function intervalos(eventos,vigilia){
    const serie=[];
    for(let i=1;i<eventos.length;i++){
      const previo=eventos[i-1], origen=vigilia?previo.fin:previo.inicio;
      const t=eventos[i].inicio, ms=t-origen;
      if(ms>=10*min && ms<=12*h)serie.push({t,origen,ms});
    }
    const ultimo=eventos.at(-1);
    return estimar(serie,vigilia?(ultimo?.activo?null:ultimo?.fin):ultimo?.inicio);
  }
  const siesta=estimar(suenos.filter(e=>!e.activo && deDia(e.inicio) &&
    e.fin-e.inicio>=5*min && e.fin-e.inicio<=4*h).map(e=>({t:e.inicio,ms:e.fin-e.inicio})));
  // Cada fecha cuenta una sola vez por franja, aunque haya varios cambios.
  const franjas=Array.from({length:8},()=>new Set());
  for(const e of panales){
    if(deposicion(e)&&e.inicio>ahora-7*dia)franjas[Math.floor(horario(e.inicio)/3)].add(fecha(e.inicio));
  }
  const horarios=franjas.map((f,i)=>({hora:i*3,dias:f.size})).filter(f=>f.dias>=3)
    .sort((a,b)=>b.dias-a.dias).slice(0,2);

  const periodos=Array.from({length:8},(_,i)=>{
    const hasta=ahora-i*dia, dentro=e=>e.inicio>hasta-dia && e.inicio<=hasta;
    const ts=tomas.filter(dentro), ps=panales.filter(dentro);
    return {...descanso(hasta),tomas:ts.length,panales:ps.length,
      ml:ts.reduce((s,e)=>s+(Number.isFinite(e.datos?.ml)&&e.datos.ml>0?e.datos.ml:0),0),
      mojados:ps.filter(e=>['pis','ambos'].includes(e.datos?.k)).length,
      deposiciones:ps.filter(deposicion).length};
  });
  const hoy=periodos[0], cambios=[];
  for(const campo of ['total','tomas','panales']){
    const valores=periodos.slice(1).map(d=>d[campo]).filter(x=>x>0);
    if(!hoy[campo]||valores.length<4)continue;
    const media=valores.reduce((a,b)=>a+b,0)/valores.length;
    const diferencia=hoy[campo]-media;
    const desviacion=Math.sqrt(valores.reduce((s,x)=>s+(x-media)**2,0)/valores.length);
    if(Math.abs(diferencia)>=Math.max(campo==='total'?30*min:1,desviacion*1.5))
      cambios.push({campo,diferencia,dias:valores.length});
  }
  return {toma:intervalos(tomas,false),vigilia:intervalos(suenos,true),siesta,horarios,hoy,cambios,
    descanso:periodos.slice(0,2).map(d=>d.total),
    actividad:['tomas','panales'].map(k=>periodos.slice(0,2).map(d=>d[k]))};
}

function resumenRitmo(p){
  const d=p.hoy;
  const fila=(titulo,valor)=>'<div class="it"><span>'+titulo+'</span><b>'+valor+'</b></div>';
  return fila('Tomas',d.tomas+(d.ml?' · '+d.ml+' ml anotados':''))+
    fila('Sueño',d.total?dur(d.total):'Sin registros')+
    (d.nocturno?fila('Tramo más largo de 21 a 7 h',dur(d.nocturno)):'')+
    fila('Pañales',d.panales)+fila('Mojados · Deposiciones',d.mojados+' · '+d.deposiciones);
}

function informeLocal(){
  if(Sync.limitado)return '';
  const ahora=Date.now(), p=patrones(Store.live(),ahora,cfg.nac?ageM():null);
  const hora=t=>t<=ahora?'ahora':hm(t)+(dayStart(t)>dayStart(ahora)?' mañana':'');
  function linea(titulo,dato,duracion=false){
    if(!dato)return '';
    const valor=!dato.estable?(duracion?'Duración variable':'Horarios variables'):duracion?dato.limites.map(dur).join(' – '):
      dato.rango?dato.rango.map(hora).join(' – '):'Sin estimación actual';
    return '<div class="it"><div><b>'+titulo+' · '+valor+'</b><div class="mute">Confianza '+
      dato.confianza+' · '+dato.muestras+' registros en '+dato.dias+' días · mediana '+dur(dato.mediana)+'</div></div></div>';
  }
  const cambios=p.cambios.map(({campo,diferencia,dias})=>{
    const cantidad=campo==='total'?dur(Math.round(Math.abs(diferencia)/60000)*60000):
      Number(Math.abs(diferencia).toFixed(1)).toLocaleString('es-ES');
    return '<p>'+({total:'Sueño',tomas:'Tomas',panales:'Pañales'})[campo]+' · '+cantidad+
      (diferencia>0?' más':' menos')+' que la media diaria de '+dias+' días con registros en los 7 días previos.</p>';
  }).join('');
  const franjas=p.horarios.map(f=>f.hora+'–'+(f.hora+3)+' h ('+f.dias+' días)').join(' · ');
  const anterior=p.actividad[0][1] || p.actividad[1][1] || p.descanso[1] ?
    '<p class="mute">24 h anteriores · '+p.actividad[0][1]+' tomas · '+p.actividad[1][1]+' pañales'+
    (p.descanso[1]?' · '+dur(p.descanso[1])+' de sueño':'')+'</p>':'';
  const abierto=$('ritmo')?.querySelector('details')?.open;
  return '<h2>Últimas 24 horas</h2><div class="card">'+resumenRitmo(p)+anterior+cambios+
    '<div class="mute">Solo cuenta lo registrado. Un pañal mixto cuenta en ambas categorías.</div></div>'+
    '<h2>Su ritmo · últimos 7 días</h2><div class="card"'+
    (p.vigilia?.estable?' data-vigilia="'+p.vigilia.limites.join(',')+'"':'')+'>'+
    linea('Próxima toma',p.toma)+linea('Próximo sueño',p.vigilia)+linea('Duración de siesta',p.siesta,true)+
    (franjas?'<p><b>Deposiciones frecuentes</b><br>'+franjas+'</p>':'')+
    (!p.toma||!p.vigilia||!p.siesta?'<p class="mute">Cada estimación necesita 6 intervalos o siestas en al menos 3 días.</p>':'')+
    '<p class="mute">Horas orientativas. Sigue las señales del bebé y las indicaciones de su pediatra.</p>'+
    '<details'+(abierto?' open':'')+'><summary>Cómo se calcula</summary><p>El cálculo se hace en este dispositivo. Se priorizan horarios similares de día o noche y, antes de los dos meses, los últimos cuatro días si hay suficientes datos. La confianza refleja la regularidad y la cantidad de registros.</p>'+
    '<p>Se consideran siestas los sueños terminados de 5 minutos a 4 horas que empiezan entre las 7 y las 21 h. Las franjas de deposiciones se muestran si se repiten en tres días distintos.</p>'+
    '<p>Los cambios destacados comparan las últimas 24 horas con los siete periodos anteriores. Se necesitan al menos cuatro con datos de ese tipo. Los registros incompletos pueden alterar la comparación.</p></details></div>';
}
