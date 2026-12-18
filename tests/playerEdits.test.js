import test from 'node:test';
import assert from 'node:assert/strict';
import { playerEditPatch, photoExtension } from '../src/utils/playerEdits.js';
test('only changed approved fields form a request; stats and identity are never included',()=>{
 const details={real_name:'Player Name',birth_date:'2000-01-02',photo_path:'old'};
 assert.deepEqual(playerEditPatch(details,{real_name:' Player Name ',birth_date:'2000-01-02'}),{});
 assert.deepEqual(playerEditPatch(details,{real_name:'New Name',birth_date:'2001-02-03',faceit_id:'another',rating:999},'new'),{real_name:'New Name',birth_date:'2001-02-03',photo_path:'new'});
});
test('upload accepts supported raster photos only and enforces 5 MB',()=>{
 assert.equal(photoExtension({type:'image/jpeg',size:5242880}),'jpg');
 for(const file of [{type:'image/svg+xml',size:5},{type:'text/html',size:5},{type:'image/png',size:5242881},{type:'image/png',size:0}])assert.throws(()=>photoExtension(file));
});
