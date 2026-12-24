import {path2d} from './drawing.mjs';
// Master canvas coordinates. Follow the curved barrel independently of the gesture.
export function drawTealHoodie(ctx,pose) {
  const tilt=pose==='left'?1:pose==='right'?-1:0;
  ctx.save();
  ctx.translate(562-24*tilt,570);
  ctx.transform(1,-.105*tilt,.043*tilt,1,0,0);
  ctx.lineJoin=ctx.lineCap='round';
  function gradient(x,y,w,h,colors) {
    const g=ctx.createLinearGradient(x,y,x+w,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function paint(d,fill,line,width=1) {
    const path=path2d(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(path);}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(path);}
  }
  const ivory=gradient(-87,0,174,0,['#938686','#f7edeb','#fffafa','#f9efec','#a39190']);
  paint('M-103 -56 Q0 113 103 -56 L113 437 Q0 466 -113 437 Z',ivory);
  paint('M-89 -19 Q0 103 89 -19 M-86 428 Q0 441 86 428',null,'#cdbeb8',2);
  for(const y of [328,372,401]){
    paint('M-75 '+y+' q58 26 126 2 q-58 36 -126 -2',gradient(0,y,0,29,['#99736a00','#bb9e9526','#ffffffbb']));
  }
  for(const side of [-1,1]){
    ctx.save();
    ctx.scale(side,1);
    const fabric=gradient(43,0,99,0,side<0?
      ['#006473','#009ca6','#00bac1','#00afb6','#007481']:
      ['#005c68','#009aa5','#00949f','#007a85','#004653']);
    const hem='M60 430 Q104 427 134 406 L135 446 Q132 469 68 482Z';
    paint(hem,gradient(65,0,72,0,['#006371','#009fa7','#005963']),'#004451',2);
    const panel='M111 -125 Q69 -99 53 -15 C30 103 39 324 64 444 Q115 440 137 410 C153 354 116 275 132 133 Q103 91 108 -31 Q121 -77 147 -112Z';
    ctx.shadowColor='#30171470';ctx.shadowBlur=10;ctx.shadowOffsetY=5;
    paint(panel,fabric);
    ctx.shadowColor='transparent';ctx.shadowOffsetY=0;
    if(side===1){
      paint('M50 290 L100 282 Q106 347 138 377 L136 405 Q108 432 61 435Z',gradient(59,280,61,146,['#00a5ac','#007f8e','#005466']),'#006771',3);
      paint('M94 288 Q102 349 135 383 M55 294 L95 288',null,'#48c2c783',2);
    }
    paint('M67 435 Q116 431 135 407 M110 -48 Q99 82 131 131',null,'#005866',5);
    paint('M68 431 Q116 427 134 403 M106 -42 Q94 82 127 131',null,'#39bec3',2);
    paint('M56 -13 C32 88 43 320 69 475',null,'#005461',8);
    paint('M59 -13 C35 88 46 320 72 475',null,'#20bac2',3);
    paint('M108 -136 Q139 -135 147 -112 Q79 -75 52 0 Q72 -89 108 -94Z','#003d46');
    paint('M147 -112 C116 -100 64 -82 50 10',null,'#005463',19);
    paint('M147 -116 C116 -104 64 -86 50 6',null,gradient(50,0,91,-110,['#006c78','#00c4c9','#008b96']),14);
    ctx.shadowColor='#002733bb';ctx.shadowBlur=5;ctx.shadowOffsetY=4;
    paint('M64 -4 C73 44 61 105 79 163',null,'#aaa4a3',7);
    ctx.shadowColor='transparent';
    paint('M63 -4 C72 44 60 105 78 163',null,'#fffaf6',4);
    paint('M73 141 l6 22',null,'#ccc9c5',7);
    paint('M71 142 l5 19',null,'white',2);
    ctx.restore();
  }
  ctx.restore();
}
