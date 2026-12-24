const sharp=require('sharp');
const {canvas:{width,height},poses}=require('./anchors.json');
const {projectOutfit}=require('../app/lab/pose-outfit.mjs');

async function build(name,hem){
  const {data,info}=await sharp('artwork/originals/'+name+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==1408 || info.height!==1760)throw Error('Unexpected white dress reference size');
  const path='M560 670 C620 763 789 763 845 666 L851 682 Q840 733 847 794 '+hem+' L563 793 Q574 735 558 683Z';
  const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1408" height="1760"><path fill="white" d="${path}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
  // Replace glove occlusion at each hip with the adjacent fabric below it.
  for(let i=0;i<mask.length;i++){
    const x=i%info.width,y=Math.floor(i/info.width);
    if(mask[i] && y>=790 && y<=1010){
      const blend=Math.max(0,Math.min(1,(y-790)/40,(1010-y)/38,Math.max(616-x,x-785)/25));
      const sample=4*((995+Math.floor((y-790)*.78))*info.width+x);
      for(let c=0;c<3;c++)data[i*4+c]=Math.round(data[i*4+c]*(1-blend)+data[sample+c]*blend);
    }
    data[i*4+3]=mask[i];
  }
  const raw={width,height,channels:4};
  const base=await sharp(data,{raw:info}).resize(width+74,height,{fit:'fill'}).extract({left:39,top:0,width,height}).raw().toBuffer();
  for(const pose of Object.keys(poses)){
    const pixels=pose==='straight'?base:Buffer.alloc(base.length);
    if(pixels!==base)projectOutfit(base,pixels,width,height,pose,true);
    await sharp(pixels,{raw}).png().toFile('public/itty/clothing/'+pose+'/'+name+'.png');
  }
}
build('white-dress','L853 1319 Q711 1309 568 1321');
build('white-flare',[
  'L848 915 C877 1025 949 1225 1009 1316',
  'Q970 1351 906 1356 Q887 1370 850 1369 L849 1321',
  'C805 1317 784 1344 737 1327 Q688 1312 651 1330',
  'C626 1339 594 1319 571 1319 L572 1372',
  'Q516 1364 489 1346 Q438 1338 410 1310',
  'C472 1225 516 1080 560 951'
].join(' '));
