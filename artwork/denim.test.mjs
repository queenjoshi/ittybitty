import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {defaultDress,starter,freeLayers,availableClothing} from '../app/lab/starter.js';
import {projectOutfit,resolveArms,resolveOutfit} from '../app/lab/pose-outfit.mjs';
import {apply,fresh,denimId,packs,requiredPacks} from '../app/launch/ledger.mjs';
import {dressed,encodeLook,decodeLook} from '../app/launch/looks.js';
import clothing from '../app/lab/clothing.json' with {type:'json'};
import expressions from '../app/lab/expressions.json' with {type:'json'};


function select(face,hand){
  const chosen={jacketPacks:{}};
  for(const [slot,item] of Object.entries({Expressions:face,'Hand Gesture':hand})){
    if(!item)continue;
    if(freeLayers[slot].includes(item))chosen[slot]=item;
    else chosen.jacketPacks[slot]=packs.find(p=>p.category===slot && p.layer===item).id;
  }
  return chosen;
}

test('Denim is paid while Cardigan and dresses are free',()=>{
  assert.deepEqual(packs.filter(p=>['Clothing','Accessories'].includes(p.category)).map(p=>p.id),[denimId]);
  assert.deepEqual(freeLayers.Clothing.map(c=>c.id),['CLT008','CLT069','CLT070','CLT071','CLT072']);
});

for(const pack of [denimId,null]){
const layer=pack?packs.find(p=>p.id===pack).layer:freeLayers.Clothing[0];
const outfit=(...items)=>({...select(...items),...(!pack?{Clothing:layer}:{})});
const poses=clothing.find(c=>c.id===layer.id).poses;
test(layer.name+' follows the face until a hand is chosen and restores independent hands in every pose',()=>{
  for(const face of starter.Expressions){
    assert.equal(dressed(outfit(face),pack)['Hand Gesture'],face);
    for(const hand of starter.Expressions)for(const pose of ['straight','left','right']){
      const look=encodeLook(pose,outfit(face,hand),'#ffffff',pack);
      const result=dressed(decodeLook(structuredClone(look)),look.pack);
      assert.equal(result.Clothing ?? result.Accessories,layer);
      assert.equal(result.Expressions,face);
      assert.equal(result['Hand Gesture'],hand);
      assert.equal(result.fullSleeve,true);
      const source=item=>expressions.find(e=>e.id===(item.baseExpression??item.id));
      const gesture=source(hand);
      const jacket=resolveOutfit(poses,pose,gesture,hand.id);
      assert.ok(jacket.hasSleeves);
      if(!pack && freeLayers.Expressions.includes(face) && freeLayers['Hand Gesture'].includes(hand)){
        assert.deepEqual(requiredPacks(null,result),[]);
        assert.equal(jacket.src.endsWith(hand.id==='EXP001'?'purple-chill.png':hand.id+'.png'),true);
      }
      const arms=jacket.arms??gesture.poses[pose];
      for(const path of [source(face).poses[pose].src,jacket.src,arms.backSrc,arms.frontSrc].filter(Boolean)){
        assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path);
      }
    }
  }
});

test('saving '+layer.name+' requires each selected expansion to be bound',()=>{
  const chosen=outfit(...starter.Expressions.filter(e=>!freeLayers.Expressions.includes(e)).slice(0,2));
  const required=requiredPacks(pack,chosen);
  assert.equal(required.length,pack?3:2);
  const state=fresh();
  const action={type:'save',id:1,look:encodeLook('right',chosen,'#fff',pack)};
  state.tokens.push({id:1,owner:0,bound:[]});
  for(const id of required){
    assert.throws(()=>apply(state,action),/attach/i);
    state.tokens[0].bound.push(id);
  }
  assert.deepEqual(apply(state,action).tokens[0].look,action.look);
});
}

test('free Cardigan saves without binding after an expansion preview',()=>{
  const state=fresh();
  state.tokens.push({id:1,owner:0,bound:[]});
  const chosen={Clothing:freeLayers.Clothing[0],Expressions:freeLayers.Expressions[0]};
  const extra=packs.find(p=>p.category==='Hand Gesture');
  chosen.jacketPacks={'Hand Gesture':extra.id};
  assert.deepEqual(requiredPacks(null,chosen),[extra.id]);
  delete chosen.jacketPacks['Hand Gesture'];
  for(const hand of freeLayers['Hand Gesture']){
    chosen['Hand Gesture']=hand;
    assert.deepEqual(requiredPacks(null,chosen),[]);
    const look=encodeLook('straight',chosen,'#fff',null);
    assert.equal(apply(state,{type:'save',id:1,look}).tokens[0].look.traits.Clothing,'Cardigan');
  }
});

test('Focused and Relaxed keep the reference cardigan through expansion previews',()=>{
  const cardigan=freeLayers.Clothing[0];
  const poses=clothing.find(c=>c.id===cardigan.id).poses;
  for(const id of ['EXP005','EXP006']){
    const face=freeLayers.Expressions.find(e=>e.id===id);
    const chosen={Clothing:cardigan,Expressions:face,'Hand Gesture':face};
    for(const pack of [null,...packs.filter(p=>!p.category || p.category==='Headwear').map(p=>p.id)]){
      const result=dressed(chosen,pack);
      assert.equal(result.fullSleeve,true);
      assert.equal(result['Hand Gesture'],face);
      for(const pose of ['straight','left','right']){
        const variant=resolveOutfit(poses,pose,expressions.find(e=>e.id===face.id));
        assert.equal(variant.src,`/itty/clothing/straight/CLT008-${id}.png`);
        assert.ok(existsSync('public'+variant.src));
      }
    }
  }
});

test('Focused shades only separate front arms, never hands embedded in the cardigan',()=>{
  const focused=expressions.find(e=>e.id==='EXP005');
  const cardigan=clothing.find(c=>c.id==='CLT008');
  for(const pose of ['straight','left','right']){
    const base=focused.poses[pose];
    const jacket=resolveOutfit(cardigan.poses,pose,focused);
    const arms=resolveArms(base,jacket);
    assert.equal(arms.frontSrc,null);
    assert.equal(arms.shadeFront,false);
    assert.equal(resolveArms(base,null).shadeFront,true);
  }
});

test('Pink Floral Sundress keeps independent gestures and pose artwork after save',()=>{
  const dress=freeLayers.Clothing.find(c=>c.id==='CLT069');
  for(const pose of ['straight','left','right']){
    assert.ok(existsSync('public/itty/clothing/'+pose+'/'+dress.fittedLayer+'.png'));
    for(const gesture of starter.Expressions){
      const chosen={...select(freeLayers.Expressions[0],gesture),female:true,Clothing:dress};
      const look=encodeLook(pose,chosen,'#fff',null);
      const result=dressed(decodeLook(look),null);
      assert.equal(result.Clothing,dress);
      assert.equal(result.fullSleeve,false);
      assert.equal(result['Hand Gesture'],gesture);
    }
  }
});

for(const id of ['jester-gold','royal-blue','christmas'])test(id+' survives saving with each pose and clothing choice',async()=>{
  const hat=freeLayers.Headwear.find(item=>item.id===id);
  const {default:sharp}=await import('sharp');
  const {width,height,hasAlpha}=await sharp('public/itty/headwear/ref-'+hat.id+'.png').metadata();
  assert.deepEqual([width,height,hasAlpha],[1122,1402,true]);
  for(const pose of ['straight','left','right'])for(const Clothing of [undefined,...freeLayers.Clothing]){
    const chosen={female:!!Clothing?.femaleOnly,Headwear:hat,Clothing,Expressions:freeLayers.Expressions[0]};
    const look=encodeLook(pose,chosen,'#fff',null);
    assert.deepEqual(requiredPacks(null,chosen),[]);
    const result=dressed(decodeLook(look),null);
    assert.equal(result.Headwear,hat);
    assert.equal(result.Clothing,Clothing);
  }
});

test('saved looks ignore retired hair while retaining female faces and hats',()=>{
  assert.deepEqual(freeLayers['Female Hair'].map(item=>item.id),['auburn-waves','copper-waves','caramel-bob']);
  for(const hat of freeLayers.Headwear){
    const face=freeLayers.Expressions[0];
    const look=encodeLook('straight',{female:true,Headwear:hat,Expressions:face},'#fff',null);
    look.traits['Female Hair']='Chestnut Bob';
    const result=dressed(decodeLook(look),null);
    assert.equal(result['Female Hair'],undefined);
    assert.equal(result.female,true);
    assert.equal(result.Expressions,face);
    assert.equal(result.Headwear,hat);
  }
});

for(const id of ['EXP002','EXP004','EXP005','EXP006','EXP021'])test('Female sundress saves with matching hands for '+id+' in each direction',()=>{
  const gesture=freeLayers.Expressions.find(item=>item.id===id);
  const dress=freeLayers.Clothing.find(item=>item.id==='CLT069');
  for(const pose of ['straight','left','right']){
    const look=encodeLook(pose,{...select(gesture,gesture),female:true,Clothing:dress},'#fff',null);
    const result=dressed(decodeLook(look),null);
    assert.equal(result.female,true);
    assert.equal(result.Expressions,gesture);
    assert.equal(result['Hand Gesture'],gesture);
    assert.equal(result.Clothing,dress);
  }
});

test('strapless sundress leaves shoulders clear in all poses',async()=>{
  const {default:sharp}=await import('sharp');
  for(const pose of ['left','straight','right']){
    const alpha=await sharp('public/itty/clothing/'+pose+'/CLT069.png').extractChannel('alpha').raw().toBuffer();
    assert.ok(!alpha.subarray(0,1122*580).some(Boolean),pose);
    assert.ok(alpha[740*1122+561]>240,pose);
  }
});

test('Purple Tulle Dress preserves Chill, Hype, Fierce, Glitch, Focused, Relaxed and Grin in every direction',async()=>{
  const {default:sharp}=await import('sharp');
  const dress=freeLayers.Clothing.find(item=>item.id==='CLT070');
  assert.deepEqual(dress.presets,['EXP001','EXP002','EXP003','EXP004','EXP005','EXP006','EXP021']);
  for(const pose of ['left','straight','right']){
    const image=await sharp('public/itty/clothing/'+pose+'/'+dress.fittedLayer+'.png').metadata();
    assert.deepEqual([image.width,image.height,image.hasAlpha],[1122,1402,true]);
    for(const id of dress.presets){
      const hand=freeLayers['Hand Gesture'].find(e=>e.id===id);
      const face=hand;
      const saved=encodeLook(pose,{...select(face,hand),female:true,Clothing:dress},'#fff',null);
      const result=dressed(decodeLook(saved),null);
      assert.equal(result.Clothing,dress);
      assert.equal(result.Expressions,face);
      assert.equal(result['Hand Gesture'],hand);
    }
  }
});

test('purple tulle has continuous coverage through the waist and front hem',async()=>{
  const {default:sharp}=await import('sharp');
  for(const pose of ['left','straight','right']){
    const path='public/itty/clothing/'+pose+'/CLT070';
    const front=await sharp(path+'.png').extractChannel('alpha').raw().toBuffer();
    const {data:rear,info}=await sharp(path+'-back.png').extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
    assert.deepEqual([info.width,info.height],[1122,1402]);
    assert.ok(rear.subarray(1050*1122).some(a=>a>64));
    assert.ok(!rear.subarray(0,950*1122).some(Boolean));
    for(let y=650;y<=1100;y++){
      const row=front.subarray(y*1122+490,y*1122+630);
      assert.ok(row.every(a=>a>125),pose+' gap at row '+y);
    }
  }
});

for(const hair of freeLayers['Female Hair']) test(hair.name+' saves with each pose and both hair passes load',async()=>{
  const {default:sharp}=await import('sharp');
  for(const part of ['front','back']){
    const image=await sharp('public/itty/hair/straight/'+hair.id+'-'+part+'.png').metadata();
    assert.deepEqual([image.width,image.height,image.hasAlpha],[1122,1402,true]);
  }
  for(const pose of ['left','straight','right']){
    const chosen={female:true,'Female Hair':hair,Clothing:freeLayers.Clothing[2]};
    const look=encodeLook(pose,chosen,'#fff',null);
    assert.equal(dressed(decodeLook(look),null)['Female Hair'],hair);
    assert.deepEqual(requiredPacks(null,chosen),[]);
  }
});

test('white defaults follow gender and give way to explicit outfits',async()=>{
  const {default:sharp}=await import('sharp');
  for(const female of [false,true]){
    const layer=female?'white-flare':'white-dress';
    const look={female,Expressions:starter.Expressions[0]};
    assert.equal(defaultDress({female}),null);
    assert.equal(defaultDress(look),layer);
    assert.equal(defaultDress({female,'Hand Gesture':look.Expressions}),layer);
    assert.equal(defaultDress({...look,Accessories:{id:'CLT012'}}),null);
    assert.equal(defaultDress({...look,Memes:{pencilCostume:true}}),null);
    for(const Clothing of freeLayers.Clothing)assert.equal(defaultDress({...look,Clothing}),null);
    for(const pose of ['straight','left','right']){
      const {width,height,hasAlpha}=await sharp('public/itty/clothing/'+pose+'/'+layer+'.png').metadata();
      assert.deepEqual([width,height,hasAlpha],[1122,1402,true]);
    }
  }
});

test('Midnight Stars keeps all seven expressions and gestures in each direction',async()=>{
  const {default:sharp}=await import('sharp');
  const dress=freeLayers.Clothing.find(item=>item.id==='CLT071');
  for(const pose of ['left','straight','right']){
    for(const suffix of ['','-back']){
      const image=await sharp('public/itty/clothing/'+pose+'/'+dress.fittedLayer+suffix+'.png').metadata();
      assert.deepEqual([image.width,image.height,image.hasAlpha],[1122,1402,true]);
    }
    for(const hand of freeLayers['Hand Gesture']){
      const chosen={...select(hand,hand),female:true,Clothing:dress};
      const result=dressed(decodeLook(encodeLook(pose,chosen,'#fff',null)),null);
      assert.equal(result.Clothing,dress);
      assert.equal(result.Expressions,hand);
      assert.equal(result['Hand Gesture'],hand);
      assert.deepEqual(requiredPacks(null,chosen),[]);
    }
  }
});

test('Midnight Stars covers the waist and has no strips below the train',async()=>{
  const {default:sharp}=await import('sharp');
  for(const pose of ['left','straight','right']){
    const path='public/itty/clothing/'+pose+'/CLT071';
    const [body,front,train]=await Promise.all(['public/itty/'+pose+'.webp',path+'.png',path+'-back.png']
      .map(file=>sharp(file).ensureAlpha().extractChannel('alpha').raw().toBuffer()));
    for(let i=610*1122;i<840*1122;i++){
      if(body[i]>200 && front[i]<250)assert.fail(pose+' waist gap at '+i%1122+', '+Math.floor(i/1122));
    }
    assert.ok(train.subarray(1290*1122,1318*1122).some(a=>a>100),pose+' missing train');
    assert.ok(!train.subarray(1320*1122).some(a=>a>10),pose+' stray train pixels');
  }
});

test('only Female Itty can select, restore or render dresses',()=>{
  assert.deepEqual(availableClothing(false).map(c=>c.name),['Cardigan']);
  assert.deepEqual(availableClothing(true),freeLayers.Clothing);
  for(const Clothing of freeLayers.Clothing.slice(1)){
    const male={female:false,Clothing,Expressions:freeLayers.Expressions[1]};
    assert.equal(dressed(male,null).Clothing,undefined);
    assert.equal(encodeLook('straight',male,'#fff',null).traits.Clothing,undefined);
    const saved=encodeLook('straight',{...male,female:true},'#fff',null);
    assert.equal(decodeLook({...saved,female:false}).Clothing,undefined);
    assert.equal(decodeLook(saved).Clothing,Clothing);
  }
});

test('white base outfits cover the barrel with every gesture and direction',async()=>{
  const {default:sharp}=await import('sharp');
  const alpha=file=>sharp(file).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  for(const pose of ['left','straight','right']){
    const body=await alpha('public/itty/'+pose+'.webp');
    const path='public/itty/clothing/'+pose+'/';
    const lining=await alpha(path+'white-flare-back.png');
    for(const female of [false,true]){
      const name=female?'white-flare':'white-dress';
      for(const gesture of freeLayers['Hand Gesture']){
        assert.equal(defaultDress(dressed({female,'Hand Gesture':gesture},null)),name);
      }
      const front=await alpha(path+name+'.png');
      for(let i=601*1122;i<1040*1122;i++){
        if(body[i]>200 && front[i]<245)assert.fail(name+' gap in '+pose+' at '+i);
      }
    }
    for(let y=1056;y<1080;y++){
      assert.ok(lining[y*1122+561]>245,pose+' missing inner hem at '+y);
    }
  }
});

test('hair stays joined at the temples for each pose before hands are drawn',async()=>{
  const {default:sharp}=await import('sharp');
  const pixels=path=>sharp(path).ensureAlpha().raw().toBuffer();
  for(const pose of ['straight','left','right']){
    const base=await pixels('public/itty/'+pose+'.webp');
    for(const {id} of freeLayers['Female Hair']){
      const [front,back]=await Promise.all(['front','back'].map(async part=>{
        const input=await pixels('public/itty/hair/straight/'+id+'-'+part+'.png');
        if(pose==='straight')return input;
        const output=Buffer.alloc(input.length);
        projectOutfit(input,output,1122,1402,pose);
        return output;
      }));
      for(let y=335;y<=465;y++){
        const alpha=x=>4*(1122*y+x)+3;
        for(const sign of [-1,1]){
          let x=561;
          while(base[alpha(x)]>128)x+=sign;
          for(let offset=-2;offset<=10;offset++){
            const i=alpha(x+sign*offset);
            if(Math.max(base[i],front[i],back[i])<180)
              assert.fail(id+' '+pose+' gap at '+(x+sign*offset)+', '+y);
          }
        }
      }
    }
  }
});

test('Pink Floral Sundress has continuous lace, waist coverage and a separate rear ruffle',async()=>{
  const {default:sharp}=await import('sharp');
  const alpha=file=>sharp(file).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  for(const pose of ['left','straight','right']){
    const path='public/itty/clothing/'+pose+'/CLT069';
    const [front,back,body]=await Promise.all([path+'.png',path+'-back.png','public/itty/'+pose+'.webp'].map(alpha));
    for(let y=655;y<945;y++){
      for(let x=385;x<735;x++){
        const i=y*1122+x;
        if(body[i]>200 && front[i]<245)assert.fail(pose+' waist gap at '+x+', '+y);
      }
    }
    for(let y=950;y<1035;y++){
      for(let x=430;x<700;x++){
        const i=y*1122+x;
        if(Math.max(front[i],back[i])<245)assert.fail(pose+' ruffle gap at '+x+', '+y);
      }
    }
    assert.ok(!back.subarray(0,900*1122).some(Boolean));
    assert.ok(!front.subarray(1075*1122).some(Boolean));
    assert.ok(!back.subarray(1075*1122).some(Boolean));
  }
});

test('Ruby Velvet preserves every female expression and gesture independently',()=>{
  const ruby=freeLayers.Clothing.find(o=>o.id==='CLT072');
  assert.equal(ruby.femaleOnly,true);
  for(const pose of ['left','straight','right']){
    for(const face of freeLayers.Expressions)for(const hand of freeLayers['Hand Gesture']){
      const chosen={female:true,Clothing:ruby,Expressions:face,'Hand Gesture':hand};
      const result=dressed(decodeLook(encodeLook(pose,chosen,'#fff',null)),null);
      assert.equal(result.Clothing,ruby);
      assert.equal(result.Expressions,face);
      assert.equal(result['Hand Gesture'],hand);
      assert.deepEqual(requiredPacks(null,chosen),[]);
    }
  }
});

test('Purple Tulle and Ruby Velvet cover the waist at every gesture height',async()=>{
  const {default:sharp}=await import('sharp');
  const alpha=file=>sharp(file).ensureAlpha().extractChannel('alpha').raw().toBuffer();
  for(const pose of ['left','straight','right']){
    const body=await alpha('public/itty/'+pose+'.webp');
    for(const [id,start,lifts] of [['CLT070',650,[0,42,44]],['CLT072',608,[0]]]){
      const path='public/itty/clothing/'+pose+'/'+id;
      const front=await alpha(path+'.png');
      assert.equal(front.length,1122*1402);
      assert.equal((await alpha(path+'-back.png')).length,front.length);
      for(const lift of lifts)for(let y=start;y<800;y++)for(let x=300;x<825;x++){
        const i=y*1122+x;
        if(body[i-lift*1122]>180 && front[i]<235)assert.fail(id+' '+pose+' gap at '+x+', '+y);
      }
    }
  }
});

test('Ruby Velvet has no breaks from the bodice through the front fur trim',async()=>{
  const {default:sharp}=await import('sharp');
  for(const pose of ['left','straight','right']){
    const path='public/itty/clothing/'+pose+'/CLT072';
    const alpha=await sharp(path+'.png').extractChannel('alpha').raw().toBuffer();
    for(let x=430;x<690;x++){
      let ended=false;
      for(let y=850;y<1220;y++){
        if(alpha[y*1122+x]<128)ended=true;
        else if(ended)assert.fail(pose+' detached trim at '+x+', '+y);
      }
    }
  }
});

test('Midnight Stars does not stretch highlights into horizontal side seams',async()=>{
  const {default:sharp}=await import('sharp');
  for(const pose of ['left','straight','right']){
    const pixels=await sharp('public/itty/clothing/'+pose+'/CLT071.png').raw().toBuffer();
    for(let y=610;y<685;y++)for(const step of [1,-1]){
      let x=step===1?350:770;
      while(x!==560 && pixels[4*(1122*y+x)+3]<250)x+=step;
      assert.notEqual(x,560,pose+' missing bodice at '+y);
      // Ignore the antialiased edge and detect bright, flat bands extending inward.
      const green=4*(1122*y+x+step)+1;
      if(pixels[green]>50 && [1,2,3,4].every(d=>Math.abs(pixels[green]-pixels[green+step*d*4])<6)){
        assert.fail(pose+' stretched highlight at '+x+', '+y);
      }
    }
  }
});

test('White underdress follows both shoulder edges without detached strips',async()=>{
  const {default:sharp}=await import('sharp');
  for(const pose of ['left','straight','right']){
    const alpha=file=>sharp(file).extractChannel('alpha').raw().toBuffer();
    const body=await alpha('public/itty/'+pose+'.webp');
    const front=await alpha('public/itty/clothing/'+pose+'/white-flare.png');
    for(let y=530;y<600;y++){
      const row=body.subarray(y*1122,(y+1)*1122);
      const left=row.findIndex(a=>a>128),right=row.findLastIndex(a=>a>128);
      const dress=front.subarray(y*1122,(y+1)*1122);
      assert.ok(!dress.subarray(0,left-11).some(a=>a>128),pose+' left shoulder at '+y);
      assert.ok(!dress.subarray(right+12).some(a=>a>128),pose+' right shoulder at '+y);
      if(y>=550)assert.ok(dress[left]>200 && dress[right]>200,pose+' armhole gap at '+y);
    }
  }
});

test('Cardigan knit covers the barrel and keeps Grin sleeves intact on every tilt',async()=>{
  const {default:sharp}=await import('sharp');
  const variants=clothing.find(c=>c.id==='CLT008').poses.straight.byExpression;
  for(const gesture of freeLayers['Hand Gesture']){
    const layer=variants[gesture.id];
    const source=await sharp('public'+layer.src).ensureAlpha().raw().toBuffer();
    if(gesture.id==='EXP021'){
      for(const [x,y,solid] of [[734,642,true],[419,664,false],[705,663,false]]){
        assert.equal(source[(1122*y+x)*4+3]>128,solid,'Grin elbow at '+x+', '+y);
      }
    }
    for(const pose of ['straight','left','right']){
      const pixels=pose==='straight'?source:Buffer.alloc(source.length);
      if(pixels!==source)projectOutfit(source,pixels,1122,1402,pose);
      const body=await sharp('public/itty/'+pose+'.webp').extractChannel('alpha').raw().toBuffer();
      for(let y=656;y<890;y++)for(let x=385;x<735;x++){
        const i=y*1122+x;
        if(body[i]>200 && pixels[4*i+3]<245)assert.fail(gesture.id+' '+pose+' gap at '+x+', '+y);
      }
    }
  }
});

test('Denim and foreground hands cover the barrel after projection for every gesture',async()=>{
  const {default:sharp}=await import('sharp');
  const poses=clothing.find(c=>c.id==='CLT004').poses;
  for(const pose of ['left','straight','right']){
    const body=await sharp('public/itty/'+pose+'.webp').extractChannel('alpha').raw().toBuffer();
    for(const hand of starter.Expressions){
      const base=expressions.find(e=>e.id===(hand.baseExpression??hand.id));
      const jacket=resolveOutfit(poses,pose,base,hand.id);
      const arms=resolveArms(base.poses[pose],jacket);
      const load=async path=>{
        const pixels=await sharp('public'+path).ensureAlpha().raw().toBuffer();
        if(!jacket.fitToPose)return pixels;
        const projected=Buffer.alloc(pixels.length);
        projectOutfit(pixels,projected,1122,1402,pose);
        return projected;
      };
      const fabric=await load(jacket.src);
      const front=arms.frontSrc && await load(arms.frontSrc);
      for(let y=650;y<790;y++)for(let x=380;x<740;x++){
        const i=y*1122+x;
        if(body[i]<=200)continue;
        const a=4*i+3;
        const exposed=(255-fabric[a])*(255-(front?.[a]??0))/255;
        if(exposed>15)assert.fail(hand.id+' '+pose+' denim seam at '+x+', '+y);
      }
    }
  }
});
