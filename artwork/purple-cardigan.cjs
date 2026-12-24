const cleanKnit=require('./cardigan-mask.cjs');
const sharp=require('sharp');
const {canvas}=require('./anchors.json');
async function extract(){
 const data=await sharp('artwork/originals/clothing/straight/CLT008-purple.png').ensureAlpha().raw().toBuffer();
 const source=Buffer.from(data);
 const front=Buffer.alloc(data.length);
 for(let y=390;y<920;y++)for(let x=298;x<813;x++){
   const i=4*(y*canvas.width+x);
   const r=data[i],g=data[i+1],b=data[i+2];
   if(y>=470 && y<511 && ((x>=442 && x<=447)||(x>=666 && x<=674)))data[i+3]=0;
   const neck=y<622 && x>=446 && x<=668 &&
     y<510+Math.pow(Math.max(0,1-Math.abs(x-557)/113),1.4)*115;
   const outer=x<425 || x>690 || y<510 || y>906;
   const hem=y>909 && (x<537 || x>588 || y>917);
   if((neck && (y<510 || (r>b+58 && g>b+25))) ||
     (hem && r>b+60 && g>b+25) || (outer && r<15 && b<16 && !(y>856 && y<911 && x>421 && x<692)))data[i+3]=0;
   if(y<510 || (y<636 && (x<436-.0022*Math.max(0,y-520)**2 || x>676+.0022*Math.max(0,y-520)**2)))continue;
   data.copy(front,i,i,i+4);
   if(y>601 && y<636 && (x<407 || x>706))front[i+3]=0;
 }
 // Preserve dark knit stitches inside the silhouette.
 for(const layer of [data,front]){
   for(let y=390;y<919;y++)for(let x=302;x<810;x++){
     const i=(y*canvas.width+x)*4;
     if(!layer[i+3] && layer[i-4*3+3] && layer[i+4*3+3] && layer[i+4*canvas.width+3])layer[i+3]=255;
   }
 }
 // The photograph has black shadows within the knit. Keep dark pixels
 // enclosed by opaque stitches, but leave the elbow openings clear.
 const rear=Buffer.alloc(data.length);
 const at=(x,y)=>4*(y*canvas.width+x);
 for(let y=390;y<636;y++){
   let last=-1;
   for(let x=298;x<813;x++){
     const i=at(x,y);
     if(y>=510 && y<521 && data[i]<15 && data[i+2]<16)data[i+3]=0;
     if(!data[i+3])continue;
     if(last>=0 && x-last<=10)
       for(let k=last+1;k<x;k++)data[at(k,y)+3]=255;
     last=x;
   }
 }
 // Clip the last background row below the ribbed hem.
 for(let x=298;x<813;x++){
   const end=916-Math.floor(8*((x-560)/135)**2);
   for(let y=end;y<920;y++)data[at(x,y)+3]=0;
 }
 await cleanKnit(data,source,{...canvas,top:390,hem:920,dx:0,n:1});
 // Composite the inner cuffs behind the barrel. Overlap the original
 // ribbing by whole pixels to cover the wider spacing on tilted bases.
 for(let y=390;y<481;y++){
   for(const [start,end,offset] of [[419,446,9],[669,697,-9]]){
     for(let x=start;x<end;x++){
       const i=at(x,y);
       if(!data[i+3])continue;
       data.copy(rear,i,i,i+4);
       data[i+3]=0;
     }
     const dir=Math.sign(offset);
     const seam=dir>0?start:end-1;
     // Overlap the front pass before projection to prevent an interpolation seam.
     for(let k=1;k<=4;k++){
       const i=at(seam-dir*k,y);
       data.copy(rear,i,i,i+4);
     }
     // Continue the ribbing behind the barrel without duplicating its yellow edge.
     const edge=dir>0?end-1:start;
     for(let k=-3;k<13;k++){
       const i=at(edge-dir*(5+Math.floor((k+3)/6)),y),j=at(edge+dir*k,y);
       if(rear[i+3])rear.copy(rear,j,i,i+4);
     }
   }
 }
 for(const [name,buf] of [['chill',data],['cuffs',rear],['front',front]])
   await sharp(buf,{raw:{...canvas,channels:4}}).extract({left:298,top:390,width:515,height:530}).extend({left:298,top:390,right:309,bottom:482,background:'#00000000'}).png().toFile('public/itty/clothing/straight/CLT008-purple-'+name+'.png');
}
extract();
