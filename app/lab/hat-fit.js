export function positionHat(ctx, pose, id, expression, image) {
  const lift = id==='jester-gold' ? -10 : id==='ski' ? (['EXP001','EXP006'].includes(expression) ? 31 : 60)
    : ['navy','viking'].includes(id) ? 50 : 0;
  ctx.save();
  const [x,angle] = {left:[477,-23],straight:[561,-11],right:[644,0]}[pose];
  if(id==='christmas'){
    // The fur band is level and centred left of the hanging pompom.
    ctx.translate(x,240);
    ctx.rotate((angle+11)*Math.PI/180);
    if(image)ctx.drawImage(image,-561,-240);
    else ctx.clearRect(-200,-360,400,310);
    ctx.restore();
    return;
  }
  const offset = id==='jester-gold' ? -4 : id==='royal-blue' ? -9
    : pose==='straight' ? 0 : ({navy:5, viking:5, camo:7}[id] ?? 0);
  ctx.translate(x + offset,245);
  ctx.rotate(angle*Math.PI/180);
  ctx.translate(-640,-245-lift);
  if (image) {
    ctx.drawImage(image,0,0);
  } else {
    // Hide the eraser inside the crown on the working canvas only.
    const edge = {'jester-gold':252, ski:315, baseball:174, 'royal-blue':174, navy:268}[id] ?? 229;
    ctx.translate(640,edge);
    ctx.rotate(.19);
    ctx.clearRect(-350,-550,700,550);
  }
  ctx.restore();
}
