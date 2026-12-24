// Lower clip contours in the supplied right-facing reference canvases.
// Transparent source edges provide the outer silhouette.
const contours = {
  'jester-gold':'M380 334H505L515 286L525 290C526 271 550 266 581 265C630 265 687 282 718 301Q739 314 735 332L752 316L765 337H930',
  jester:'M380 330H510L521 268Q555 211 749 286L764 330H930',
  navy:'M430 411H501L506 354Q522 324 606 331Q720 346 732 387L735 412H810',
  'royal-blue':'M470 258H800',
  baseball:'M460 228L530 212Q552 175 635 232Q690 267 734 222L760 242L772 260H820',
  viking:'M390 455L479 500H497L503 413L516 346Q579 313 627 365Q675 338 724 380L716 443L691 539H900',
  camo:'M435 528H472L486 348L514 332L526 284Q558 271 685 302Q725 314 742 335L735 423L717 530H850',
  fire:'M445 320H518L528 257Q572 222 745 294L732 359H850',
  ski:'M436 684L436 604L464 588L455 550L451 540L430 448L430 160H800V664L690 686Q673 735 469 683Z'
};

const sharp=require('sharp');
async function build(){
  for(const [id,contour] of Object.entries(contours)){
    if(process.argv[2] && id!==process.argv[2])continue;
    const holes=id==='ski' ? [[550,454],[662,478]].map(([x,y])=>
      `<ellipse cx="${x}" cy="${y}" rx="44" ry="33" transform="rotate(11 ${x} ${y})" fill="black"/>`).join('') : '';
    const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1122" height="1402">
      <path fill="white" d="${contour}${id==='ski'?'':'V0H380Z'}"/>${holes}</svg>`);
    const alpha=await sharp(mask).flatten({background:'black'}).greyscale().raw().toBuffer();
    const file='ref-'+id+'.png';
    const {data,info}=await sharp('artwork/originals/headwear/'+file).raw().toBuffer({resolveWithObject:true});
    if(info.width!==1122 || info.height!==1402 || info.channels!==4)throw Error(file);
    for(let i=0;i<alpha.length;i++)data[i*4+3]=Math.round(data[i*4+3]*alpha[i]/255);
    // Follow the curved blue brim without retaining the gold ferrule.
    if(id==='royal-blue')for(let x=520;x<765;x++){
      let belowBrim=false;
      for(let y=x<535?217:194;y<258;y++){
        const i=4*(y*info.width+x);
        if(data[i+3] && data[i+2]<=data[i]+6)belowBrim=true;
        if(belowBrim)data[i+3]=0;
      }
    }
    if(id==='royal-blue'){
      // Opaque underside inside the rolled brim, with a soft outer edge.
      for(let x=495;x<=541;x++){
        const end=223-0.011*(x-495)**2;
        for(let y=198;y<end;y++){
          const i=4*(1122*y+x);
          if(data[i+2]>data[i] && data[i+3]>0)data[i+3]=255;
        }
      }
    }
    await sharp(data,{raw:info}).png().toFile('public/itty/headwear/'+file);
  }
}
build();
