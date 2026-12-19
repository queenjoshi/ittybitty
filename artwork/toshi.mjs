import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

const dir='public/itty/samurai/straight/';
const {canvas:{width,height},poses:{straight}}=JSON.parse(await readFile('artwork/anchors.json'));
const base=await readFile('public/itty/'+straight.master);
assert.equal(createHash('sha256').update(base).digest('hex'),straight.sha256);
const sheet=sharp(process.argv[2]);
const meta=await sheet.metadata();
assert.deepEqual([meta.width,meta.height,meta.channels],[width,height,4]);
const background='#00000000';
// Register the generated head once, leaving the master's studded eraser band visible.
await sheet.clone().extract({left:280,top:60,width:562,height:414})
  .resize(486,304,{fit:'fill'})
  .extend({left:318,right:318,top:161,bottom:937,background})
  .png().toFile(dir+'Toshi head.png');
// Pale inset and dark inner hood sit between the chin and the orange seam.
const fur=`<linearGradient id="fur" x2="0" y2="1"><stop stop-color="#34182c"/><stop offset=".46" stop-color="#947c92"/><stop offset=".8" stop-color="#f9f5ff"/><stop offset="1" stop-color="#fff"/></linearGradient>`;
const inset=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402">
<defs>${fur}</defs>
<path fill="#200d19" d="M501 461Q561 439 622 461Q588 478 562 522Q538 488 501 461Z"/>
<path fill="url(#fur)" stroke="#261021" stroke-width="3" d="M519 444H605L601 487Q580 501 562 521Q543 500 522 486Z"/>
</svg>`);
await sheet.clone().extract({left:161,top:530,width:800,height:840})
  .resize(680,714,{fit:'fill'})
  .extend({left:221,right:221,top:419,bottom:269,background})
  .composite([{input:inset}]).png().toFile(dir+'Toshi hoodie.png');
const hood=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402">
<defs>${fur}<linearGradient id="cloth" x2="0" y2="1"><stop stop-color="#160817"/><stop offset=".45" stop-color="#52210e"/><stop offset="1" stop-color="#170619"/></linearGradient>
<linearGradient id="trim"><stop stop-color="#9c3800"/><stop offset=".09" stop-color="#ffb315"/><stop offset=".25" stop-color="#f36700"/><stop offset=".5" stop-color="#793200"/><stop offset=".75" stop-color="#f36700"/><stop offset=".91" stop-color="#ffb315"/><stop offset="1" stop-color="#9c3800"/></linearGradient></defs>
<path fill="url(#cloth)" stroke="#260e11" stroke-width="4" d="M444 380H678L684 450L561 478L438 450Z"/>
<path fill="url(#trim)" stroke="#361209" stroke-width="3" d="M444 379Q438 409 435 444L503 455Q459 411 465 379ZM678 379Q684 409 687 444L619 455Q663 411 657 379Z"/>
<path fill="url(#fur)" stroke="#261021" stroke-width="3" d="M511 380H613L601 487L522 486Z"/>
</svg>`);
await sharp(hood).png().toFile(dir+'Toshi inner hood.png');
const raw=await sharp(dir+'Toshi hoodie.png').raw().toBuffer();
for(const {x,y} of [straight.left,straight.right])assert(raw[(y*width+x)*4+3]>240);
// Carry the inner cape fabric behind the master, leaving the front open.
await sheet.clone().extract({left:386,top:1200,width:18,height:50})
  .resize(286,180,{fit:'fill'}).extend({left:418,right:418,top:914,bottom:308,background})
  .png().toFile(dir+'Toshi lining.png');
