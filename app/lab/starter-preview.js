import {path2d} from './drawing.mjs';
import {drawEyes, eyePlacements} from './eye-effects';
import {drawEyebrows} from './eyebrow-effects';



export function drawStarterEyes(canvas, pose, eyes) {
  const {x,y,angle} = eyePlacements[pose];
  const ctx = canvas.getContext('2d');
  {
    ctx.save();
    if (eyes.wink) {
      ctx.beginPath();
      ctx.rect(0,0,x,canvas.height);
      ctx.clip();
    }
    drawEyes(canvas,pose,eyes.preset,eyes.iris);
    ctx.restore();
    drawEyebrows(canvas,pose,eyes.iris ? 4 : 0,eyes.preset === 7 ? 12 : 0);
    if (!eyes.wink) return;
  }
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.lineCap='round';
  ctx.lineWidth=9;
  ctx.strokeStyle='#271829';
  if (eyes.wink) {
    ctx.stroke(path2d('M18 6 Q46 -19 78 6'));
  }
  ctx.restore();
}
