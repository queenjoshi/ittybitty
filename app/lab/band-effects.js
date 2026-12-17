// Ordered by the supplied BND registry. The original gold is part of the base.
const finishes = [
  ['efb839', 'polished'],
  ['d9e6f2', 'polished'], ['efad95', 'polished'], ['ebedf4', 'satin'],
  ['b47d47', 'satin'], ['dc824e', 'polished'], ['8694a9', 'satin'],
  ['57596a', 'polished'], ['b6c7d1', 'brushed'],
  ['c6e5f9', 'gem'], ['dd3864', 'gem'], ['37c38d', 'gem'],
  ['4a7fea', 'gem'], ['bc76e8', 'gem'], ['f9e3da', 'pearl'],
  ['c79a46', 'engraved'], ['eac355', 'filigree'], ['b7bff7', 'holographic'],
  ['b7c1c8', 'rainbow'], ['287bff', 'neon'], ['ba40ff', 'neon'],
  ['6af44c', 'neon'], ['606575', 'carbon'], ['57508a', 'galaxy'], ['f3a838', 'molten'],
];

const centers = {left: 480, straight: 561, right: 641};
const slope = {left: -.20, straight: 0, right: .20};

export function drawBand(canvas, pose, index, logo, eraserMask, barrelMask) {
  const [hex, style] = finishes[index];
  const palette = hex.match(/../g).map(channel => parseInt(channel, 16));
  const context = canvas.getContext('2d');
  const height = 343;
  const frame = context.getImageData(0, 0, canvas.width, height);
  const pixels = frame.data;
  const center = centers[pose];

  for (let y = 125; y < height; y++) {
    for (let x = center - 143; x <= center + 143; x++) {
      const offset = (y * canvas.width + x) * 4;
      const coverage = 1 - Math.max(eraserMask[offset + 3], barrelMask[offset + 3]) / 255;
      if (!coverage || !pixels[offset + 3]) continue;

      const u = x - center;
      const v = y - slope[pose] * u;
      // Keep the band's existing ridges, shadows and specular highlights.
      const red = pixels[offset];
      const green = pixels[offset + 1];
      const blue = pixels[offset + 2];
      const light = (red * .17 + green * .69 + blue * .14) / 255;
      const highlight = Math.pow(light, 3);
      const grain = Math.sin(v * 2.9 + Math.sin(u * .3)) * .045;
      const clarity = style === 'satin' ? .78 : 1;
      const spectrum = style === 'rainbow' || style === 'holographic' || style === 'galaxy';
      const inlay = v > 191 && v < 244;
      let texture = 0;
      if (style === 'brushed') texture = grain;
      if (style === 'carbon') texture = .12 * Math.sin(u * .75) * Math.sin(v * .75);
      if (style === 'holographic') texture = .07 * Math.sin((u + v) * .85);
      if (style === 'galaxy' && Math.sin(u * 16.71 + v * 23.51) > .991) texture = .55;
      if (style === 'molten') texture = .28 * Math.pow(Math.abs(Math.sin(u * .064 + Math.sin(v * .13))), 10);
      if (style === 'filigree') texture = .14 * Math.sin(v * .25 + Math.sin(u * .21) * 2);
      if (style === 'neon' && inlay) texture = .28 + .08 * Math.sin(v * .5);
      if (style === 'gem' && inlay) {
        texture = .18 * Math.sin(u * .47) * Math.cos(v * .49);
        if (Math.sin(u * .32) * Math.cos(v * .28) > .78) texture += .40;
      }
      if (style === 'pearl' && inlay) texture = .17 * Math.cos(u * .25) * Math.cos((v - 216) * .12);

      for (let channel = 0; channel < 3; channel++) {
        const colour = palette[channel];
        const hue = spectrum ? Math.sin(u * .045 + v * .031 + channel * 2.09) * 54 : 0;
        const value = colour * (.11 + light * clarity) + (255 - colour) * highlight +
          hue * light + texture * 255;
        pixels[offset + channel] += (Math.max(0, Math.min(255, value)) - pixels[offset + channel]) * coverage;
      }
    }
  }

  context.putImageData(frame, 0, 0);
  if (style === 'engraved' && logo) {
    context.save();
    context.translate(center, 210);
    context.rotate(Math.atan(slope[pose]));
    context.globalCompositeOperation = 'source-atop';
    context.filter = 'grayscale(1) sepia(1) brightness(.5)';
    const size = 49;
    const logoHeight = size * logo.height / logo.width;
    context.drawImage(logo, -size / 2, -logoHeight / 2, size, logoHeight);
    context.restore();
  }
}
