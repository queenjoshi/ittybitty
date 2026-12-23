// Cuff centres and angles in the same fitting grid as full-sleeves.
const cuffs = [
  [], [[61,50,-28],[179,50,28]], [[58,95,-28],[184,95,28]],
  [[65,108,-45],[172,121,60]], [[90,113,48],[172,144,30]],
  [[66,67,20],[175,67,-20]], [[66,81,-30],[166,134,35]],
  [[70,140,-30],[172,140,30]], [[72,97,-10],[170,128,25]],
  [[62,106,15],[178,106,-15]], [[102,115,83],[139,115,-83]],
  [[73,129,-35],[175,68,-15]], [[71,111,-30],[169,111,30]],
  [[97,115,65],[143,115,-65]], [[80,147,3],[160,147,-3]],
  [[78,109,-10],[164,109,10]], [[93,106,45],[168,88,10]],
  [[73,75,-25],[167,75,25]], [[55,74,-30],[171,129,24]],
  [[86,100,47],[168,132,-12]]
].map(pair=>pair.map(([x,y,deg])=>[x,y,Math.cos(deg*Math.PI/180),Math.sin(deg*Math.PI/180)]));

function jacketFront(original, width) {
  const data=Buffer.from(original);
  for(let y=0;y<635;y++) {
    const h=Math.max(0,y-544);
    const edge=446-.0033*h*h;
    for(let x=0;x<width;x++) {
      const i=4*(y*width+x);
      if((y>555 && (x<445 || x>676) && data[i]>data[i+1]) || y<505 || x<edge || x>1121-edge) data[i+3]=0;
    }
  }
  return data;
}

function sleeve(index,i,width,light,purple=false) {
  const x=(i/4%width-160)*.3, y=(Math.floor(i/4/width)-240)*.3;
  for(const [cx,cy,c,s] of cuffs[index]) {
    const u=(x-cx)*c+(y-cy)*s;
    const v=(y-cy)*c-(x-cx)*s;
    if(Math.abs(u)>12 || Math.abs(v)>8) continue;
    const d=Math.abs(v+.012*u*u-.6);
    if(d>1.1 && d<4.5) {
      const shade=.55+.45*Math.min(1,light);
      if(purple)return [254*shade,230*shade,204*shade];
      return [15*shade,78*shade,32*shade];
    }
  }
  if(purple)return [78,15,74].map(c=>Math.min(255,c*Math.min(light,1)+Math.max(0,light-1)*47));
  const t=Math.min(1,Math.max(0,light/2.1));
  return [125+130*Math.min(1,1.65*Math.sqrt(t)),80+175*Math.min(1,1.33*Math.sqrt(t)),34+218*Math.sqrt(t)];
}
module.exports={jacketFront,sleeve};
