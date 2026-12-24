import {createSurface,path2d} from './drawing.mjs';
// These paths follow the painted barrel between the ferrule and the wood.
// The source image supplies the side edges, texture and transparency.
export const barrelPaths = {
  left: 'M 377 327 C 391 299 447 279 490 272 C 529 265 569 262 599 267 L 620 328 L 685 650 L 686 1020 L 653 1120 L 636 1120 Q 628 1128 625 1127 C 621 1127 622 1092 608 1101 C 595 1107 586 1118 575 1110 C 559 1099 551 1082 539 1084 C 526 1086 513 1100 505 1102 C 495 1104 485 1080 473 1078 C 462 1075 453 1089 448 1098 L 418 1109 L 346 385 Z',
  straight: 'M 447 320 C 455 292 503 276 542 273 C 589 272 649 280 674 313 L 697 353 L 705 1048 L 682 1110 L 675 1110 Q 670 1127 660 1128 C 655 1126 653 1098 644 1100 C 632 1101 618 1117 607 1113 C 591 1107 578 1084 566 1085 C 551 1085 536 1101 526 1102 C 515 1103 500 1078 491 1078 C 481 1077 472 1092 468 1101 L 446 1102 L 424 1053 L 425 353 Z',
  right: 'M 520 284 C 533 257 572 263 606 269 C 654 275 712 295 739 326 L 761 361 L 704 1061 L 684 1108 L 676 1106 Q 673 1104 669 1095 C 662 1082 654 1075 647 1078 C 634 1081 625 1103 616 1103 C 604 1102 589 1083 579 1085 C 562 1085 550 1114 538 1115 C 526 1113 518 1099 507 1102 C 496 1101 493 1127 486 1128 Q 477 1127 471 1112 L 446 1120 L 431 860 L 445 543 L 501 320 Z',
};

export const polkaPink = [255, 55, 157];
export const palette = {
  yellow: [255, 194, 0],
  'neon-blue': [0, 202, 255],
  'neon-pink': [255, 10, 150],
  'neon-green': [45, 255, 0],
  pink: [255, 124, 177],
  'polka-pink': polkaPink,
  sky: [0, 189, 255],
  blue: [39, 125, 255],
  'dark-blue': [19, 47, 112],
  red: [255, 39, 39],
  purple: [167, 64, 255],
  orange: [255, 121, 13],
  green: [51, 255, 56],
  'dark-green': [9, 85, 54],
  black: [48, 48, 48],
  white: [245, 245, 245],
  'neon-cyan': [13, 255, 235],
  'neon-lime': [163, 255, 2],
  'neon-magenta': [255, 2, 234],
  'neon-orange': [255, 67, 2],
  'neon-purple': [157, 2, 255],
  'neon-yellow': [252, 255, 2],
};

// BDY002 and BDY003 follow the three master silhouettes. Interpolate the measured
// centre and width at regular intervals, extending past the last full barrel row.
const barrelProfiles = {
  straight: [[561,219],[561,221],[562,224],[564,226],[566,229],[568,226]],
  left: [[500,218],[510,218],[519.5,219],[527,218],[534.5,217],[540.5,215],[546,214],[549.5,213],[552.5,211],[553,210],[553.5,209],[552,208],[550.5,207],[547.5,207],[544,206]],
  right: [[621,218],[611,218],[601.5,219],[594,218],[586.5,217],[580.5,215],[575,214],[571.5,213],[568.5,211],[568,210],[567.5,209],[569,208],[570.5,207],[573.5,207],[577,206]],
};
function barrelRow(pose,y) {
  const rows=barrelProfiles[pose];
  const t=(y-350)/(pose==='straight'?140:50);
  const i=Math.min(rows.length-2,Math.max(0,Math.floor(t)));
  const [x,w]=rows[i], [nextX,nextW]=rows[i+1];
  return [x+(nextX-x)*(t-i),w+(nextW-w)*(t-i)];
}

// The pale outer bands narrow as they wrap around the barrel.
function paleBand(u,pose) {
  if (pose==='left') {
    // Narrow highlight at the left rim, then two wide cyan bands.
    const edge=Math.max(Math.min(u-.046,.091-u),Math.min(u-.269,.49-u),
      Math.min(u-.737,.902-u));
    return Math.max(0,Math.min(1,edge*145+.5));
  }
  if (pose==='right') {
    // Tilt Right has a broader centre stripe and a narrow pale right rim.
    const edge=Math.max(Math.min(u-.134,.303-u),Math.min(u-.532,.739-u),
      Math.min(u-.919,.986-u));
    return Math.max(0,Math.min(1,edge*165+.5));
  }
  const edge=Math.max(Math.min(u-.058,.171-u),Math.min(u-.378,.577-u),
    Math.min(u-.807,.918-u));
  return Math.max(0,Math.min(1,edge*180+.5));
}
const paleSky=[159,229,255];
const tiltedSky=[0,181,255], tiltedCyan=[168,244,255];

// BDY002: pairs of dots alternate with a central dot and two foreshortened
// edge dots. Local tilt follows the barrel tangent of each master.
function dotCoverage(u,y,width,slope) {
  const dy=y-329+slope*(u-.5)*width;
  const row=Math.round(dy/76);
  if(row<0 || row>10)return 0;
  const distance=Math.abs(u-.5);
  const centre=row%2===0 ? .276 : distance>.29 ? .465 : 0;
  const radius=centre===0 ? .115 : centre>.4 ? .045 : .103;
  const dx=(distance-centre)/radius;
  const v=(dy-row*76)/26.5;
  return Math.max(0,Math.min(1,.5+(1-Math.hypot(dx,v))*radius*width));
}
const dotWhite=[255,250,254];

export function paintBody(canvas, pose, colour) {
  const paint = palette[colour];
  if (!paint || colour==='yellow') return; // Yellow is the original master.

  const mask = createSurface();
  mask.width = canvas.width;
  mask.height = canvas.height;
  const maskContext = mask.getContext('2d');
  const barrel = path2d(barrelPaths[pose]);
  maskContext.fill(barrel);
  const coverage = maskContext.getImageData(0, 0, canvas.width, canvas.height).data;

  // The wood boundary is a shaded bevel, not a hard colour transition.
  // Inspect a narrow apron to pick up old yellow paint in its antialias.
  maskContext.lineWidth = 14;
  maskContext.lineJoin = 'round';
  maskContext.stroke(barrel);
  const extended = maskContext.getImageData(0, 0, canvas.width, canvas.height).data;

  const context = canvas.getContext('2d');
  const body = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = body.data;

  for (let y = 255; y < 1140; y++) {
    const start = y * canvas.width * 4;
    const polka=colour==='polka-pink';
    const profile=colour==='sky'||polka ? barrelRow(pose,y) : null;
    const slope=polka ? (barrelRow(pose,y+24)[0]-barrelRow(pose,y-24)[0])/48 : 0;
    for (let offset = start; offset < start + canvas.width * 4; offset += 4) {
      if (!pixels[offset + 3] || !extended[offset + 3]) continue;

      const red = pixels[offset];
      const green = pixels[offset + 1];
      const blue = pixels[offset + 2];
      let amount = coverage[offset + 3] / 255;

      if (y >= 1065) {
        // Wood rapidly becomes less saturated than the yellow paint. Retain
        // its colour while removing yellow from the narrow transition.
        const wood = Math.max(0, Math.min(1, (blue / Math.max(1, green) - .28) / .25));
        if (amount < 1) {
          const pigment = blue < green * .32 && green > blue + 28;
          if (pigment) amount = Math.max(amount, extended[offset + 3] / 255);
        }
        // Leave the broad, bright specular bands alone inside the core mask.
        if (wood > 0 && amount < 1) amount *= 1 - wood;
      }
      if (!amount) continue;

      const u=profile ? .5+((offset-start)/4+.5-profile[0])/profile[1] : 0;
      const dot=polka ? dotCoverage(u,y,profile[1],slope) : 0;
      const stripe=colour==='sky';
      const pale=stripe ? paleBand(u,pose) : 0;
      const tiltedStripe=stripe && (pose==='left' || pose==='right');
      const dark=tiltedStripe ? tiltedSky : paint;
      const light=tiltedStripe ? tiltedCyan : paleSky;
      const highlight = Math.min(.95, blue / 255)*(tiltedStripe ? .23 : stripe ? .48 : 1);
      const shade = (red + green) / 448 * (1 - highlight);
      for (let channel = 0; channel < 3; channel++) {
        const pigment=dark[channel]+pale*(light[channel]-dark[channel]);
        const baseTint = Math.min(255, pigment * shade + red * highlight);
        const tinted = dot ? baseTint + dot*(dotWhite[channel]*(.88+.12*(shade+highlight))-baseTint) : baseTint;
        pixels[offset + channel] += (tinted - pixels[offset + channel]) * amount;
      }
    }
  }

  context.putImageData(body, 0, 0);
}
