const sharp = require('sharp');
const {canvas: {width, height}, poses} = require('./anchors.json');
const fs = require('node:fs');
const path = require('node:path');

// Sweep a lit tube from the locked shoulder to the elbow and behind the head.
// Coordinates are local to each shoulder, positive x pointing outwards.
async function build(pose, anchors) {
  const pixels = Buffer.alloc(width * height * 4);
  for (const sign of [-1, 1]) {
    const anchor = sign < 0 ? anchors.left : anchors.right;
    const points = [[0, 0], [50, -23], [94, -76]];
    for (let i = 1; i <= 24; i++) {
      const t = i / 24, u = 1 - t;
      points.push([94*u*u + 224*u*t + 84*t*t, -76*u*u - 198*u*t - 113*t*t]);
    }
    points.push([-48, -174]);
    for (let y = -200; y <= 26; y++) for (let x = -48; x <= 132; x++) {
      let distance = Infinity, nx, ny, radius;
      for (let i = 1; i < points.length; i++) {
        const [a,b] = points[i-1], dx = points[i][0]-a, dy = points[i][1]-b;
        const t = Math.max(0, Math.min(1, ((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
        const rx = x-a-t*dx, ry = y-b-t*dy;
        const d = Math.hypot(rx,ry);
        if (d >= distance) continue;
        distance = d;
        radius = i === 1 ? 25-2*t : i === 2 ? 23-2*t : 21;
        nx = rx/radius; ny = ry/radius;
      }
      const alpha = Math.min(1, radius + .5 - distance);
      if (alpha <= 0) continue;
      const nz = Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
      const light = Math.max(0, .8*nz-.56*ny-.16*nx*sign);
      const shine = Math.pow(light,22)*Math.min(1,Math.max(0,x/70));
      const shade = (.58+.48*light+.1*(1-nz)**5)*(.82+.18*Math.min(1,Math.max(0,x/55)));
      const index = ((anchor.y+y)*width + anchor.x+sign*x)*4;
      pixels.set([255,191,12].map(v=>Math.min(255,Math.round(v*shade+125*shine))),index);
      pixels[index+3] = Math.round(255*alpha);
    }
  }
  const dir = path.join(__dirname,'../public/itty/expressions',pose,'EXP001-chill');
  fs.mkdirSync(dir,{recursive:true});
  await sharp(pixels,{raw:{width,height,channels:4}}).png().toFile(path.join(dir,'arms-back.png'));
}
Promise.all(Object.entries(poses).map(([pose,anchors])=>build(pose,anchors)));
