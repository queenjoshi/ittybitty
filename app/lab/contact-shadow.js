import {createSurface} from './drawing.mjs';
// Cast a neutral shadow from the trait's alpha onto the existing composite.
export function drawContactShadow(context, artwork, x, y, blur, opacity) {
  const padding = Math.ceil(blur * 3);
  const shadow = createSurface();
  shadow.width = artwork.width + padding * 2;
  shadow.height = artwork.height + padding * 2;
  const mask = shadow.getContext('2d');
  // Shift the source outside the buffer so only its shadow lands inside it.
  mask.shadowOffsetX = shadow.width;
  mask.shadowOffsetY = blur / 2;
  mask.shadowBlur = blur;
  mask.shadowColor = `rgba(0, 0, 0, ${opacity})`;
  mask.drawImage(artwork, padding - shadow.width, padding);

  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(shadow, x - padding, y - padding);
  context.restore();
}
