import {createSurface,path2d} from './drawing.mjs';
// Original vector props in the same 1122 × 1402 space as the character.
export function drawMeme(ctx,id,pose){
  const ink='#211932',gold='#ffcb31',pink='#ff54b3',mint='#50ffd4';
  const path=(shape,fill,stroke=ink,width=9)=>{
    const p=path2d(shape);
    if(fill){ctx.fillStyle=fill;ctx.fill(p)}
    if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(p)}
  };
  const place=(x,y,rotation,scale,draw)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.scale(scale,scale);draw();ctx.restore();
  };
  const star=()=>path('M0 -55 Q6 -7 42 0 Q6 6 0 55 Q-6 6 -42 0 Q-6 -7 0 -55Z',gold);
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  if(id==='deal'){
    const [x,y,angle]={left:[508,409,-.15],straight:[561,408,0],right:[614,409,.15]}[pose];
    place(x,y,angle,1,()=>{
      ctx.fillStyle='#100e1b';
      for(const sign of [-1,1]){
        ctx.save();ctx.scale(sign,1);
        ctx.fillRect(0,-32,145,21);
        ctx.fillRect(12,-12,110,33);
        ctx.fillRect(24,20,86,13);
        ctx.fillRect(36,32,62,10);
        ctx.fillStyle='white';
        for(let j=0;j<3;j++)ctx.fillRect(37+j*13,-20+j*13,13,13);
        ctx.fillRect(76,-20,12,12);
        ctx.restore();
      }
    });
  }
  // Props sit behind arms and the locked pencil silhouette.
  ctx.globalCompositeOperation='destination-over';
  const back=createSurface();
  back.width=1122;back.height=1402;
  const target=ctx;
  ctx=back.getContext('2d');ctx.lineJoin='round';ctx.lineCap='round';
  if(id==='stonks'){
    const chart='M95 1040 L338 740 L540 830 L870 349 L785 320 L1030 190 L1005 470 L938 407 L576 947 L362 851 L146 1095Z';
    path(chart,mint,ink,16);
    path('M145 1004 L346 765 L548 854 L908 330',null,'#ecfff6',12);
    for(let j=0;j<6;j++) path('M'+(150+j*144)+' 1160 v-'+(90+j*65)+' h74 V1160Z','#668dff',ink,8);
  }else if(id==='fine'){
    for(const [x,y,r,s] of [[205,1110,-.2,1.2],[368,1170,.2,.88],[928,1070,.3,1.32],[762,1170,-.22,1]]){
      place(x,y,r,s,()=>{
        path('M0 0 C-192 -8 -91 -209 -124 -282 Q-68 -254 -64 -204 Q-23 -271 -45 -412 Q60 -326 48 -194 Q84 -214 99 -280 C155 -135 146 -1 0 0Z','#ff542e');
        path('M0 -12 Q-94 -33 -61 -151 L-30 -117 Q5 -178 -1 -237 Q100 -88 50 -39 Q30 -12 0 -12Z',gold,null);
      });
    }
  }else if(id==='math'){
    for(const [x,y,r,t] of [[200,300,-.2,'x² + y²'],[896,282,.12,'√π'],[199,872,.13,'Σ n²'],[882,945,-.18,'a = ?'],[270,1130,-.1,'∞'],[898,590,.25,'÷ 0']]){
      place(x,y,r,1,()=>{
        ctx.font='italic bold 86px Georgia';ctx.textAlign='center';
        ctx.strokeStyle=ink;ctx.lineWidth=14;ctx.strokeText(t,0,0);
        ctx.fillStyle='white';ctx.fillText(t,0,0);
      });
    }
  }else if(id==='galaxy'){
    const x={left:457,straight:561,right:664}[pose];
    place(x,300,-.38,1,()=>{
      const g=ctx.createRadialGradient(0,0,30,0,0,275);
      g.addColorStop(0,pink);g.addColorStop(.65,'#7549ee');g.addColorStop(1,'#231343');
      path('M-270 0a270 270 0 1 0 540 0a270 270 0 1 0 -540 0',g);
      for(let j=1;j<=65;j++){
        const a=j*2.4,r=Math.sqrt(j)*32;
        ctx.fillStyle='white';ctx.beginPath();ctx.arc(Math.cos(a)*r,Math.sin(a)*r,2+j%4,0,7);ctx.fill();
      }
      ctx.beginPath();ctx.ellipse(0,0,389,80,0,0,Math.PI*2);
      ctx.strokeStyle=ink;ctx.lineWidth=37;ctx.stroke();ctx.strokeStyle=mint;ctx.lineWidth=20;ctx.stroke();
    });
  }else if(id==='respect'){
    place(832,824,.18,1,()=>{
      for(const [y,colour] of [[47,'#9982ce'],[0,'#fffaf0']]){
        ctx.beginPath();ctx.roundRect(-132,y-132,264,264,32);
        ctx.fillStyle=colour;ctx.fill();ctx.strokeStyle=ink;ctx.lineWidth=14;ctx.stroke();
      }
      ctx.fillStyle=ink;ctx.font='bold 190px monospace';ctx.textAlign='center';ctx.fillText('F',0,65);
    });
  }
  const stars=id==='deal'?[[211,362,1.2],[875,365,1.3],[799,218,.65],[295,807,.68]]:[[177,507,.63],[932,711,.7],[785,1173,.48]];
  for(const [x,y,s] of stars)place(x,y,.1,s,star);
  target.drawImage(back,0,0);target.restore();
}
