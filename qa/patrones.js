const assert=require('node:assert/strict');
const patrones=new Function(require('fs').readFileSync('js/patrones.js','utf8')+';return patrones')();
const h=3600000, ahora=new Date(2026,5,8,15).getTime();
const datos=Array.from({length:20},(_,i)=>({tipo:'toma',inicio:ahora-h-i*3*h}));
assert.equal(patrones(datos.slice(0,5),ahora).toma,null);
const p=patrones([...datos,{tipo:'toma',inicio:ahora,borrado:true},{tipo:'toma',inicio:ahora+h}],ahora);
assert.deepEqual(p.actividad,[[8,8],[0,0]]);
assert.equal(p.toma.mediana,3*h);
assert.ok(p.toma.rango[0]<ahora+2*h && p.toma.rango[1]>ahora+2*h);
assert.equal(patrones(datos,ahora+4*h).toma.rango,null);
const sue=datos.map(e=>({...e,tipo:'sueno',fin:e.inicio+h}));
assert.equal(patrones(sue,ahora).vigilia.mediana,2*h);
sue[0].fin=null;
assert.equal(patrones(sue,ahora).vigilia.rango,null);
assert.deepEqual(patrones([
  {tipo:'sueno',inicio:ahora-26*h,fin:ahora-23*h},
  {tipo:'sueno',inicio:ahora-24*h,fin:ahora-22*h},
  {tipo:'sueno',inicio:ahora-h,fin:null}
],ahora).descanso,[3*h,2*h]);
const dia=24*h;
const noche={tipo:'sueno',inicio:ahora-19*h,fin:ahora-7*h};
const diario=patrones([noche,{...noche,inicio:ahora-16*h},
  {tipo:'toma',inicio:ahora,datos:{ml:110}},
  {tipo:'toma',inicio:ahora-dia,datos:{ml:70}},
  {tipo:'panal',inicio:ahora,datos:{k:'ambos'}},
  {tipo:'panal',inicio:ahora-h,datos:{k:'pis'}}],ahora);
assert.deepEqual(diario.hoy,{total:12*h,nocturno:10*h,tomas:1,panales:2,ml:110,mojados:2,deposiciones:1});
assert.deepEqual(diario.cambios,[]);
const semana=Array.from({length:7},(_,i)=>ahora-i*dia);
const siestas=semana.map(t=>({tipo:'sueno',inicio:t-3*h,fin:t-2*h}));
assert.equal(patrones(siestas,ahora).siesta.mediana,h);
assert.equal(patrones(siestas.slice(1).map(e=>({...e,fin:null})),ahora).siesta,null);
const mixtos=semana.map(t=>({tipo:'panal',inicio:t-h,datos:{k:'ambos'}}));
assert.deepEqual(patrones(mixtos,ahora).horarios,[{hora:12,dias:7}]);
assert.deepEqual(patrones(Array(6).fill(mixtos[0]),ahora).horarios,[]);
const regulares=Array.from({length:64},(_,i)=>({tipo:'toma',inicio:ahora-h-i*3*h}));
const adulto=patrones(regulares,ahora,5),reciente=patrones(regulares,ahora,1);
assert.ok(reciente.toma.muestras<adulto.toma.muestras);
assert.equal(adulto.toma.confianza,'alta');
assert.deepEqual(adulto.cambios,[]);
assert.deepEqual(patrones(regulares.slice(2),ahora).cambios,[{campo:'tomas',dias:7,diferencia:-2}]);
const variables=semana.flatMap(t=>[0,.5,5,5.5].map(x=>({tipo:'toma',inicio:t-x*h})));
assert.equal(patrones(variables,ahora).toma.confianza,'baja');
assert.equal(patrones(variables,ahora).toma.rango,null);
console.log('Patrones OK');
