import {createSurface,path2d} from './drawing.mjs';
import {drawInsetRim} from './face-relief';
import {eyePlacements} from './eye-effects';
import {drawFaceRelief, smoothstep} from './face-relief';

// Width, separation, smile curvature, tilt, and interior detail.
const presets = [
  [53, 16, 17, 0, 'teeth'], [66, 24, 22, 0, 'teeth'], [44, 5, 10, -.18, 'closed'],
  [33, 3, 1, 0, 'closed'], [61, 36, 20, 0, 'laugh'], [51, 17, 15, -.14, 'teeth'],
  [47, 4, 17, 0, 'closed'], [40, 32, 0, 0, 'laugh'], [25, 34, -1, 0, 'open'],
  [24, 10, -6, 0, 'pout'], [44, 7, 7, -.09, 'closed'], [65, 40, 14, 0, 'laugh'],
  [51, 18, -9, -.12, 'clenched'], [38, 5, -2, 0, 'closed'],
  [40, 7, 8, .06, 'closed'], [43, 16, -14, 0, 'clenched'],
  [37, 9, -5, .17, 'closed'], [53, 19, 17, -.19, 'teeth'],
  [41, 7, -16, 0, 'closed'], [49, 16, 5, 0, 'glitch'],
  [61, 25, 16, 0, 'gold'], [61, 25, 16, 0, 'diamond'],
  [61, 25, 16, 0, 'silver'], [61, 25, 16, 0, 'rainbow'],
  [38, 13, 5, 0, 'pink gum'], [38, 13, 5, 0, 'blue gum'],
  [57, 30, 16, 0, 'fangs'], [57, 22, 0, 0, 'robot'],
  [58, 20, 13, 0, 'neon'], [51, 23, 10, -.06, 'tongue'],
];

const grills = {
  gold: ['#fff8b6', '#b4701b', '#ffe294'],
  diamond: ['#ffffff', '#86b6ce', '#f1faff'],
  silver: ['#f5faff', '#667389', '#cddcec'],
  rainbow: ['#ffa8be', '#bc9df9', '#a4f5dc'],
};

function mouthShape(w, opening, curve) {
  const path = path2d();
  path.moveTo(-w, 0);
  path.bezierCurveTo(-w * .58, curve - opening, w * .58, curve - opening, w, 0);
  path.bezierCurveTo(w * .62, curve + opening, -w * .62, curve + opening, -w, 0);
  path.closePath();
  return path;
}

function oval(context, x, y, w, h, fill) {
  context.beginPath();
  context.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
}

function drawTeeth(context, width, opening, curve, kind) {
  const style = grills[kind] ?? ['#fffaf0', '#fffefb', '#cab4ab'];
  const top = curve - opening;
  const enamel = context.createLinearGradient(0, top, 0, top + opening);
  style.forEach((colour, i) => enamel.addColorStop(i / 2, colour));
  context.fillStyle = enamel;
  context.beginPath();
  context.moveTo(-width, top - opening);
  context.lineTo(width, top - opening);
  context.lineTo(width, -1);
  context.quadraticCurveTo(0, curve + (kind === 'clenched' ? 6 : opening * .12), -width, -1);
  context.closePath();
  context.fill();
  if (!grills[kind] && kind !== 'clenched') return;
  context.strokeStyle = '#49292c59';
  context.lineWidth = 1.4;
  for (let x = -width + 10; x < width; x += 12) {
    context.beginPath();
    context.moveTo(x, -opening);
    context.lineTo(x + 1, curve + 2);
    context.stroke();
    if (kind === 'diamond' && x % 5) oval(context, x + 5, 0, 2, 2, '#ffffff');
  }
}

export function drawMouth(canvas, pose, index) {
  const [w, opening, curve, tilt, kind] = presets[index];
  const {x, y, angle} = eyePlacements[pose];
  const context = canvas.getContext('2d');
  const outline = mouthShape(w, opening, curve);
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.translate(x, y);
  context.rotate(angle);
  context.translate(0, 70);
  context.rotate(tilt);
  if (pose !== 'straight') context.scale(.95, 1);

  drawInsetRim(context, outline, 5);

  context.save();
  context.shadowBlur = 5;
  context.shadowOffsetY = 2;
  context.shadowColor = '#00000059';
  context.fillStyle = kind === 'pout' ? '#91394d' : '#321521';
  context.fill(outline);
  context.strokeStyle = kind === 'neon' ? '#ff70e9' : '#201b20';
  context.lineWidth = kind === 'neon' ? 3 : 2;
  context.stroke(outline);
  context.restore();

  context.save();
  context.clip(outline);
  if (['laugh', 'open', 'neon', 'fangs'].includes(kind)) {
    oval(context, 3, curve + opening * .7, w * .53, opening * .41, '#d4556a');
  }
  if (grills[kind] || ['teeth', 'laugh', 'clenched', 'fangs'].includes(kind)) {
    drawTeeth(context, w, opening, curve, kind);
  }
  if (kind === 'fangs') {
    context.fillStyle = '#fff7e6';
    for (const side of [-1, 1]) {
      context.beginPath();
      context.moveTo(side * 28, -5);
      context.lineTo(side * 17, -2);
      context.lineTo(side * 24, 24);
      context.closePath();
      context.fill();
    }
  }
  if (kind === 'robot' || kind === 'glitch') {
    for (let column = -4; column <= 4; column++) {
      context.fillStyle = column % 2 ? '#70ead4' : '#e780ae';
      context.fillRect(column * 10 - 3, curve - 3, 7, 7 + Math.abs(column % 3) * 2);
    }
  }
  context.restore();

  if (kind.endsWith('gum')) {
    const bubble = context.createRadialGradient(-11, -18, 3, 0, -4, 35);
    const pink = kind.startsWith('pink');
    bubble.addColorStop(0, '#fffafc');
    bubble.addColorStop(.40, pink ? '#ff9bce' : '#a0eaff');
    bubble.addColorStop(.86, pink ? '#d6519c' : '#3d9de8');
    bubble.addColorStop(1, pink ? '#a43773' : '#256eab');
    oval(context, 0, -4, 33, 32, bubble);
  }
  if (kind === 'tongue') {
    oval(context, 3, 20, 23, 25, '#752737');
    oval(context, 3, 18, 21, 24, '#ef7991');
    context.strokeStyle = '#b94f69';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(4, 8);
    context.quadraticCurveTo(0, 17, 3, 27);
    context.stroke();
  }
  context.restore();
}


const suppliedMouths = {
  'hype-mouth': 'M 512 481 C 529 488 550 494 567 493 C 585 492 603 488 617 479 C 615 512 597 558 566 560 C 537 560 518 534 512 481 Z',
  'natural-smile-mouth': 'M 505 512 C 519 523 542 529 563 529 C 587 529 609 523 624 511 C 612 530 596 559 564 559 C 538 558 519 539 505 512 Z',
};

// The dark bevel around the source smile still contains yellow paint.
// Identify it by chroma as well as tone so dark amber edge pixels cannot
// reappear on a black or cool-coloured barrel.
function mouthPaint(red, green, blue) {
  return smoothstep(11, 34, green - blue) *
    smoothstep(22, 60, red - blue) *
    smoothstep(.30, .43, green / Math.max(1, red));
}

export function drawSuppliedMouth(context, source, clip) {
  const outline = path2d(suppliedMouths[clip]);
  const tall = clip === 'hype-mouth';
  drawFaceRelief(context, source, outline, tall ? [494, 473, 141, 100] : [494, 499, 141, 73],
    tall ? [470, 574] : [498, 574], 6, mouthPaint);

  drawInsetRim(context, outline, 6);

  const x = 502;
  const y = tall ? 477 : 509;
  const sprite = createSurface();
  sprite.width = 125;
  sprite.height = tall ? 86 : 52;
  const layer = sprite.getContext('2d', {willReadFrequently: true});
  layer.translate(-x, -y);
  layer.clip(outline);
  layer.drawImage(source, 0, 0);
  const frame = layer.getImageData(0, 0, sprite.width, sprite.height);
  for (let i = 0; i < frame.data.length; i += 4) {
    const red = frame.data[i];
    const green = frame.data[i + 1];
    const blue = frame.data[i + 2];
    const spill = mouthPaint(red, green, blue);
    if (!spill) continue;
    // Decontaminate mixed pixels before compositing their remaining coverage.
    // White teeth and the red tongue fail the paint test and keep their RGB.
    const neutral = .22 * red + .70 * green + .08 * blue;
    const amount = smoothstep(0, .32, spill);
    frame.data[i] += (neutral - red) * amount;
    frame.data[i + 1] += (neutral - green) * amount;
    frame.data[i + 2] += (neutral - blue) * amount;
    frame.data[i + 3] *= 1 - spill;
  }
  layer.putImageData(frame, 0, 0);

  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(sprite, x, y);
  context.restore();
}
