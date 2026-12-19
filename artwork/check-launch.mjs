import assert from 'node:assert/strict';
import {balanceWei,toWei} from '../app/launch/base-eth.mjs';
import {packs,fresh,apply,standings,DAY} from '../app/launch/ledger.mjs';
let s=fresh(0);
let now=1;
const act=(type,options={})=>{s=apply(s,{type,id:1,pack:'PAT028',...options},now);};
const wallet=()=>s.wallets[s.user];
act('mint');
assert.equal(balanceWei(wallet()),toWei('0.975'));assert.equal(s.pool,200);
act('house');assert.equal(s.pool,199);
act('save',{look:{pose:'left'}});
assert.equal(wallet().king,2000);
act('save',{look:{pose:'right'}});
assert.equal(wallet().king,1950);assert.equal(wallet().queen,1950);
act('pass');act('save',{look:{pose:'straight'}});
assert.equal(wallet().passes,0);assert.equal(wallet().queen,1950);
act('buy');act('send');act('switch');
assert.deepEqual(wallet().packs,['PAT028']);
assert.throws(()=>act('bind'));act('send');act('switch');
act('register');act('register',{id:2});assert.throws(()=>act('register'));
act('bind');assert.throws(()=>act('send'));
act('buy');assert.throws(()=>act('bind'));
act('buy',{pack:'PAT035'});act('bind',{pack:'PAT035',id:2});
assert.deepEqual(standings(s),[{id:2,points:30},{id:1,points:10}]);
assert.throws(()=>act('next'));
now=DAY;
assert.throws(()=>act('register'));assert.throws(()=>act('bind',{id:2}));
act('next');assert.equal(s.last.rankings[0].id,2);
assert.equal(s.entries.length,0);
for(let i=0;i<52;i++)act('win');
assert.equal(s.tokens[0].retired,true);assert.equal(wallet().credits,1);
for(let type of ['save','bind','win','register'])assert.throws(()=>act(type));
act('claim');assert.equal(s.tokens.length,3);assert.equal(s.tokens[2].look,null);
assert.equal(wallet().credits,0);assert.throws(()=>act('claim'));
console.log('Launch lifecycle passed');

for(const pack of packs){
  const before=fresh(0);
  const action={type:'buy',pack:pack.id};
  assert.equal(pack.priceEth,'0.025');
  const after=apply(before,action,1).wallets[0];
  assert.equal(balanceWei(after),toWei('0.975'));
  assert.equal(after.king,before.wallets[0].king);
  assert.equal(after.queen,before.wallets[0].queen);
  assert.deepEqual(after.packs,[pack.id]);
  before.wallets[0].ethWei=(toWei('0.025')-1n).toString();
  assert.throws(()=>apply(before,action,1),/Insufficient demo ETH/);
  before.wallets[0].ethWei=toWei('0.025').toString();
  assert.equal(balanceWei(apply(before,action,1).wallets[0]),0n);
}
console.log(packs.length,'Base ETH pack prices and balance checks passed');

// An isolated fixture exercises alternate payment without changing the store.
const fixture=packs.find(p=>p.category==='Memes');
const actual=fixture.coin;
try{
  fixture.coin={symbol:'TEST',price:'12.345'};
  const buy={type:'buy',pack:fixture.id,currency:'TEST'};
  let demo=fresh(0);
  demo.wallets[0].ethWei='0';
  assert.throws(()=>apply(demo,{...buy,currency:'OTHER'}),/does not accept/);
  assert.throws(()=>apply(demo,{...buy,pack:'PAT028'}),/does not accept/);
  for(let i=0;i<3;i++)demo=apply(demo,buy);
  assert.equal(demo.wallets[0].memeBalances.TEST,'0');
  assert.equal(demo.wallets[0].ethWei,'0');
  assert.equal(demo.wallets[0].packs.length,3);
  assert.equal(demo.wallets[1].memeBalances,undefined);
  assert.throws(()=>apply(demo,buy),/Insufficient demo TEST/);
  console.log('Meme coin payment and isolation checks passed');
}finally{fixture.coin=actual}
