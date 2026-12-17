const sharp=require('sharp'),fs=require('fs');
const {canvas,poses}=require('./anchors.json');
const raw={...canvas,channels:4};
const file='app/lab/expressions.json',entries=require('../'+file);
async function build(){
  for(const pose of Object.keys(poses)){
    const chill=entries[0].poses[pose];
    if(pose==='right')for(const pass of ['front','back'])chill[pass+'Src']='/itty/expressions/right/EXP001-reference/chill-'+pass+'.png';
    for(const index of [2,4])for(const pass of ['front','back']){
      const entry=entries[index].poses[pose],front=pass==='front';
      const path=entry.src.replace('face.png','matched-'+pass+'.png');
      const src=await sharp('public'+entries[index].poses.straight.src.replace('face.png','arms-'+pass+'.png')).raw().toBuffer();
      const out=Buffer.alloc(src.length);
      for(let y=300;y<850;y++)for(let x=150;x<970;x++){
        const left=x<640,side=left?'left':'right',a=poses.straight[side];
        const dx=x-poses[pose][side].x,dy=y-a.y;
        let u=a.x+dx,v=y;
        if(index===2){
          // Keep fists rigid, increasing the reach from shoulder to wrist.
          u=a.x+(front?dx+(left?25:-25):dx/1.23);
          v=front?y+14:a.y+dy/1.23;
        }else if(left){
          // Extend the folded elbow below the chin without shifting the glove.
          const t=Math.max(0,Math.min(1,dy/123));
          u+=24*t;
          v-=32*t;
        }else{
          u=a.x+(front?dx-10:dx/1.28);
          v=front?y-22:a.y+dy/1.28;
        }
        if(left !== (u<630))continue;
        const i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j,k=4*(j*raw.width+i),l=k+4*raw.width;
        const dest=4*(y*raw.width+x);
        for(let c=0;c<4;c++)out[dest+c]=Math.round((1-fy)*((1-fx)*src[k+c]+fx*src[k+c+4])+fy*((1-fx)*src[l+c]+fx*src[l+c+4]));
      }
      await sharp(out,{raw}).png().toFile('public'+path);
      entry[pass+'Src']=path;
    }
  }
  fs.writeFileSync(file,JSON.stringify(entries,null,2)+'\n');
}
build();
