import {createSurface,path2d} from './drawing.mjs';
import {drawInsetRim} from './face-relief';
import {drawFaceRelief, referencePaint, smoothstep} from './face-relief';

const shapes = [
  [34, 39, 0, 1], [37, 28, 0, .7], [37, 30, -.17, .76],
  [37, 31, .18, .78], [35, 20, .10, .92], [34, 27, -.05, .85],
  [36, 23, -.26, .67], [35, 45, 0, 1], [35, 30, .06, .92], [36, 15, -.13, .72],
];

const colours = [
  '#2589c3', '#189b63', '#86502c', '#aa8a43', '#e19026', '#83ddec', '#909ba6',
  '#9b61d8', '#21242d', '#32c4ba', '#cf2148', '#e8b23b',
  '#a8eaff', '#de3260', '#245eda', '#aa58d8', '#cbd8ec', '#efba37', '#dbe1e5',
  '#7550a6', '#393341', '#7fcde4', '#48c7dd', '#68eea9', '#2ecaff', '#ba4dff',
  '#fd313c', '#ff7625', '#f4dd47', '#92e2f5',
];

export const eyeSpacing = 48;

export const eyePlacements = {
  left: { x: 518, y: 461, angle: -.145, widths: [.87, 1] },
  straight: { x: 561, y: 465, angle: 0, widths: [1, 1] },
  right: { x: 597, y: 461, angle: .145, widths: [1, .87] },
};

function ellipse(context, x, y, width, height, fill) {
  context.beginPath();
  context.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
}

function eyeOutline(w, h, rounded) {
  const path = path2d();
  path.moveTo(-w, 0);
  path.bezierCurveTo(-w * rounded, -h, w * rounded, -h, w, 0);
  path.bezierCurveTo(w * rounded, h, -w * rounded, h, -w, 0);
  path.closePath();
  return path;
}

function drawEye(context, shape, colour, preset, side, gaze) {
  const [width, height, angle, rounded] = shape;
  context.rotate(angle * side);
  const outline = eyeOutline(width, height, rounded);
  drawInsetRim(context, outline, 8);
  context.save();
  context.shadowColor = '#00000055';
  context.shadowBlur = 7;
  context.shadowOffsetY = 3;
  context.fillStyle = '#352217';
  context.lineWidth = 4;
  context.strokeStyle = '#231a1c';
  context.fill(outline);
  context.stroke(outline);
  context.restore();

  context.save();
  context.clip(outline);
  const white = context.createRadialGradient(-10, -11, 6, 0, 5, width + 4);
  white.addColorStop(0, '#fffef5');
  white.addColorStop(.55, preset === 32 ? '#bdcbd7' : '#fdf5e5');
  white.addColorStop(1, preset === 32 ? '#454957' : '#baa990');
  context.fillStyle = white;
  context.fillRect(-width, -height, width * 2, height * 2);

  const irisRadius = height < 24 ? 17 : 24;
  const iris = context.createRadialGradient(gaze - 7, -8, 3, gaze + 1, 1, irisRadius);
  iris.addColorStop(0, '#f5f1e6');
  iris.addColorStop(.39, colour);
  iris.addColorStop(.82, colour);
  iris.addColorStop(1, '#18222e');
  ellipse(context, gaze, 1, irisRadius, irisRadius * 1.06, iris);

  for (let ray = 0; ray < 36; ray++) {
    const theta = ray * Math.PI / 18;
    const inner = 12 + (ray % 3) * 2;
    context.beginPath();
    context.moveTo(gaze + Math.cos(theta) * inner, 1 + Math.sin(theta) * inner);
    context.lineTo(gaze + Math.cos(theta) * (irisRadius - 2), 1 + Math.sin(theta) * irisRadius);
    context.strokeStyle = ray % 3 ? '#15243255' : '#fffbd099';
    context.lineWidth = preset >= 22 ? 1.8 : 1;
    context.stroke();
  }

  if (preset >= 22 && preset <= 31) {
    // Facets and glints for gemstone and pearlescent irises.
    context.beginPath();
    for (let point = 0; point < 6; point++) {
      const theta = point * Math.PI / 3;
      context.lineTo(gaze + Math.cos(theta) * 19, Math.sin(theta) * 20);
    }
    context.closePath();
    context.strokeStyle = '#ffffffa0';
    context.lineWidth = 1.4;
    context.stroke();
  }

  if (preset === 32 || preset === 33 || preset === 36) {
    context.fillStyle = '#192c36';
    context.fillRect(gaze - 10, -8, 20, 16);
    context.fillStyle = colour;
    context.fillRect(gaze - 15, -2, 30, 4);
    if (preset === 33) {
      context.fillStyle = '#ff5779';
      context.fillRect(gaze - 18, 7, 27, 3);
    }
  } else {
    ellipse(context, gaze, 1, preset === 37 ? 6 : 10, 12, '#151323');
  }

  if (preset >= 34) {
    context.strokeStyle = colour;
    context.lineWidth = 3;
    context.stroke(outline);
  }
  ellipse(context, gaze - 7, -10, 6, 4, '#ffffffed');
  ellipse(context, gaze + 8, 8, 2.5, 2.5, '#ffffffbc');
  context.restore();
}

export function drawEyes(canvas, pose, preset, irisColour) {
  const {x, y, angle, widths} = eyePlacements[pose];
  const shape = shapes[preset] ?? shapes[0];
  const colour = irisColour ?? colours[preset - shapes.length] ?? '#318d69';
  const context = canvas.getContext('2d');
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.translate(x, y);
  context.rotate(angle);
  for (const [index, side] of [-1, 1].entries()) {
    context.save();
    context.translate(side * eyeSpacing, 0);
    context.scale(widths[index], 1);
    drawEye(context, shape, colour, preset, side, pose === 'left' ? -3 : pose === 'right' ? 3 : 0);
    context.restore();
  }
  context.restore();
}

// Follow the dark rims inside the reference's yellow surrounds. Its body
// pixels stay outside this clip, so the selected barrel finish shows through.
const originalRoundRims = [
  'M 505 384 C 528 384 548 408 548 437 C 548 465 528 490 503 490 C 479 490 461 465 461 440 C 461 410 481 384 505 384 Z',
  'M 618 384 C 642 384 663 410 663 438 C 663 467 644 491 619 491 C 594 491 575 467 575 437 C 575 408 594 384 618 384 Z',
];

const suppliedEyeRims = {
  'original-round-rims': originalRoundRims,
  'upturned-rims': [
    'M 454 401 C 467 387 484 382 500 388 C 528 397 547 430 549 469 C 527 465 509 460 491 454 C 474 448 463 434 458 416 Q 456 407 454 401 Z',
    'M 666 401 C 653 387 636 382 620 388 C 593 397 576 430 575 469 C 597 465 615 460 632 454 C 649 448 658 434 663 416 Q 665 407 666 401 Z',
  ],
  'downturned-rims': [
    'M 456 437 C 463 429 501 406 525 390 Q 528 389 531 395 C 541 408 546 422 545 438 C 544 462 524 480 500 480 C 478 480 463 465 459 450 Q 455 442 456 437 Z',
    'M 667 437 C 660 429 621 406 598 390 Q 595 389 592 395 C 582 408 577 422 578 438 C 579 462 599 480 623 480 C 645 480 660 465 664 450 Q 668 442 667 437 Z',
  ],
  'sleepy-rims': [
    'M 456 437 C 463 431 524 430 547 431 C 550 435 545 451 535 465 C 526 477 512 481 501 481 C 478 481 467 466 462 450 Q 457 444 456 437 Z',
    'M 665 437 C 658 431 597 430 574 431 C 571 435 576 451 586 465 C 595 477 609 481 620 481 C 643 481 654 466 659 450 Q 664 444 665 437 Z',
  ],
  'focused-rims': [
    'M 455 408 C 483 409 519 423 533 433 C 541 438 544 455 544 466 C 531 474 506 478 490 473 C 467 467 458 446 458 423 Q 457 414 455 408 Z',
    'M 666 408 C 638 409 602 423 588 433 C 580 438 577 455 577 466 C 590 474 615 478 631 473 C 654 467 663 446 663 423 Q 664 414 666 408 Z',
  ],
  'wide-open-rims': [
    'M 499 382 C 527 382 547 410 547 440 C 549 468 531 492 506 492 C 478 492 457 466 457 435 C 456 405 475 382 499 382 Z',
    'M 621 382 C 646 382 664 405 664 435 C 664 466 643 492 615 492 C 590 492 572 468 573 440 C 574 410 594 382 621 382 Z',
  ],
  'relaxed-rims': [
    'M 454 441 C 465 425 488 423 505 426 C 522 427 536 434 543 443 C 546 465 529 483 505 484 C 483 485 466 475 459 452 Q 454 447 454 441 Z',
    'M 664 442 C 653 426 630 424 613 427 C 596 428 582 435 575 444 C 572 466 589 484 613 485 C 635 486 652 476 659 453 Q 664 448 664 442 Z',
  ],
  'squinting-rims': [
    'M 453 434 C 461 426 486 426 503 430 C 525 434 541 447 546 465 Q 546 469 541 468 C 518 460 490 453 457 456 Q 462 452 459 448 Q 454 443 453 434 Z',
    'M 668 434 C 660 426 635 426 618 430 C 596 434 580 447 575 465 Q 575 469 580 468 C 603 460 631 453 664 456 Q 659 452 662 448 Q 667 443 668 434 Z',
  ],
  'fierce-rims': [
    'M 462 412 C 480 413 501 423 518 431 C 532 437 541 447 545 462 C 529 468 511 466 494 462 C 471 457 463 437 462 412 Z',
    'M 657 412 C 639 413 618 423 601 431 C 587 437 578 447 574 462 C 590 468 608 466 625 462 C 648 457 656 437 657 412 Z',
  ],
  'hype-rims': [
    'M 500 372 C 527 371 545 395 547 423 C 549 446 531 468 505 468 C 477 468 456 450 456 422 C 456 394 473 372 500 372 Z',
    'M 620 372 C 647 372 665 394 665 422 C 665 450 644 468 617 468 C 591 468 573 446 574 423 C 576 395 594 372 620 372 Z',
  ],
  'almond-rims': [
    'M 457 420 C 479 398 503 399 520 414 C 537 429 544 448 549 470 C 550 476 535 480 523 480 C 496 480 475 465 464 443 Q 459 432 457 420 Z',
    'M 668 420 C 645 398 621 399 604 414 C 588 429 580 448 576 470 C 575 476 590 480 602 480 C 629 480 650 465 661 443 Q 666 432 668 420 Z',
  ],
};

export function drawSuppliedEyes(context, source, clip, irisColour) {
  const rims = path2d();
  for (const rim of suppliedEyeRims[clip]) rims.addPath(path2d(rim));

  const loweredLids = clip === 'sleepy-rims' || clip === 'relaxed-rims' || clip === 'squinting-rims';
  const hype = clip === 'hype-rims';
  drawFaceRelief(context, source, rims, hype ? [446, 363, 230, 112] : [446, 373, 230, 128],
    hype ? [366, 471] : [318, 502], loweredLids ? 15 : 7);

  drawInsetRim(context, rims, 8);

  const x = 450;
  const y = hype ? 369 : 380;
  const width = 224;
  const height = hype ? 126 : 115;
  const overlay = createSurface();
  overlay.width = width;
  overlay.height = height;
  const layer = overlay.getContext('2d', {willReadFrequently: true});
  layer.save();
  layer.translate(-x, -y);
  layer.clip(rims);
  layer.drawImage(source, 0, 0);
  layer.restore();

  const frame = layer.getImageData(0, 0, width, height);
  const eyes = frame.data;
  const surface = context.getImageData(x, y, width, height).data;
  const tint = irisColour?.slice(1).match(/../g).map(channel => parseInt(channel, 16));

  for (let offset = 0; offset < eyes.length; offset += 4) {
    if (!eyes[offset + 3]) continue;
    const red = eyes[offset];
    const green = eyes[offset + 1];
    const blue = eyes[offset + 2];

    // Warm pixels are from the original pencil around the eyelids. Replace
    // their colour with the already-rendered barrel and keep only rim shading.
    const yellow = referencePaint(red, green, blue);
    if (yellow) {
      const shade = Math.min(1, Math.max(.57, (.65 * red + .35 * green) / 225));
      for (let channel = 0; channel < 3; channel++) {
        const value = surface[offset + channel] * shade;
        eyes[offset + channel] += (value - eyes[offset + channel]) * yellow;
      }
    }

    // All supplied eye pairs have teal irises. Chroma isolates the iris
    // from neutral whites, dark pupils and nearly white catchlights.
    const iris = tint && smoothstep(7, 32, Math.min(blue, green) - red);
    if (iris) {
      const light = (.70 * green + .30 * blue) / 160;
      const highlight = smoothstep(125, 230, red) * .65;
      for (let channel = 0; channel < 3; channel++) {
        const value = Math.min(255, tint[channel] * light * (1 - highlight) + 255 * highlight);
        eyes[offset + channel] += (value - eyes[offset + channel]) * iris;
      }
    }
  }
  layer.putImageData(frame, 0, 0);
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.drawImage(overlay, x, y);
  context.restore();
}

// Work on a copy of the transparent face, before the body and props are composited.
export function tintLabIrises(source, swatch) {
  if (!source || !swatch) return source;
  const layer=createSurface();
  layer.width=source.width;
  layer.height=source.height;
  const ctx=layer.getContext('2d');
  ctx.drawImage(source,0,0);
  const region=ctx.getImageData(370,310,400,190);
  const pixels=region.data;
  const tint=swatch.slice(1).match(/../g).map(hex=>parseInt(hex,16));
  for(let i=0;i<pixels.length;i+=4){
    if(!pixels[i+3]) continue;
    const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
    // The source irises range from green to cyan. Exclude neutral whites,
    // black pupils and violet glitch effects.
    const amount=smoothstep(8,34,g-r)*smoothstep(15,48,g)*(1-smoothstep(20,60,b-g));
    if(!amount) continue;
    const light=(.75*g+.25*b)/155;
    const glint=smoothstep(100,235,r);
    for(let c=0;c<3;c++){
      const value=tint[c]*light*(1-glint)+255*glint;
      pixels[i+c]+=amount*(value-pixels[i+c]);
    }
  }
  ctx.putImageData(region,370,310);
  return layer;
}
