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
console.log('Patrones OK');
