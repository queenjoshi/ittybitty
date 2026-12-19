import sharp from 'sharp';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const dir='public/itty/samurai/straight/';
const source=sharp(process.argv[2]);
const {width,height,channels}=await source.metadata();
assert.deepEqual([width,height,channels],[1122,1402,4]);
const master=await readFile('public/itty/straight.webp');
const anchors=JSON.parse(await readFile('artwork/anchors.json'));
assert.equal(createHash('sha256').update(master).digest('hex'),anchors.poses.straight.sha256);
const dress=dir+'Samurai dress.png',lining=dir+'Shiba lining.png';
// Keep the front cutout transparent. Only the rear lining passes behind the master.
await source.clone().extract({left:0,top:0,width,height:1370})
 .extend({left:0,right:0,top:32,bottom:0,background:'#00000000'}).png().toFile(dress);
await source.clone().extract({left:399,top:1030,width:24,height:43}).resize(302,152,{fit:'fill'})
 .extend({left:404,right:416,top:945,bottom:305,background:'#00000000'}).png().toFile(lining);
const head=dir+'Shiba head.png';
await sharp(master).composite([{input:lining,blend:'dest-over'},{input:head,left:0,top:0},{input:dress}]).png().toFile(process.argv[3]);
