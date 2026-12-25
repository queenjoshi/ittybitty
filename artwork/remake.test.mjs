import test from 'node:test';
import assert from 'node:assert/strict';
import {apply,fresh,packs} from '../app/launch/ledger.mjs';
import {encodeLook} from '../app/launch/looks.js';
import {freeLayers} from '../app/lab/starter.js';

test('blank mint, free first look and remakes keep the same Itty and pack rights',()=>{
  let state=apply(fresh(),{type:'mint'});
  const [{id,look}]=state.tokens;
  assert.equal(look,null);
  const pack=packs.find(p=>p.category==='Headwear').id;
  const save=selection=>apply(state,{type:'save',id,look:selection});
  const regular=encodeLook('left',{Expressions:freeLayers.Expressions[0]},'#ffe0dc',null);
  const expanded={...regular,pack};
  state=save(regular);
  assert.equal(state.wallets[0].king,2000);
  assert.throws(()=>save(expanded),/attached/);
  state=apply(state,{type:'buy',pack,currency:'ETH'});
  assert.throws(()=>save(expanded),/attached/);
  state=apply(state,{type:'bind',id,pack});
  const balance=state.wallets[0].ethWei;
  state=save(expanded);
  assert.equal(state.wallets[0].king,2000);
  assert.equal(state.wallets[0].queen,2000);
  state=save(regular);
  state=save(expanded);
  assert.equal(BigInt(balance)-BigInt(state.wallets[0].ethWei),toWei('0.025'));
  assert.equal(state.tokens.length,1);
  assert.equal(state.tokens[0].id,id);
  assert.deepEqual(state.tokens[0].bound,[pack]);
});

test('each saved dress switch costs another restyle, including switching back',()=>{
  let state=apply(fresh(),{type:'mint'});
  const save=Clothing=>{
    const look=encodeLook('straight',{female:true,Clothing},'#ffe0dc',null);
    state=apply(state,{type:'save',id:1,look});
  };
  const [pink,purple]=freeLayers.Clothing.filter(c=>c.femaleOnly);
  save(pink);
  save(purple);
  save(pink);
  assert.throws(()=>save(pink),/already saved/);
  const wallet=()=>state.wallets[0];
  assert.deepEqual([wallet().king,wallet().queen],[1900,1900]);
  state=apply(state,{type:'pass'});
  save(purple);
  assert.deepEqual([wallet().passes,wallet().king,wallet().queen],[0,1900,1900]);
});

import {toWei} from '../app/launch/base-eth.mjs';
import {quoteSave,denimId} from '../app/launch/ledger.mjs';

test('expansion charges are per changed layer and cannot consume regular passes',()=>{
  let state=apply(fresh(),{type:'mint'});
  const act=(type,props={})=>state=apply(state,{type,id:1,...props});
  const face=packs.find(p=>p.category==='Expressions').id;
  const hand=packs.find(p=>p.category==='Hand Gesture').id;
  for(const pack of [denimId,face,hand]){
    act('buy',{pack});
    act('bind',{pack});
  }
  const jacket=encodeLook('straight',{female:false},'#ffe0dc',denimId);
  const full={...jacket,denimPacks:{Expressions:face,'Hand Gesture':hand}};
  const save=look=>act('save',{look});
  const balance=()=>BigInt(state.wallets[0].ethWei);
  const initial=balance();
  save(jacket);
  save(full);
  assert.equal(balance(),initial);
  save(jacket);
  act('pass');
  assert.equal(quoteSave(state.tokens[0],full).wei,toWei('0.05'));
  save(full);
  assert.equal(initial-balance(),toWei('0.05'));
  assert.equal(state.wallets[0].passes,1);
  save({...full,bg:'#eeeeee'});
  assert.equal(initial-balance(),toWei('0.05'));
  assert.equal(state.wallets[0].passes,0);
  save({...jacket,denimPacks:{Expressions:face}});
  assert.deepEqual(quoteSave(state.tokens[0],full).charged,[hand]);
  state.wallets[0].ethWei='0';
  const before=structuredClone(state);
  assert.throws(()=>save(full),/Insufficient demo ETH/);
  assert.deepEqual(state,before);
});

test('a mixed remake charges once per currency and fails atomically without coins',()=>{
  let state=apply(fresh(),{type:'mint'});
  const pack=packs.find(p=>p.category==='Headwear').id;
  const regular=encodeLook('straight',{},'#ffe0dc',null);
  const act=(type,look)=>state=apply(state,{type,id:1,pack,look});
  act('buy');
  act('bind');
  act('save',{...regular,pack});
  act('save',regular);
  const mixed={...regular,pose:'left',pack};
  const wallet=state.wallets[0];
  wallet.queen=49;
  const before=structuredClone(state);
  assert.throws(()=>act('save',mixed),/Insufficient demo KING/);
  assert.deepEqual(state,before);
  wallet.queen=50;
  act('save',mixed);
  const paid=state.wallets[0];
  assert.equal(BigInt(wallet.ethWei)-BigInt(paid.ethWei),toWei('0.025'));
  assert.equal(paid.queen,0);
  assert.equal(paid.king,wallet.king-50);
});
