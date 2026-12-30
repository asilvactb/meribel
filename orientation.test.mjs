import test from 'node:test';
import assert from 'node:assert/strict';
import {southCRS,tileIndex,housePoint,valleyAt,lineDirection} from './orientation.js';
test('south up reverses both axes and maps back to the original tile',()=>{
 const L={CRS:{EPSG3857:{projection:{R:6378137}}},Transformation:class{constructor(a,b,c,d){this.terms=[a,b,c,d]}}};
 const [x,b,y,d]=southCRS(L).transformation.terms;
 assert.ok(x<0&&y>0&&b===.5&&d===.5);
 assert.deepEqual(tileIndex(0,1,2,true),[3,2]);
 assert.deepEqual(tileIndex(3,2,2,true),[0,1]);
 assert.deepEqual(tileIndex(0,1,2,false),[0,1]);
});
test('private guide required for home',()=>{
 const sample=url=>housePoint([{links:[['Walk',url]]}]);
 const url='https://www.google.com/maps/dir/?travelmode=walking&origin=45.4%2C6.57';
 assert.equal(housePoint(null),null);
 assert.deepEqual(sample(url),[45.4,6.57]);
 for(const alt of ['https://example.com',url.replace('walking','driving'),url.replace('45.4','12.3')])assert.equal(sample(alt),null);
});
test('valley estimates including the shared Belleville valley',()=>{
 for(const [y,x,v] of [[45.402,6.57,'Méribel'],[45.414,6.632,'Courchevel'],[45.324,6.538,'Belleville'],[45.299,6.583,'Belleville'],[45.245,6.57,'Maurienne'],[41,0,'']])assert.equal(valleyAt(y,x),v);
});
test('two point cables, reversed geometry, unknown and conflicting references',()=>{
 const a=[45.39,6.58],b=[45.40,6.58];
 assert.equal(lineDirection([a,b],[[a,b]]),1);
 assert.equal(lineDirection([b,a],[[a,b]]),-1);
 assert.equal(lineDirection([a,b],[]),0);
 assert.equal(lineDirection([a,b],[[a,b],[b,a]]),0);
});
