import {createSurface} from './drawing.mjs';
// The face follows the local barrel axis of each locked pose. The centres
// were measured at the same canvas row on all three master images.
const origin = {x: 561, y: 438};
const alignment = {
  left: {x: 517, y: 438, angle: -.17, width: .91},
  right: {x: 604, y: 438, angle: .17, width: .91},
};
const area = {x: 444, y: 312, width: 234, height: 267};

function projectedArea(matrix, {x, y, width, height}, canvas) {
  const corners = [
    new DOMPoint(x, y), new DOMPoint(x + width, y),
    new DOMPoint(x, y + height), new DOMPoint(x + width, y + height),
  ].map(point => matrix.transformPoint(point));
  const left = Math.max(0, Math.floor(Math.min(...corners.map(point => point.x))));
  const top = Math.max(0, Math.floor(Math.min(...corners.map(point => point.y))));
  const right = Math.min(canvas.width, Math.ceil(Math.max(...corners.map(point => point.x))));
  const bottom = Math.min(canvas.height, Math.ceil(Math.max(...corners.map(point => point.y))));
  return {left, top, width: right - left, height: bottom - top};
}

export function drawAlignedFace(canvas, pose, draw) {
  const target = canvas.getContext('2d');
  const {x, y, angle, width} = alignment[pose];
  const forward = new DOMMatrix()
    .translateSelf(x, y)
    .rotateSelf(angle * 180 / Math.PI)
    .scaleSelf(width, 1)
    .translateSelf(-origin.x, -origin.y);
  const inverse = forward.inverse();
  const region = projectedArea(forward, area, canvas);

  // Feed the existing reference renderer a canonical view of the current
  // finish, then transfer only its RGB changes back to the angled pose.
  const scratch = createSurface();
  scratch.width = canvas.width;
  scratch.height = canvas.height;
  const canonical = scratch.getContext('2d', {willReadFrequently: true});
  canonical.setTransform(inverse);
  const {left, top, width: span, height} = region;
  canonical.drawImage(canvas, left, top, span, height, left, top, span, height);
  canonical.resetTransform();
  const before = canonical.getImageData(area.x, area.y, area.width, area.height).data;
  draw(scratch, canonical);
  const after = canonical.getImageData(area.x, area.y, area.width, area.height).data;
  const delta = new Int16Array(before.length);
  for (let i = 0; i < delta.length; i++) delta[i] = after[i] - before[i];

  const output = target.getImageData(left, top, span, height);
  const pixels = output.data;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < span; col++) {
      const index = (row * span + col) * 4;
      if (!pixels[index + 3]) continue;
      const u = inverse.a * (left + col + .5) + inverse.c * (top + row + .5) + inverse.e - area.x - .5;
      const v = inverse.b * (left + col + .5) + inverse.d * (top + row + .5) + inverse.f - area.y - .5;
      const i = Math.floor(u);
      const j = Math.floor(v);
      if (i < 0 || j < 0 || i >= area.width - 1 || j >= area.height - 1) continue;
      const fx = u - i;
      const fy = v - j;
      const offset = (j * area.width + i) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const first = offset + channel;
        const next = first + area.width * 4;
        const upper = delta[first] * (1 - fx) + delta[first + 4] * fx;
        const lower = delta[next] * (1 - fx) + delta[next + 4] * fx;
        pixels[index + channel] += upper * (1 - fy) + lower * fy;
      }
    }
  }
  target.putImageData(output, left, top);
}
