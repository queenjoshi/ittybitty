import test from 'node:test';
import assert from 'node:assert/strict';
import {shareCode,readShare} from '../app/lab/share.mjs';
import {freeLayers} from '../app/lab/starter.js';
import {packs,jacketSlots} from '../app/launch/ledger.mjs';
import {dressed} from '../app/launch/looks.js';

test('every regular layer and pack restores the same dressed character',()=>{
  const codes=new Set();
  for(const pose of ['straight','left','right']){
    function check(chosen,pack=null){
      const bg='#8affcd';
      const code=shareCode(pose,chosen,bg,pack);
      assert.ok(!codes.has(code),JSON.stringify(chosen));
      codes.add(code);
      const restored=readShare(code);
      assert.equal(restored.pose,pose);
      assert.equal(restored.bg,bg);
      assert.equal(restored.pack,pack);
      assert.deepEqual(dressed(restored.chosen,pack),dressed(chosen,pack));
    }
    for(const [category,items] of Object.entries(freeLayers)){
      for(const item of items)check({female:true,[category]:item});
    }
    for(const pack of packs)check({female:false},pack.id);
    const jacketPacks=Object.fromEntries(jacketSlots.map(slot=>[slot,packs.find(p=>p.category===slot).id]));
    check({female:true,Clothing:freeLayers.Clothing[0],jacketPacks});
  }
});

test('reject unusable links and unrecognized options',()=>{
  for(const code of ['','a','!','a'.repeat(2000),shareCode('other',{},'#ffeedd'),shareCode('right',{},'red'),shareCode('right',{},'#ffffff','unknown')]){
    assert.equal(readShare(code),null);
  }
});
