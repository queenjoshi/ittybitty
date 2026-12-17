import {polkaPink} from './body-colour';
import {drawSuppliedEyes} from './eye-effects';
import {drawSuppliedEyebrows} from './eyebrow-effects';
import {drawSuppliedMouth} from './mouth-effects';
import {shoulderAnchors} from './shoulder-anchors';

const {left, right} = shoulderAnchors.straight;

const suppliedExpressions = {
  'hype-expression': {
    eyes: 'hype-rims', brows: 'hype-brows', mouth: 'hype-mouth',
    arms: [
      {
        shoulder: left,
        sampleOffset: 12,
        path: `M 304 402 C 311 396 331 389 345 391 C 362 426 392 476 420 508 Q 439 529 ${left.x + 3} ${left.y - 29} L ${left.x + 4} ${left.y + 31} C 432 595 412 569 391 543 C 359 504 324 450 304 411 Z`,
      },
      {
        shoulder: right,
        sampleOffset: -14,
        path: `M 815 402 C 808 396 788 389 774 391 C 757 426 727 476 699 508 Q 680 529 ${right.x - 4} ${right.y - 29} L ${right.x - 5} ${right.y + 31} C 687 595 707 569 728 543 C 760 504 795 450 815 411 Z`,
      },
    ],
    gloves: [
      'M 234 311 C 237 292 250 282 258 271 Q 269 258 285 258 C 298 244 320 242 330 251 Q 339 259 340 273 C 360 274 370 293 368 312 C 369 329 359 350 351 361 C 361 369 366 383 359 395 C 353 401 340 389 325 396 C 311 401 305 414 300 421 C 290 424 278 417 277 405 C 275 398 277 391 278 387 C 252 375 231 350 234 311 Z',
      'M 884 311 C 881 292 868 282 860 271 Q 849 258 833 258 C 820 244 798 242 788 251 Q 779 259 778 273 C 758 274 748 293 750 312 C 749 329 759 350 767 361 C 757 369 752 383 759 395 C 765 401 778 389 793 396 C 807 401 813 414 818 421 C 828 424 840 417 841 405 C 843 398 841 391 840 387 C 866 375 887 350 884 311 Z',
    ],
  },
};

function drawArm(context, source, arm) {
  const x = 297;
  const y = 386;
  const canvas = document.createElement('canvas');
  canvas.width = 525;
  canvas.height = 219;
  const layer = canvas.getContext('2d', {willReadFrequently: true});
  layer.translate(-x, -y);
  layer.clip(new Path2D(arm.path));
  layer.drawImage(source, 0, 0);

  const frame = layer.getImageData(0, 0, canvas.width, canvas.height);
  const finish = sampleArmFinish(context, arm.shoulder, arm.sampleOffset);
  applyArmFinish(frame, y, () => finish);
  layer.putImageData(frame, 0, 0);
  context.save();
  context.globalCompositeOperation = 'destination-over';
  context.drawImage(canvas, x, y);
  context.restore();
}

export function drawSuppliedExpression(canvas, source, clip, irisColour, gloveOverlay) {
  const expression = suppliedExpressions[clip];
  const context = canvas.getContext('2d');
  for (const arm of expression.arms) drawArm(context, source, arm);
  const gloves = new Path2D();
  for (const glove of expression.gloves) gloves.addPath(new Path2D(glove));
  context.save();
  context.clip(gloves);
  context.drawImage(gloveOverlay ?? source, 0, 0);
  context.restore();

  drawSuppliedEyes(context, source, expression.eyes, irisColour);
  drawSuppliedEyebrows(canvas, source, expression.brows);
  drawSuppliedMouth(context, source, expression.mouth);
}

// Sample a short strip inside each shoulder. Moving along it carries some of
// the active material or pattern variation into the arm without copying its
// motifs at full strength or washing out the source's sculpted highlights.
function sampleArmFinish(context, {x, y}, inset) {
  const depth = 60;
  const width = 13;
  const sample = context.getImageData(x + inset - 6, y - depth, width, 2 * depth + 1);
  const rows = Array.from({length: sample.height}, (_, row) => {
    const channels = [0, 0, 0];
    let weight = 0;
    for (let dy = -4; dy <= 4; dy++) {
      const yy = Math.max(0, Math.min(sample.height - 1, row + dy));
      for (let column = 0; column < width; column++) {
        const i = (yy * width + column) * 4;
        const alpha = sample.data[i + 3] / 255;
        weight += alpha;
        for (let channel = 0; channel < 3; channel++) channels[channel] += sample.data[i + channel] * alpha;
      }
    }
    return channels.map(value => value / Math.max(1, weight));
  });
  const shoulder = rows[depth];
  return yy => {
    const row = Math.max(0, Math.min(rows.length - 1, Math.round(depth + (yy - y) * .28)));
    return shoulder.map((value, channel) => value * .45 + rows[row][channel] * .55);
  };
}

function applyArmFinish(frame, originY, finishForX, preserveGloves = false) {
  const pixels = frame.data;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const coverage = preserveGloves
      ? Math.max(0, Math.min(1, (pixels[i + 1] - pixels[i + 2] - 22) / 36))
      : 1;
    if (!coverage) continue;
    const position = i / 4;
    const colour = finishForX(position % frame.width)(originY + Math.floor(position / frame.width));
    const shade = (.55 * pixels[i] + .45 * pixels[i + 1]) / 218;
    const highlight = Math.max(0, (pixels[i + 2] - 82) / 215);
    for (let channel = 0; channel < 3; channel++) {
      const shaded = colour[channel] * shade * (1 - highlight) + 247 * highlight;
      pixels[i + channel] += (shaded - pixels[i + channel]) * coverage;
    }
  }
}

export function shadeRearArms(context, image, pose, preserveGloves = false, bodyId) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const layer = canvas.getContext('2d', {willReadFrequently: true});
  layer.drawImage(image, 0, 0);
  const frame = layer.getImageData(0, 0, canvas.width, canvas.height);
  const {left, right} = shoulderAnchors[pose];
  const split = (left.x + right.x) / 2;
  if (bodyId === 'BDY002') {
    // Use the solid barrel pigment. A shoulder sample can land on a white dot.
    const pixels = frame.data;
    for (let i=0; i<pixels.length; i+=4) {
      if (!pixels[i+3]) continue;
      const red=pixels[i], green=pixels[i+1], blue=pixels[i+2];
      const coverage=preserveGloves ? Math.max(0, Math.min(1, (green-blue-22)/36)) : 1;
      if (!coverage) continue;
      const highlight=Math.min(.95, blue/255);
      const shade=(red+green)/448*(1-highlight);
      for (let channel=0; channel<3; channel++) {
        const tint=Math.min(255, polkaPink[channel]*shade+red*highlight);
        pixels[i+channel]+=(tint-pixels[i+channel])*coverage;
      }
    }
  } else {
    const inset=bodyId==='BDY003' ? 52 : 15;
    const leftFinish=sampleArmFinish(context, left, inset);
    const rightFinish=sampleArmFinish(context, right, -inset);
    applyArmFinish(frame, 0, x => x < split ? leftFinish : rightFinish, preserveGloves);
  }
  layer.putImageData(frame, 0, 0);
  return canvas;
}

// Read coverage from the original gloves before the body finish changes arm colours.
export function colourGloves(source, finished, palette, glitch) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext('2d', {willReadFrequently: true});
  context.drawImage(source, 0, 0);
  const original = context.getImageData(0, 0, canvas.width, canvas.height);
  let frame = original;
  if (source !== finished) {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(finished, 0, 0);
    frame = context.getImageData(0, 0, canvas.width, canvas.height);
  }
  tintGloves(original.data, frame.data, palette, glitch);
  context.putImageData(frame, 0, 0);
  return canvas;
}

export function tintGloves(source, output, palette, glitch) {
  const tones = palette.map(hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  for (let i = 0; i < source.length; i += 4) {
    if (!source[i + 3]) continue;
    const r = source[i], g = source[i + 1], b = source[i + 2];
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const coverage = glitch && b > g + 30 ? 1 : Math.min(1, (65 - chroma) / 32);
    if (coverage <= 0) continue;
    const light = (.3 * r + .5 * g + .2 * b) / 255;
    const position = tones.length === 2 ? light : Math.min(1, Math.max(0, (light - .5) * 2)) * (tones.length - 1);
    const stop = Math.min(Math.floor(position), tones.length - 2);
    const shine = Math.max(0, (light - .94) / .06) * .55;
    for (let channel = 0; channel < 3; channel++) {
      const start = tones[stop][channel];
      const pigment = start + (tones[stop + 1][channel] - start) * (position - stop);
      const shaded = pigment * light * (1 - shine) + 255 * shine;
      output[i + channel] += (shaded - output[i + channel]) * coverage;
    }
  }
}
