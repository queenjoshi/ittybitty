const sharp=require('sharp');
const assert=require('node:assert/strict');
const {canvas,poses}=require('./anchors.json');
const raw={...canvas,channels:4};
async function build(pose,id,name){
  const dir='public/itty/expressions/'+pose+'/'+id+'-reference/';
  require('fs').mkdirSync(dir,{recursive:true});
  const target=poses[pose];
  const base=await sharp('public/itty/'+pose+'.webp').ensureAlpha().raw().toBuffer();
  for(const pass of ['back','front']){
    // Reuse the complete Lab cuffs. Follow the barrel above the locked shoulders.
    const src=await sharp('public/itty/expressions/straight/'+id+'-reference/arms-'+pass+'.png').raw().toBuffer();
    const out=Buffer.alloc(src.length);
    for(let y=0;y<canvas.height;y++){
      for(const side of ['left','right']){
        const left=side==='left';
        // Rotate each Relaxed arm as a rigid unit around its shoulder.
        const angle=(pose==='left'?-1:1)*((pose==='left')===left ? .105 : .19);
        const cos=Math.cos(angle),sin=Math.sin(angle);
        if(y<300||y>650)continue;
        for(let x=left?250:561;x<(left?561:880);x++){
          const rx=x-target[side].x,ry=y-target[side].y;
          const u=poses.straight[side].x+cos*rx+sin*ry;
          const v=poses.straight[side].y-sin*rx+cos*ry;
          const a=Math.floor(u),b=Math.floor(v);
          const fx=u-a,fy=v-b,j=4*(y*canvas.width+x);
          const k=4*(b*canvas.width+a),l=k+4*canvas.width;
          const p=(1-fx)*(1-fy)*src[k+3],q=fx*(1-fy)*src[k+7];
          const r=(1-fx)*fy*src[l+3],s=fx*fy*src[l+7],alpha=p+q+r+s;
          if(alpha<.5)continue;
          out[j+3]=Math.round(alpha);
          for(let c=0;c<3;c++)out[j+c]=Math.round((p*src[k+c]+q*src[k+c+4]+r*src[l+c]+s*src[l+c+4])/alpha);
        }
      }
    }
    if(pass==='front'){
      // The gloves tuck behind the pencil. Keep them separate from arm tinting.
      for(let i=3;i<out.length;i+=4)out[i]=Math.round(out[i]*(255-base[i])/255);
    }else for(const {x,y} of [target.left,target.right])assert(out[4*(y*canvas.width+x)+3]>200);
    await sharp(out,{raw}).png().toFile(dir+name+'-'+pass+'.png');
  }
}
Promise.all([
  build('right','EXP001','chill'),
  build('left','EXP001','chill'),
  build('left','EXP006','relaxed'),
  build('right','EXP006','relaxed'),
]);
