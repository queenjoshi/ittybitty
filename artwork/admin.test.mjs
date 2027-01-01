import {test} from 'node:test';
import assert from 'node:assert/strict';
import {zeroAddress,parseEther} from 'viem';
import {actionsFor} from '../app/admin/house.mjs';
import {prepare} from '../app/admin/actions.mjs';

test('House settings accept exact amounts and reject invalid inputs',()=>{
  assert.deepEqual(prepare('setPrices',['0.000000000000000001','0.025','50']),[1n,parseEther('0.025'),parseEther('50')]);
  assert.deepEqual(prepare('setRoyalty',['6.25']),[625n]);
  assert.deepEqual(prepare('setPaused',['Open','Paused']),[false,true]);
  for(const value of ['-1','1e2','100.01','1.234',''])assert.throws(()=>prepare('setRoyalty',[value]));
  assert.throws(()=>prepare('setPrices',['0.025','0','10']));
  assert.throws(()=>prepare('houseMint',[zeroAddress]));
  assert.throws(()=>prepare('setPaused',['Open','']));
});

test('only the current owner sees management controls',()=>{
  const owner='0x'+'1'.repeat(40),pendingOwner='0x'+'2'.repeat(40);
  const state={owner,pendingOwner,maxSupply:0n,totalSupply:3n,houseMinted:2n,HOUSE_LIMIT:3n,king:zeroAddress};
  assert.deepEqual(actionsFor(state,pendingOwner),['acceptOwnership']);
  assert.deepEqual(actionsFor(state,'0x'+'3'.repeat(40)),[]);
  assert.ok(actionsFor(state,owner).includes('houseMint'));
  assert.ok(!actionsFor({...state,maxSupply:3n},owner).includes('houseMint'));
  assert.ok(!actionsFor({...state,mintPaused:true},owner).includes('houseMint'));
  assert.ok(!actionsFor({...state,houseMinted:3n},owner).includes('houseMint'));
});

test('collection controls validate switches, caps and metadata directories',()=>{
  assert.deepEqual(prepare('setMintOpen',['Closed']),[false]);
  assert.throws(()=>prepare('setMintOpen',['Paused']));
  assert.deepEqual(prepare('setMaxSupply',['0']),[0n]);
  assert.throws(()=>prepare('setMaxSupply',['-1']));
  assert.deepEqual(prepare('setMetadataRoot',['ipfs://abc/']),['ipfs://abc/']);
  for(const root of ['https://example.org','http://example.org/','https://example.org/?q=/','https://a:b@example.org/'])
    assert.throws(()=>prepare('setMetadataRoot',[root]));
});
