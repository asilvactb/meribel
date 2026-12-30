import test from 'node:test';
import assert from 'node:assert/strict';
import {progressOnLine} from './cockpit.js';
test('distance to the next turn follows the geometry, not the vertex count',()=>{
 const line=[[45,6],[45,6],[45,6.001],[45,6.01]];
 assert.ok(Math.abs(progressOnLine(line,[45,6.005])-.5)<1e-8);
 assert.equal(progressOnLine(line,[45,5.99]),0);
 assert.equal(progressOnLine(line,[45,6.011]),1);
 assert.equal(progressOnLine(line.slice(0,2),line[0]),0);
});
test('a point beside a bend uses its closest segment',()=>{
 const p=progressOnLine([[45,6],[45.01,6],[45.01,6.01]],[45.01001,6.005]);
 assert.ok(p>.78&&p<.8);
});
