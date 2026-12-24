import {path2d} from './drawing.mjs';
// Motifs use the same coordinate system so the highlight and relief shadow align.
const motifs = [
  null,
  { logo: true, colour: '#ffe6a3', pitch: 70 },
  { text: 'HOJ', font: 'italic 22px Georgia', colour: '#fff0c1', pitch: 76 },
  { logo: true, colour: '#e7c384', pitch: 64, engraved: true },
  { text: '✿ ❀', rotateGlyphs: true, colour: '#ffc3e4', pitch: 60 },
  { path: 'M 11 0 A 11 11 0 1 1 -11 0 A 11 11 0 1 1 11 0 Z', fill: true, colour: '#ffffff', pitch: 50 },
  { path: 'M -38 18 L 38 -18 M -38 26 L 38 -10', colour: '#f8e9bb', pitch: 58 },
  { path: 'M 0 -23 L 19 0 L 0 23 L -19 0 Z M 0 -13 L 10 0 L 0 13 L -10 0 Z', colour: '#e7fcff', pitch: 52 },
  { path: 'M -24 -13 L 0 -26 L 24 -13 V 13 L 0 26 L -24 13 Z', colour: '#ffe384', pitch: 52 },
  { text: '❦', colour: '#ffe5a4', pitch: 60 },
  { path: 'M -29 -20 H -10 V 7 H 15 V 23 H 24 M -28 13 H -19 V 28 H 1 M 30 -20 H 6 V -4 H 22 M 28 -4 A 3 3 0 1 1 22 -4 A 3 3 0 1 1 28 -4', colour: '#82ffe8', pitch: 65 },
  { text: '★ ✦', colour: '#ffe795', pitch: 62 },
  { path: 'M 0 19 C -6 10 -24 3 -21 -8 C -19 -21 -4 -20 0 -10 C 4 -20 19 -21 21 -8 C 24 3 6 10 0 19 Z', fill: true, colour: '#ff81ad', pitch: 56 },
  { path: 'M -27 -15 Q -23 10 0 25 Q 23 10 27 -15 Q 0 -4 -27 -15 Z', colour: '#b8f8b4', pitch: 54 },
  { path: 'M -30 0 L 0 -28 L 30 0 L 0 28 Z M -23 0 Q 0 -17 23 0 Q 0 17 -23 0 Z', colour: '#f9d9c4', pitch: 62 },
  { text: '♈ ♉ ♊ ♋ ♌ ♍ ♎ ♏ ♐ ♑ ♒ ♓', colour: '#ffe5b0', pitch: 48, rotateGlyphs: true },
  { path: 'M 0 0 C -32 -33 -31 10 0 0 C 33 10 32 -33 0 0 C -21 32 21 32 0 0 Z', colour: '#e3ffc6', pitch: 57 },
  { path: 'M -25 19 L 0 -25 L 25 19 Z M -12 19 L 0 -2 L 12 19 Z', colour: '#ffedbf', pitch: 57 },
  { path: 'M -23 -8 L -13 -20 H 13 L 23 -8 L 0 21 Z M -23 -8 H 23 M -13 -20 L 0 21 L 13 -20', colour: '#b6f7ff', pitch: 58 },
  { path: 'M -34 7 C -18 -22 11 33 34 -7 M -34 14 C -18 -15 11 40 34 0 M -34 0 C -18 -29 11 26 34 -14', colour: '#ddedff', pitch: 62 },
  { path: 'M 0 6 C -35 12 -26 -25 -7 -15 L 0 0 L 7 -15 C 26 -25 35 12 0 6 M 0 6 C -23 7 -15 26 -3 17 L 0 6 L 3 17 C 15 26 23 7 0 6', fill: true, colour: '#e9c2ff', pitch: 59 },
  { text: '☾ ✧', colour: '#d4d9ff', pitch: 64 },
  { path: 'M -28 24 Q -1 19 1 3 T 28 -24 M -12 15 Q -26 12 -24 -3 Q -9 -4 -12 15 M 7 0 Q 18 -16 28 -4 Q 18 7 7 0', colour: '#a6f29e', pitch: 64 },
  { path: 'M -33 12 Q -17 -10 -2 10 T 33 6 M -33 2 Q -17 -20 -2 0 T 33 -4', colour: '#a0f4ff', pitch: 62 },
  { path: 'M -22 -20 H -4 V -2 H -22 Z M 5 -9 H 23 V 9 H 5 Z M -15 9 H 3 V 27 H -15 Z', fill: true, colour: '#b8e9ff', pitch: 55 },
  { path: 'M 0 24 C -24 22 -25 5 -10 -8 Q -13 7 -3 4 Q 12 -7 3 -24 Q 28 -8 20 12 Q 13 24 0 24 Z', fill: true, colour: '#ffb05e', pitch: 58 },
  { path: 'M 3 -25 L -17 3 H -1 L -7 24 L 18 -7 H 3 Z', fill: true, colour: '#fff8a8', pitch: 57 },
  { text: '❄', colour: '#d7faff', pitch: 55 },
  { path: 'M -20 24 Q 6 4 19 -24 M -8 13 Q -29 -10 19 -24 Q 17 15 -8 13 M 0 6 L -5 -7 M 7 -4 L 3 -13', colour: '#fff2dd', pitch: 56 },
  { path: 'M -5 3 C -11 -13 11 -12 8 1 C 4 12 -14 13 -18 0 C -23 -21 19 -26 20 -5 C 25 18 -9 28 -21 13', colour: '#ff9fb5', pitch: 57 },
  { text: '♫ ♪ ♬', colour: '#e2deff', pitch: 72 },
  { text: 'π ∑ ∞ √ ∆', colour: '#b4fff1', pitch: 52, rotateGlyphs: true },
  { path: 'M -25 -5 Q -29 -22 -12 -20 Q -1 -21 5 -8 Q 25 -13 26 3 Q 18 18 5 11 Q -6 25 -17 13 Q -28 11 -25 -5 Z', fill: true, colour: '#768c59', pitch: 55 },
  { path: 'M -16 -10 C -16 -28 20 -28 22 -4 C 23 15 -13 30 -25 15 Q -9 16 -16 -10 Z M -7 -7 C -10 -21 12 -19 13 -3 C 14 8 0 15 -11 16', colour: '#ffd0ae', pitch: 60 },
  { path: 'M -28 18 L 0 -24 L 28 18 M -20 18 L 0 -14 L 20 18 M -12 18 L 0 -3 L 12 18 M -4 18 L 0 8 L 4 18', colour: '#ffe0a0', pitch: 59 },
];

export function drawPattern(context, index, [top, middle, bottom], logo) {
  const motif = motifs[index];
  const path = motif.path && path2d(motif.path);
  const glyphs = motif.rotateGlyphs && motif.text.split(' ');
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = motif.font ?? '32px Georgia, serif';
  context.lineJoin = 'round';
  context.lineCap = 'round';
  const {pitch, colour} = motif;

  for (let y = 330, row = 0; y < 1135; y += pitch, row++) {
    const depth = (y - 300) / 800;
    const center = top + (4 * middle - 3 * top - bottom) * depth + (2 * top - 4 * middle + 2 * bottom) * depth * depth;
    const tilt = Math.atan2(top - bottom + (middle - top) * (depth * 4 - 2), 800);

    for (let column = -2; column <= 2; column++) {
      const x = (column + (row % 2) * .5) * pitch;
      if (Math.abs(x) > 125) continue;
      context.save();
      context.translate(center + x, y);
      context.rotate(tilt);
      const width = 1 - Math.abs(x) / 490;
      context.scale(width, 1);
      context.globalAlpha = .79 - Math.abs(x) / 650;
      context.lineWidth = 2.4;
      context.strokeStyle = colour;
      context.fillStyle = colour;
      context.shadowColor = motif.engraved ? '#fff2bb' : '#201222';
      context.shadowBlur = 3;
      context.shadowOffsetX = 1;
      context.shadowOffsetY = 2;

      if (motif.logo) {
        const height = 36 * logo.height / logo.width;
        if (motif.engraved) context.filter = 'grayscale(1) sepia(1) brightness(.55)';
        context.drawImage(logo, -18, -height / 2, 36, height);
      } else if (path) {
        if (motif.fill) context.fill(path);
        else context.stroke(path);
      } else {
        const text = glyphs ? glyphs[(row * 5 + column + 2) % glyphs.length] : motif.text;
        context.fillText(text, 0, 0, pitch);
      }
      context.restore();
    }
  }
}
