const varsity=require('./varsity.cjs');
const sharp = require('sharp');
const fs = require('node:fs');
const clothing = require('../app/lab/clothing.json');
const expressions = require('../app/lab/expressions.json');
const denim = clothing.find(c=>c.id==='CLT004').poses.straight.byExpression;
const {canvas:raw} = require('./anchors.json');
const options = {raw:{...raw,channels:4}};
const folder = '/itty/clothing/straight/sleeves';
const colours = {
  CLT008:[78,16,71], CLT005:[255,235,197], CLT009:[243,222,192],
  CLT032:[0,160,168], CLT047:[100,48,26]
};
// Inner sleeve edges in a 240 x 216 fitting grid starting at canvas (160,240).
// Second path brings cuffs crossing the torso in front of the garment.
const cuts = [
 ['85,76 88,112 80,112','155,76 152,112 160,112'],
 ['88,73 87,117 79,117','153,73 153,117 161,117'],
 ['83,81 86,124 76,124','157,81 154,124 164,124'],
 ['84,87 85,126 76,126','157,87 154,134 164,134'],
 ['84,84 87,105 104,109 92,131 79,141','162,92 159,126 158,144 177,157 194,145','M44 117L77 96L104 111L93 132L76 141L44 141Z'],
 ['83,77 88,116 78,116','157,77 152,116 162,116'],
 ['84,83 86,115 80,115','158,91 155,127 161,128 174,147'],
 ['78,92 82,129 86,143 61,157','162,92 160,129 154,143 180,157'],
 ['83,85 86,121 78,121','160,92 157,123 163,124 178,141'],
 ['83,90 88,125 77,125','157,90 152,125 163,125'],
 ['82,89 88,95 111,103 110,126 82,129','158,89 151,95 128,103 130,126 158,129','M71 107L111 101L110 126L80 129Z M169 107L128 101L130 126L160 129Z'],
 ['80,94 85,124 77,124 62,146','158,80 154,111 163,111'],
 ['83,92 90,128 80,131','157,92 150,128 160,131'],
 ['81,92 100,106 113,110 100,130 81,131','159,92 140,106 127,110 140,130 159,131','M65 112L95 97L113 110L100 130L76 132Z M175 112L145 97L127 110L140 130L164 132Z'],
 ['85,92 91,124 90,155 65,155','155,92 149,124 151,155 175,155','M65 90L80 90Q92 96 89 124L89 154L65 154Z M175 90L160 90Q150 96 152 124L152 154L175 154Z'],
 ['85,93 91,126 80,129','155,93 149,126 160,129'],
 ['83,88 106,106 89,127 74,127','158,79 156,115 164,115','M62 110L86 90L106 106L89 127L72 127Z'],
 ['86,82 89,120 80,120','154,82 151,120 160,120'],
 ['82,84 87,121 79,121','158,92 155,129 164,130 178,146'],
 ['84,92 105,105 90,121 73,121','158,94 155,128 161,144 185,144','M65 107L87 90L105 105L90 121L73 121Z']
];
function mask(d) {
  return sharp(Buffer.from(`<svg width="1122" height="1402" xmlns="http://www.w3.org/2000/svg"><path transform="translate(160 240) scale(3.333333)" fill-rule="nonzero" d="${d}"/></svg>`)).ensureAlpha().raw().toBuffer();
}
const read = src=>sharp('public'+src).ensureAlpha().raw().toBuffer();
// Trace the inner binding on each original front, using mirrored x coordinates.
// Refit this edge to the sleeve, leaving a narrow strip of the original piping.
const bindings = {
  CLT009:[548,410,427,440,444,441,432,406,699],
  CLT032:[537,408,428,438,441,438,430,411,695],
  CLT047:[541,409,430,444,447,444,433,412,690]
};
function fitFront(original,id) {
  const data=Buffer.from(original);
  const [start,...points]=bindings[id];
  const end=points.pop();
  for(const side of [-1,1]) {
    const pixel=(x,y)=>4*(y*raw.width+(side<0?x:raw.width-1-x));
    for(let y=start-17;y<end+19;y++) {
      const t=Math.min(.9999,Math.max(0,(y-start)/(end-start)));
      const u=t*(points.length-1), m=Math.floor(u);
      const binding=points[m]+(points[m+1]-points[m])*(u-m)+12*Math.abs(2*t-1)**3;
      const join=Math.min(1,(y-start+17)/14,(end+19-y)/16);
      let contour=390;
      while(contour<470 && original[pixel(contour,y)+3]<160) contour++;
      const seam=432+11*Math.sin(t*Math.PI)+(id==='CLT005'?0:-9)*t;
      const edge=seam*join+contour*(1-join);
      const limit=Math.max(binding+21,edge+16);
      for(let x=390;x<limit;x++) {
        const i=pixel(x,y);
        const p=Math.max(0,(x-edge)/(limit-edge));
        const from=binding*join+contour*(1-join);
        const sx=from+(limit-from)*p;
        const a=pixel(Math.floor(sx),y), b=pixel(Math.ceil(sx),y);
        const weight=sx-Math.floor(sx);
        const alpha=Math.min(1,Math.max(0,x-edge+0.5));
        for(let k=0;k<4;k++) {
          const sample=original[a+k]*(1-weight)+original[b+k]*weight;
          data[i+k]=Math.round(sample*(k===3?alpha:1));
        }
      }
    }
  }
  return data;
}

async function build() {
  fs.mkdirSync('public'+folder,{recursive:true});
  const garments = clothing.filter(c=>colours[c.id] && (!process.argv[2] || c.id===process.argv[2]));
  const fronts = await Promise.all(garments.map(c=>read(c.id==='CLT005' ? c.poses.straight.byExpression.EXP001.src : c.poses.straight.src)));
  const samples=[];
  for(const [index,[left,right,over]] of cuts.entries()) {
    const {id,poses}=expressions[index];
    const variant=denim[id];
    const arms=variant.arms || poses.straight;
    const source=await read(variant.src);
    const cut=await mask(`M0 0 L${left} H0Z M240 0 L${right} H240Z M69 91H90V121H69Z M150 91V121H171V91Z`);
    const front=over && await mask(over);
    for(const [n,item] of garments.entries()) {
      // Keep supplied outfits when rebuilding generated sleeves.
      const existing=item.poses.straight.byExpression?.[id];
      if(existing && !existing.src.startsWith(folder+'/')) continue;
      const rgb=colours[item.id];
      const green=item.id==='CLT005';
      const purple=item.id==='CLT008';
      const data=purple ? Buffer.from(fronts[n]) : green ? varsity.jacketFront(fronts[n],raw.width) : fitFront(fronts[n],item.id);
      const soft=green && await sharp(source,options).blur(2.4).raw().toBuffer();
      for(let i=0;i<data.length;i+=4) {
        if(!cut[i+3] || !source[i+3]) continue;
        const r=source[i],g=source[i+1],b=source[i+2];
        let top=front && front[i+3] || 0;
        if((green || purple) && index===10) {
          const x=Math.abs(i/4%raw.width-561), y=Math.floor(i/4/raw.width);
          if(x<65 && y<603) top=0;
          if(x>68 && y>642 && y>672-(x-68)*.28) top=0;
        }
        const a=source[i+3]*cut[i+3]/65025;
        const f=data[i+3]/255;
        const opacity=f+a*(1-f);
        const mix=a*(1-f+f*top/255)/opacity;
        const light=(r*.3+g*.55+b*.15)/80;
        const cream=purple ? varsity.sleeve(index,i,raw.width,light,true) : green && varsity.sleeve(index,i,raw.width,(soft[i]*.3+soft[i+1]*.55+soft[i+2]*.15)/80);
        for(let k=0;k<3;k++) {
          const shade=light<1 ? rgb[k]*light**(rgb[0]>200 ? .48 : 1) : rgb[k]+(255-rgb[k])*(light-1)/2.18;
          const value=green || purple ? cream[k] : r>b+22 ? source[i+k] : Math.min(255,shade);
          data[i+k]=Math.round(data[i+k]*(1-mix)+value*mix);
        }
        data[i+3]=Math.round(opacity*255);
      }
      const src=folder+'/'+item.id+'-'+id+'.webp';
      await sharp(data,options).webp({quality:93,effort:3}).toFile('public'+src);
      (item.poses.straight.byExpression??={})[id]={src,hasSleeves:true,...(variant.arms?{arms:variant.arms}:{})};
      if(garments.length===1 || n===index%5) {
        const inputs=[arms.backSrc,poses.straight.src,src,arms.frontSrc].filter(Boolean).map(p=>({input:'public'+p}));
        const buf=await sharp('public/itty/straight.webp').resize(raw.width,raw.height).png().toBuffer();
        const image=await sharp(buf).composite(inputs).png().toBuffer();
        samples.push({input:await sharp(image).extract({left:160,top:240,width:800,height:720}).resize(240).png().toBuffer(),left:index%5*240,top:Math.floor(index/5)*216});
      }
    }
  }
  await sharp({create:{width:1200,height:864,channels:3,background:'#444'}}).composite(samples).png().toFile('/tmp/fits.png');
  fs.writeFileSync('app/lab/clothing.json',JSON.stringify(clothing,null,2)+'\n');
}
build();
