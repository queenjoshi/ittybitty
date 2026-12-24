import {createSurface,path2d} from './drawing.mjs';
import {barrelPaths} from './body-colour';
import {materials, erasers} from './finish-profiles';
import {drawPattern} from './pattern-effects';
import {drawBand} from './band-effects';
import {drawEyebrows} from './eyebrow-effects';
import {drawMouth} from './mouth-effects';

// Coordinates trace the rubber-to-metal seam on the three original images.
const eraserSeams = {
  left: [[340, 181], [350, 193], [355, 190], [365, 181], [375, 172], [390, 162], [410, 153],
    [435, 144], [460, 137], [485, 134], [510, 132], [530, 134], [545, 136], [555, 140],
    [565, 145], [573, 152], [577, 149]],
  straight: [[445, 171], [450, 170], [460, 163], [470, 157], [480, 151], [500, 146],
    [520, 142], [540, 139], [560, 139], [580, 139], [600, 141], [620, 145],
    [640, 152], [650, 156], [660, 162], [670, 169], [677, 172], [682, 166]],
  right: [[548, 150], [555, 147], [565, 142], [580, 137], [595, 133], [615, 132],
    [635, 133], [655, 136], [680, 141], [705, 150], [725, 158], [740, 167],
    [750, 175], [760, 185], [766, 191], [772, 193], [780, 182]],
};

const eraserPaths = Object.fromEntries(Object.entries(eraserSeams).map(([pose, points]) => {
  const start = points[0][0];
  const end = points.at(-1)[0];
  return [pose, `M ${start} 0 H ${end} L ${[...points].reverse().map(point => point.join(' ')).join(' L ')} Z`];
}));

// Paint in surface coordinates so the texture bends with each pose.
const centerline = {
  left: [465, 580, 545],
  straight: [551, 563, 567],
  right: [655, 540, 577],
};

function maskFor(canvas, path) {
  const mask = createSurface();
  mask.width = canvas.width;
  mask.height = canvas.height;
  const context = mask.getContext('2d');
  context.fill(path2d(path));
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
}

function grain(x, y) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function surface(style, x, y) {
  const ripple = Math.sin(x * .051 + Math.sin(y * .019) * 1.9);
  const bands = Math.sin(x * .081 + y * .008);
  const noise = grain(x, y) - .5;
  const cellX = Math.floor((x + (Math.floor(y / 36) % 2) * 19) / 38);
  const cellY = Math.floor(y / 36);
  const facet = grain(cellX * 2 + Number((x + y) % 38 < 19), cellY) - .5;
  const vein = Math.abs(Math.sin(x * .032 + y * .019 + ripple * 1.9));
  const cloud = Math.sin(x * .025 + Math.sin(y * .014) * 2) * Math.cos(y * .031);
  const star = noise > .488 ? .7 : 0;
  switch (style) {
    case 'matte': return .04 * bands + noise * .025;
    case 'satin': return .11 * bands + .06 * ripple;
    case 'lacquer': return .18 * bands + .17 * Math.pow(Math.max(0, ripple), 10);
    case 'soft': return noise * .06 - .08 * Math.abs(ripple);
    case 'ceramic': return .13 * ripple;
    case 'porcelain': return .07 * ripple + noise * .035;
    case 'enamel': return .16 * bands + .09 * ripple;
    case 'frost': return noise * .23 + .09 * cloud;
    case 'velvet': return noise * .23 + .26 * Math.sin(x * .11 + y * .004);
    case 'metal': return .30 * bands + .16 * Math.sin(x * .17);
    case 'brushed': return .22 * bands + (grain(0, y) - .5) * .29 + .04 * noise;
    case 'chrome': return .30 * Math.tanh(bands * 7) + .23 * ripple;
    case 'liquid': return .36 * Math.tanh(ripple * 4) + .18 * bands;
    case 'facet': return facet * .54 + .08 * bands;
    case 'opal': return .18 * cloud + star * .35;
    case 'jade': return .18 * cloud - (vein < .08 ? .14 : 0);
    case 'onyx': return .12 * ripple + (vein < .085 ? .33 : 0);
    case 'pearl': return .10 * bands + .05 * cloud;
    case 'nacre': return .16 * ripple + .10 * Math.sin(y * .092 + x * .024);
    case 'holo': return .18 * bands + .10 * Math.sin(x * .31 + y * .32) + star * .25;
    case 'iridescent': return .16 * ripple;
    case 'rainbow': return .25 * Math.tanh(bands * 5);
    case 'glitter': return noise * .13 + star;
    case 'glass': return -.19 + .22 * ripple + .33 * Math.pow(Math.abs(bands), 11);
    case 'marble': return .07 * cloud + (vein < .09 ? -.40 * (1 - vein / .09) : 0);
    case 'carbon': return .18 * (Math.sin(x * .73) * Math.sin(y * .73)) + .06 * noise;
    case 'granite': return .24 * noise + .28 * (grain(x >> 2, y >> 2) - .5);
    case 'wood': return .20 * Math.sin(x * .29 + Math.sin(y * .016) * 2) + .09 * ripple;
    case 'leather': return .12 * Math.sin((x + y) * .41) * Math.sin((x - y) * .33) + noise * .1;
    case 'bamboo': return .09 * Math.sin(x * .57) - .23 * Math.pow(Math.max(0, Math.cos(y * .031)), 24);
    case 'sand': return .23 * noise + .06 * ripple;
    case 'concrete': return .15 * noise + .12 * cloud - (noise < -.484 ? .25 : 0);
    case 'scales': return .17 * Math.sin(y * .19 + Math.cos(x * .16 + cellY * Math.PI) * 2);
    case 'galaxy': return .30 * cloud + star;
    case 'nebula': return .38 * cloud + .16 * ripple + star * .45;
    case 'stardust': return .14 * ripple + star;
    case 'lava': return vein < .28 ? .46 : -.37 + .09 * cloud;
    case 'fire': return .30 * Math.sin(x * .08 + y * .021 + cloud * 3) + .15 * ripple;
    case 'ice': return .32 * facet + (vein < .08 ? .37 : 0);
    case 'lightning': return vein < .086 ? .61 : -.16 + .12 * cloud;
    case 'water': return .14 * Math.sin(y * .11 + ripple * 2.4) + (vein < .1 ? .29 : 0);
    case 'energy': return .26 * cloud + (vein < .14 ? .39 : 0);
    case 'plasma': return .30 * ripple + (vein < .20 ? .37 : -.07);
    default: return 0;
  }
}

const spectral = new Set(['opal', 'pearl', 'nacre', 'holo', 'iridescent', 'rainbow', 'galaxy', 'nebula', 'energy', 'plasma']);
const lowGloss = new Set(['matte', 'soft', 'velvet', 'sand', 'concrete']);

// Solid rubber colours keep the original dome lighting. Metallic and novelty
// finishes can still add their own surface texture over that lighting.
const solidRubber = new Set(['satin', 'lacquer', 'enamel']);

function rubberTone(colour, red, green, blue, texture) {
  const shade = .26 + .74 * Math.pow(red / 255, 1.45);
  const highlight = Math.max(0, (Math.min(green, blue) - 53) / 202);
  return colour * (shade + texture) + (255 - colour) * highlight * .88;
}

function drawFinish(canvas, pose, profile, isEraser, useBodyColour) {
  const [hex, style, mix = 0] = profile;
  const palette = hex.match(/../g).map(pair => parseInt(pair, 16));
  const tint = isEraser ? 0 : useBodyColour ? mix : mix * .65;
  const path = isEraser ? eraserPaths[pose] : barrelPaths[pose];
  const coverage = maskFor(canvas, path);
  const context = canvas.getContext('2d');
  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = frame.data;
  const [top, middle, bottom] = centerline[pose];
  const firstRow = isEraser ? 32 : 250;
  const lastRow = isEraser ? 197 : 1140;
  const gloss = lowGloss.has(style) ? .18 : style === 'glass' ? .87 : .62;
  const colouredLight = spectral.has(style);
  const preserveRubberLighting = isEraser && solidRubber.has(style);

  for (let y = firstRow; y < lastRow; y++) {
    const depth = (y - 300) / 800;
    const center = isEraser ? top : top + (4 * middle - 3 * top - bottom) * depth + (2 * top - 4 * middle + 2 * bottom) * depth * depth;
    for (let x = Math.max(0, Math.floor(center - 175)); x < center + 175; x++) {
      const index = (y * canvas.width + x) * 4;
      const coverageAlpha = coverage[index + 3] / 255;
      if (!coverageAlpha || !pixels[index + 3]) continue;

      const u = Math.round(x - center + 175);
      const shade = preserveRubberLighting ? (grain(u, y) - .5) * .018 : surface(style, u, y);
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const chroma = colouredLight ? (u * .048 + y * .017 + shade * 2) : 0;
      const sourceHighlight = Math.max(0, (Math.min(pixels[index], pixels[index + 1], pixels[index + 2]) - 34) / 221);
      const form = .78 + .19 * Math.cos((u - 155) / 104);
      for (let channel = 0; channel < 3; channel++) {
        const source = pixels[index + channel];
        const colour = palette[channel] * (1 - tint) + source * tint;
        const cast = colouredLight ? Math.sin(chroma + channel * 2.09) * (style === 'pearl' ? 20 : 59) : 0;
        const lit = preserveRubberLighting
          ? rubberTone(colour, red, green, blue, shade)
          : colour * (form + shade) + 255 * shade * .24 + (255 - colour) * sourceHighlight * gloss + cast;
        pixels[index + channel] = source + (Math.max(0, Math.min(255, lit)) - source) * coverageAlpha;
      }
    }
  }

  context.putImageData(frame, 0, 0);
}

function drawBodyPattern(canvas, pose, index, logo) {
  const texture = createSurface();
  texture.width = canvas.width;
  texture.height = canvas.height;
  const context = texture.getContext('2d');
  context.save();
  context.clip(path2d(barrelPaths[pose]));
  drawPattern(context, index, centerline[pose], logo);
  context.restore();

  const target = canvas.getContext('2d');
  target.save();
  target.globalCompositeOperation = 'source-atop';
  target.drawImage(texture, 0, 0);
  target.restore();
}

export function drawTrait(canvas, pose, id, useBodyColour, logo) {
  const index = Number(id.slice(3)) - 1;
  if (id.startsWith('MAT')) drawFinish(canvas, pose, materials[index], false, useBodyColour);
  if (id.startsWith('PAT')) drawBodyPattern(canvas, pose, index, logo);
  if (id.startsWith('BND')) {
    drawBand(canvas, pose, index, logo, maskFor(canvas, eraserPaths[pose]), maskFor(canvas, barrelPaths[pose]));
  }
  if (id.startsWith('MTH')) drawMouth(canvas, pose, index);
  if (id.startsWith('BRW')) drawEyebrows(canvas, pose, index);
  if (id.startsWith('ERA')) drawFinish(canvas, pose, erasers[index], true, false);
}
