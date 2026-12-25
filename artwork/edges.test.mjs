import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {useNativeCanvas} from '../app/lab/drawing.mjs';
import {cleanArms,cleanFace,cleanMaster,joinCuffs} from '../app/lab/edge-cleanup.mjs';
import expressions from '../app/lab/expressions.json' with {type:'json'};

useNativeCanvas({createCanvas});

test('cuff joins stop at the glove and leave open space alone',()=>{
  const rear=new Uint8ClampedArray(50*50*4),front=rear.slice();
  const start=4*(25*50+15);
  rear.set([235,150,4,255],start);
  front.set([240,240,240,255],start+24);
  joinCuffs(rear,front,50);
  assert.equal(rear[start+15],255);
  assert.equal(rear[start-1],0);
  assert.equal(rear[start+31],0);
});

test('remove isolated body noise without changing solid paint or the tip shadow',()=>{
  const ctx=createCanvas(100,100).getContext('2d');
  ctx.fillRect(30,20,20,20);
  ctx.globalAlpha=.15;
  ctx.fillRect(2,2,1,1);
  ctx.fillRect(45,92,1,1);
  cleanMaster(ctx);
  const alpha=(x,y)=>ctx.getImageData(x,y,1,1).data[3];
  assert.equal(alpha(2,2),0);
  assert.equal(alpha(30,20),255);
  assert.ok(alpha(45,92)>0);
});

test('all expression and hand layers keep their canvas and visible artwork',async()=>{
  for(const {id,poses} of expressions)for(const [pose,p] of Object.entries(poses)){
    const load=src=>loadImage('public'+src);
    const face=cleanFace(await load(p.src),id,pose);
    const layers=[face];
    if(!p.preserveArmFinish)layers.push(...cleanArms(await load(p.backSrc),await load(p.frontSrc),p.shadeFront));
    for(const canvas of layers){
      assert.equal(canvas.width,1122,id);
      assert.equal(canvas.height,1402,id);
      const pixels=canvas.getContext('2d').getImageData(0,0,1122,1402).data;
      assert.ok(pixels.some((value,i)=>i%4===3 && value>200),id+' '+pose);
    }
  }
});
