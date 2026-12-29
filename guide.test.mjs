import {plan,runs,geometry} from './guide.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const features=JSON.parse(readFileSync(new URL('./trois-vallees.json',import.meta.url)));
for(const run of runs)assert.ok(geometry(features,run).length,run.name);
assert.ok(geometry(features,runs[1]).flat().every(([lat])=>lat>45.38));
const test=(fields={},row={},lift={},date='2027-01-08T09:00Z')=>plan([
 [{name:'Combe du Vallon',id:865,opened:true,groomed:true,...row}],
 [{name:'Mont Vallon',opened:true,...lift}],
 Array(5).fill({hourly:{time:['2027-01-08T10:00'],temperature_2m:[-3],wind_gusts_10m:[12],visibility:[8000],weather_code:[1],snowfall:[0],...fields}})
],new Date(date)).picks.length;
assert.equal(test(),1);
for(const fields of [{visibility:[100]},{wind_gusts_10m:[80]},{snowfall:[2]},{weather_code:[95]},{visibility:[null]}])assert.equal(test(fields),0);
assert.equal(test({},{opened:false,openedScheduled:true}),0);
assert.equal(test({},{groomed:false}),0);
assert.equal(test({},{},{opened:false}),0);
const night='2027-01-07T18:00Z';
assert.equal(test({},{opened:false},{},night),0);
assert.equal(test({},{opened:false,openedScheduled:true},{},night),1);
assert.deepEqual(plan([null,null,null]).picks,[]);
console.log('Guide checks passed');
const today=new Date('2027-01-08T09:00Z');
const sections=[1082,1355,1356].map((id,i)=>({id,name:'Mauduit '+(i+1),level:72,opened:true,groomed:true}));
const mauduit=(date=today,read=today)=>plan([sections,[],[]],date,read).rows.find(r=>r.key==='Mauduit');
assert.equal(mauduit().ready,true);
assert.equal(mauduit(today,new Date(night)).ready,false);
assert.equal(mauduit(new Date(night),new Date(night)).ready,false);
sections[1].groomed=false;
assert.equal(mauduit().grooming,'Preparação parcial');
assert.equal(mauduit().ready,false);
sections.forEach(s=>s.groomed=false);
assert.equal(mauduit().grooming,'Não preparada');
delete sections[0].groomed;
assert.equal(mauduit().grooming,'Preparação desconhecida');

import {network,primaryCount} from './guide.js';
import catalog from './catalog.js';
assert.equal(primaryCount,337);
assert.equal(new Set(network.map(r=>r.key)).size,network.length);
assert.deepEqual(network.flatMap(r=>r.ids).sort(),catalog.map(x=>x[0]).sort());
const full=catalog.map(([id,name,level])=>({id,name,level,opened:true,groomed:true}));
const conditions=Array(7).fill({hourly:{time:['2027-01-08T10:00'],temperature_2m:[-4],wind_gusts_10m:[15],visibility:[8000],weather_code:[0],snowfall:[0]}});
const board=()=>plan([full,[],conditions],today);
const all=board();
for(const r of all.rows){
 assert.ok(r.score>=0&&r.score<=10&&Number.isInteger(r.score),r.name);
 assert.ok(r.start[0]>45.2&&r.start[0]<45.45&&r.start[1]>6.4&&r.start[1]<6.8,r.name);
}
const rochers=all.rows.filter(r=>r.name==='Rochers');
assert.equal(rochers.length,2);
assert.notEqual(rochers[0].area,rochers[1].area);
full.find(x=>x.id===1234).opened=false;
assert.equal(board().rows.find(r=>r.ids.includes(1234)).score,0);
assert.ok(board().rows.find(r=>r.ids.includes(1235)).score>0);
const run=id=>board().rows.find(r=>r.ids.includes(id));
const red=run(1082).score;
full.find(x=>x.id===1356).groomed=false;
assert.ok(run(1082).score<red);
assert.equal(run(1082).candidate,false);
const before=run(1235).score;
conditions[4].hourly.wind_gusts_10m=[70];
assert.ok(run(1235).score<before);
assert.equal(plan([null,null,null],today).rows.every(r=>r.score===null),true);
console.log(all.rows.length,'entries,',all.rows.filter(r=>geometry(features,r).length).length,'mapped paths');
