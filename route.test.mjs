import test from 'node:test';
import assert from 'node:assert/strict';
import {usable,stepsOf,distanceToLine} from './route.js';
test('GPS must be recent and accurate',()=>{
 const p={time:new Date().toISOString(),lat:45.39,lon:6.57,acc:7};
 assert.ok(usable(p));
 for(const override of [{time:new Date(Date.now()-65000).toISOString()},{acc:32},{acc:null},{lat:NaN}])assert.equal(usable({...p,...override}),false);
});
test('position along a route vs outside its endpoints',()=>{
 const line=[[45,6],[45,6.1]];
 assert.ok(distanceToLine([45,6.05],line)<1);
 assert.ok(distanceToLine([45,6.11],line)>700);
});
test('preserves the order and rejects missing and distant connections',()=>{
 const coordinates={coordinates:[[6,45],[6.01,45]]},s={length:781,coordinates};
 const d={distanceFrom:1,distanceTo:2,steps:[{...s,liftId:7},{...s,isLink:true},{...s,trackId:8}]};
 const t=[{id:8,name:'Test slope',level:71}],l=[{id:7,name:'Test lift'}];
 assert.deepEqual(stepsOf(d,t,l).map(s=>s.kind),['Remonte','Ligação','Azul']);
 assert.throws(()=>stepsOf(d,[],l));assert.throws(()=>stepsOf({...d,distanceFrom:500},t,l));
});

import {deviation,gpx,profile,cue} from './guidance.js';
test('recalculation needs two different fixes and has a cooldown',()=>{
 const off=deviation();
 assert.equal(off(10000,95,10000),false);
 assert.equal(off(10000,95,15000),false);
 assert.equal(off(22000,84,22000),true);
 assert.equal(off(34000,98,34000),false);
 assert.equal(off(46000,98,46000),false);
 assert.equal(off(58000,5,58000),false);
 assert.equal(off(70000,86,70000),false);
 assert.equal(off(82000,86,82000),true);
 assert.equal(off(160000,90,160000),false);
});
test('GPX retains elevation, voice waypoints and XML escaping',()=>{
 const s={name:'Alpes & Neige <A>',lift:true,line:[[45,6],[45.1,6.1]],heights:[1500,1700]};
 const text=gpx([s]);
 assert.match(text,/Alpes &amp; Neige &lt;A&gt;/);
 assert.equal(text.match(/<wpt /g).length,2);
 assert.equal(text.match(/<trkpt /g).length,2);
 assert.match(text,/<ele>1700<\/ele>/);
 assert.match(cue(s),/remonte/);
 assert.equal(profile([{heights:[undefined]}]),null);
});
