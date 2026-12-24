import {createSurface,path2d} from './drawing.mjs';
import {drawContactShadow} from './contact-shadow';
import {barrelPaths} from './body-colour';
import {referencePaint} from './face-relief';

const suppliedHair = {
  'buzz-cut-hair': 'M 444 305 C 454 282 499 271 549 270 C 601 268 654 278 672 301 L 672 352 C 660 338 652 322 636 315 C 613 305 585 317 558 314 C 526 316 500 307 479 315 C 463 321 455 338 443 352 Z',
};

export function drawSuppliedHair(context, source, clip, palette) {
  const x = 441;
  const y = 267;
  const sprite = createSurface();
  sprite.width = 235;
  sprite.height = 88;
  const layer = sprite.getContext('2d', {willReadFrequently: true});
  layer.translate(-x, -y);
  layer.clip(path2d(barrelPaths.straight));
  layer.clip(path2d(suppliedHair[clip]));
  layer.drawImage(source, 0, 0);

  const frame = layer.getImageData(0, 0, sprite.width, sprite.height);
  for (let i = 0; i < frame.data.length; i += 4) {
    const paint = referencePaint(frame.data[i], frame.data[i + 1], frame.data[i + 2]);
    frame.data[i + 3] *= 1 - paint;
  }
  if (palette) applyHairPalette(frame, palette);
  layer.putImageData(frame, 0, 0);

  drawContactShadow(context, sprite, x, y, 5, .17);
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(sprite, x, y);
  context.restore();
}

export function recolourHair(source, palette) {
  const sprite = createSurface();
  sprite.width = source.naturalWidth;
  sprite.height = source.naturalHeight;
  const layer = sprite.getContext('2d', {willReadFrequently: true});
  layer.drawImage(source, 0, 0);
  const frame = layer.getImageData(0, 0, sprite.width, sprite.height);
  applyHairPalette(frame, palette);
  layer.putImageData(frame, 0, 0);
  return sprite;
}

export function applyHairPalette({data, width, height}, palette) {
  const tones = palette.map(hex => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16)));
  const rowSize = width * 4;
  let top = 0;
  let bottom = height - 1;
  const rowHasHair = row => {
    const end = (row + 1) * rowSize;
    for (let i = row * rowSize + 3; i < end; i += 4) {
      if (data[i] > 32) return true;
    }
    return false;
  };
  while (top <= bottom && !rowHasHair(top)) top++;
  while (bottom > top && !rowHasHair(bottom)) bottom--;

  const verticalPairs = tones.length > 3;
  const range = Math.max(1, bottom - top);
  for (let y = 0; y < height; y++) {
    const progress = Math.max(0, Math.min(1, (y - top) / range));
    const position = progress * (tones.length / 2 - 1);
    const pair = Math.min(Math.floor(position), Math.floor(tones.length / 2) - 1);
    const nextPair = Math.min(pair + 1, tones.length / 2 - 1);
    for (let i = y * rowSize; i < (y + 1) * rowSize; i += 4) {
      if (!data[i + 3]) continue;
      const light = (data[i] * .2126 + data[i + 1] * .7152 + data[i + 2] * .0722) / 255;
      const blend = verticalPairs ? position - pair : light;
      const tone = verticalPairs ? pair * 2 : Math.min(Math.floor(light * (tones.length - 1)), tones.length - 2);
      const luminance = verticalPairs ? light : blend * (tones.length - 1) - tone;
      for (let channel = 0; channel < 3; channel++) {
        const shade = tones[tone][channel];
        const lit = shade + (tones[tone + 1][channel] - shade) * luminance;
        if (verticalPairs) {
          const nextShade = tones[nextPair * 2][channel];
          const nextLit = nextShade + (tones[nextPair * 2 + 1][channel] - nextShade) * luminance;
          data[i + channel] = lit + (nextLit - lit) * blend;
        } else {
          data[i + channel] = lit;
        }
      }
    }
  }
}
