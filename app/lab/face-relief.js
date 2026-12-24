import {createSurface} from './drawing.mjs';
export function smoothstep(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

// Identifies the yellow reference finish, leaving white highlights, brown
// brows, teal irises and the lips and tongue available to their trait layers.
export function referencePaint(red, green, blue) {
  return smoothstep(12, 45, green - blue) *
    smoothstep(3, 45, red - blue) * smoothstep(76, 153, green);
}

function luminance(red, green, blue) {
  return .22 * red + .70 * green + .08 * blue;
}

function buffer(width, height) {
  const canvas = createSurface();
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', {willReadFrequently: true});
}

// Transfer luminance from the reference around the feature. All RGB colour
// underneath comes from the live avatar, including its selected finish.
export function drawFaceRelief(target, source, outline, [x, y, width, height], [above, below], radius, paintMask = referencePaint, offsetY = 0) {
  const reference = buffer(width, height + 2);
  reference.drawImage(source, -x, -y);
  reference.drawImage(source, x, above, width, 1, 0, height, width, 1);
  reference.drawImage(source, x, below, width, 1, 0, height + 1, width, 1);
  const original = reference.getImageData(0, 0, width, height + 2).data;

  const shape = buffer(width, height);
  shape.translate(-x, -y);
  shape.fill(outline);
  const solid = shape.getImageData(0, 0, width, height).data;

  const spread = buffer(width, height);
  spread.filter = `blur(${radius}px)`;
  spread.drawImage(shape.canvas, 0, 0);
  const nearby = spread.getImageData(0, 0, width, height).data;

  const frame = target.getImageData(x, y + offsetY, width, height);
  const pixels = frame.data;
  for (let row = 0; row < height; row++) {
    const vertical = Math.max(0, Math.min(1, (y + row - above) / (below - above)));
    for (let column = 0; column < width; column++) {
      const i = (row * width + column) * 4;
      if (!pixels[i + 3] || !original[i + 3] || !nearby[i + 3] || solid[i + 3] === 255) continue;
      const upper = (height * width + column) * 4;
      const lower = upper + width * 4;
      const base = luminance(original[upper], original[upper + 1], original[upper + 2]) * (1 - vertical) +
        luminance(original[lower], original[lower + 1], original[lower + 2]) * vertical;
      if (base < 65) continue;

      const red = original[i];
      const green = original[i + 1];
      const blue = original[i + 2];
      const warm = paintMask(red, green, blue);
      const specular = smoothstep(158, 222, Math.min(red, green, blue));
      const coverage = smoothstep(2, 65, nearby[i + 3]) * (1 - solid[i + 3] / 255) * Math.max(warm, specular);
      if (!coverage) continue;

      const difference = luminance(red, green, blue) / base - 1;
      const strength = Math.max(-.37, Math.min(.42, difference)) * coverage;
      for (let channel = 0; channel < 3; channel++) {
        pixels[i + channel] *= 1 + strength;
      }
    }
  }
  target.putImageData(frame, x, y + offsetY);
}

// A broad transition and a narrow bevel use neutral light, so the visible
// barrel texture continues through the rim of the socket.
export function drawInsetRim(context, outline, width) {
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.lineJoin = 'round';
  context.lineCap = 'round';
  context.lineWidth = width * 2;
  context.strokeStyle = 'rgba(0, 0, 0, .09)';
  context.stroke(outline);
  context.translate(0, -1.5);
  context.lineWidth = width;
  context.strokeStyle = 'rgba(0, 0, 0, .25)';
  context.stroke(outline);
  context.translate(0, 4);
  context.lineWidth = width * .58;
  context.strokeStyle = 'rgba(255, 255, 255, .19)';
  context.stroke(outline);
  context.restore();
}
