/* Solo datos locales. Cada intervalo pertenece al día en que termina. */
function patrones(registros, ahora) {
  const dia = 86400000, minuto = 60000;
  const lista = registros.filter(e => !e.borrado && Number.isFinite(e.inicio) &&
    e.inicio <= ahora && e.inicio >= ahora - 7 * dia).sort((a,b) => a.inicio-b.inicio);
  const tomas = lista.filter(e => e.tipo === 'toma');
  const suenos = lista.filter(e => e.tipo === 'sueno');
  function estimar(eventos, vigilia) {
    const intervalos = [], dias = new Set();
    for (let i=1; i<eventos.length; i++) {
      const previo = eventos[i-1], fin = eventos[i].inicio;
      const inicio = vigilia ? previo.fin : previo.inicio;
      if (!Number.isFinite(inicio) || inicio < previo.inicio || fin-inicio < 10*minuto ||
          fin-inicio > 12*60*minuto) continue;
      intervalos.push(fin-inicio);
      dias.add(new Date(fin).toDateString());
    }
    if (intervalos.length < 6 || dias.size < 3) return null;
    intervalos.sort((a,b) => a-b);
    const q = p => intervalos[Math.round((intervalos.length-1)*p)];
    const ultimo = eventos.at(-1), base = vigilia ? ultimo.fin : ultimo.inicio;
    const mediana = q(.5), margen = Math.max(10*minuto,(q(.75)-q(.25))/2);
    const desde = base + Math.max(0,mediana-margen), hasta = base + mediana+margen;
    const estable = margen*2 <= mediana;
    const visible = estable && Number.isFinite(base) && base >= ultimo.inicio &&
      base <= ahora && hasta > ahora && !(vigilia && eventos.some(e=>!e.fin));
    return {mediana, muestras:intervalos.length, estable, rango:visible ? [desde,hasta] : null};
  }
  // Unir solapamientos y recortar cada tramo al periodo comparado.
  function descanso(hasta) {
    let cursor = hasta-dia, total = 0;
    for (const e of suenos) {
      const fin = Math.min(e.fin ?? ahora, hasta);
      const inicio = Math.max(cursor,e.inicio);
      if (fin > inicio) {
        total += fin-inicio;
        cursor = fin;
      }
    }
    return total;
  }
  const contar = (tipo, dias) => lista.filter(e=>e.tipo===tipo && e.inicio>ahora-dias*dia).length;
  return {toma:estimar(tomas,false), vigilia:estimar(suenos,true),
    descanso:[descanso(ahora),descanso(ahora-dia)],
    actividad:['toma','panal'].map(tipo=>[contar(tipo,1),contar(tipo,2)-contar(tipo,1)])};
}

function informeLocal() {
  const ahora = Date.now(), p = patrones(Store.live(),ahora);
  const hora = t => t<=ahora?'ahora':hm(t)+(dayStart(t)>dayStart(ahora)?' mañana':'');
  function linea(titulo, dato) {
    if (!dato) return '';
    const rango = dato.rango ? ' · '+dato.rango.map(hora).join(' – ') :
      dato.estable ? '' : ' · Horarios variables';
    return '<div class="it"><div><b>'+titulo+rango+'</b><div class="mute">Mediana de '+
      dato.muestras+' intervalos · '+dur(dato.mediana)+'</div></div></div>';
  }
  const detalle = linea('Próxima toma',p.toma)+linea('Vigilia hasta el sueño',p.vigilia);
  const [reciente, anterior] = p.descanso;
  const diferencia = Math.round((reciente-anterior)/60000);
  const cambio = reciente && anterior && Math.abs(diferencia)>0 ?
    ' · '+dur(Math.abs(diferencia)*60000)+(diferencia>0?' más':' menos')+' que en las 24 h anteriores' : '';
  return '<h2>Últimas 24 horas</h2><div class="card"><b>Sueño registrado</b><p>'+
    (reciente ? dur(reciente) : 'Sin registros')+cambio+'</p>'+
    p.actividad.map(([hoy,ayer],i)=>'<div class="it"><span>'+(i?'Pañales':'Tomas')+
      '</span><span><b>'+hoy+'</b> <span class="mute">· '+ayer+' en las 24 h anteriores</span></span></div>').join('')+
    '<h2>Patrones de los últimos 7 días</h2>'+detalle+'<div class="mute" style="margin-top:10px">'+
    (!p.toma || !p.vigilia ? 'Cada patrón necesita 6 intervalos en 3 días distintos. ' : '')+
    'Solo cuenta lo registrado. Las horas son estimaciones, no pautas. Sigue las señales del bebé.</div></div>';
}
