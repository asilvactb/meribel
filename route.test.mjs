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
