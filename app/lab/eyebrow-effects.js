import {createSurface,path2d} from './drawing.mjs';
import {eyePlacements, eyeSpacing} from './eye-effects';
import {drawFaceRelief, referencePaint} from './face-relief';

// Width, arch, thickness, inner-end height and outer-end height.
const shapes = [
  [33, 11, 13, 2, 6], [36, 12, 20, 1, 5], [34, 10, 5, 1, 5],
  [35, 0, 10, 0, 0], [34, 19, 12, 5, 8], [31, 16, 11, 5, 5],
  [35, 19, 12, 6, 6], [38, 9, 22, 1, 5], [36, 11, 14, 3, 7],
  [77, 13, 15, 0, 0], [34, 4, 12, 3, 0], [35, 22, 14, -9, 4],
  [36, 8, 16, 12, -11], [34, 5, 12, 1, 0], [34, 6, 13, 8, -6],
  [32, 7, 10, 2, 4], [34, 20, 10, -10, -4], [33, 9, 12, 4, -5],
  [35, 15, 13, 7, -3], [33, 10, 13, 0, 5],
];

const finishes = [
  ['#514958', '#14111b', '#09080d'], ['#784836', '#412318', '#21100d'],
  ['#bf8e59', '#825332', '#4e3021'], ['#ffe4a6', '#c89856', '#785434'],
  ['#ffae60', '#b4572d', '#562720'], ['#ffffff', '#e8e0e5', '#a4a4af'],
  ['#f6fbff', '#99a9b9', '#4a566d'], ['#fff7bf', '#dca234', '#74431a'],
  ['#ffd3ff', '#b546f6', '#6320ad'], ['#9af4f0', '#ba7de4', '#475c9b'],
];

const natural = finishes[1];

function drawBrow(context, shape, finish, preset) {
  const [width, arch, thickness, inner, outer] = shape;
  const left = -width;
  const right = width;
  const tip = thickness * .16;
  const ridge = Math.min(inner, outer) - arch;
  const path = path2d();
  path.moveTo(left, inner - thickness / 2);
  if (preset === 6) {
    path.lineTo(width * .18, ridge - thickness / 2);
    path.lineTo(right, outer - tip);
    path.lineTo(right, outer + tip);
    path.lineTo(width * .18, ridge + thickness / 2);
  } else {
    path.quadraticCurveTo(0, ridge * 1.45 - thickness / 2, right, outer - tip);
    path.quadraticCurveTo(right + 3, outer, right, outer + tip);
    path.quadraticCurveTo(0, ridge * 1.45 + thickness / 2, left, inner + thickness / 2);
  }
  path.quadraticCurveTo(left - thickness * .45, inner, left, inner - thickness / 2);
  path.closePath();

  const sheen = context.createLinearGradient(left * .2, ridge - thickness, right * .3, thickness + Math.max(inner, outer));
  sheen.addColorStop(0, finish[0]);
  sheen.addColorStop(.43, finish[1]);
  sheen.addColorStop(1, finish[2]);
  context.save();
  context.shadowColor = '#2e171380';
  context.shadowOffsetY = 2;
  context.shadowBlur = 4;
  context.fillStyle = sheen;
  context.fill(path);
  context.restore();

  context.save();
  context.clip(path);
  context.lineWidth = .9;
  for (let x = left; x <= right; x += preset === 7 ? 2 : 3.5) {
    const y = -arch * (1 - (x / width) ** 2);
    context.strokeStyle = x % 3 ? '#ffffff27' : '#17111e50';
    context.beginPath();
    context.moveTo(x - 5, y + thickness);
    context.quadraticCurveTo(x + 1, y, x + 9, y - thickness);
    context.stroke();
  }
  context.restore();

  if (preset === 13) {
    context.fillStyle = '#ff6298';
    context.fillRect(left + 5, -2, width * .75, 3);
    context.fillStyle = '#70f3df';
    context.fillRect(3, 4, width * .76, 3);
  }
}

export function drawEyebrows(canvas, pose, preset, extraLift = 0) {
  const {x, y, angle, widths} = eyePlacements[pose];
  const context = canvas.getContext('2d');
  const shape = shapes[preset] ?? shapes[0];
  const finish = finishes[preset - shapes.length] ?? natural;
  context.save();
  context.globalCompositeOperation = 'source-atop';
  context.translate(x, y);
  context.rotate(angle);

  if (preset === 9) {
    context.translate(0, -52 - extraLift);
    drawBrow(context, shape, finish, preset);
  } else {
    for (const [index, side] of [-1, 1].entries()) {
      let lift = 0;
      if (preset === 17 || preset === 18 || preset === 19) lift = side === 1 ? -17 : 3;
      context.save();
      context.translate(side * eyeSpacing, -52 + lift - extraLift);
      context.scale(side * widths[index], 1);
      drawBrow(context, shape, finish, preset);
      context.restore();
    }
  }
  context.restore();
}

// For references that include brows, trace each brow independently of the eye
// clip. The surrounding pencil pigment is keyed out below.
const suppliedBrows = {
  'hype-brows': [
    'M 455 364 C 455 345 478 319 507 318 C 520 317 531 322 533 333 Q 534 348 522 345 C 496 341 472 348 455 364 Z',
    'M 664 364 C 664 345 641 319 612 318 C 599 317 588 322 586 333 Q 585 348 597 345 C 623 341 647 348 664 364 Z',
  ],
  'original-natural-brows': [
    'M 455 395 C 454 386 468 368 486 368 C 507 366 532 377 534 391 Q 536 402 526 398 C 510 391 495 384 482 385 Q 466 384 455 395 Z',
    'M 664 395 C 665 386 651 368 633 368 C 612 366 587 377 585 391 Q 583 402 593 398 C 609 391 624 384 637 385 Q 653 384 664 395 Z',
  ],
  EYE005: [
    'M 462 385 C 461 364 481 347 510 344 C 522 342 531 349 530 360 C 530 367 526 368 517 368 C 493 365 473 376 462 385 Z',
    'M 658 386 C 659 365 639 348 610 344 C 598 342 590 349 591 360 C 591 367 595 368 604 368 C 628 365 647 376 658 386 Z',
  ],
  EYE006: [
    'M 455 388 C 455 376 468 369 480 370 C 504 371 516 393 538 396 C 552 397 548 420 535 421 C 516 423 499 401 481 393 C 472 388 463 390 455 388 Z',
    'M 664 388 C 664 376 651 369 639 370 C 615 371 603 393 581 396 C 567 397 571 420 584 421 C 603 423 620 401 638 393 C 647 388 656 390 664 388 Z',
  ],
  EYE007: [
    'M 450 379 C 452 369 465 365 477 370 C 502 380 518 406 535 412 C 546 411 551 419 550 430 C 548 443 537 439 529 434 C 507 422 491 397 469 385 Q 459 378 450 379 Z',
    'M 669 380 C 667 370 654 366 642 371 C 617 381 601 407 584 413 C 573 412 568 420 569 431 C 571 444 582 440 590 435 C 612 423 628 398 650 386 Q 660 379 669 380 Z',
  ],
  EYE008: [
    'M 458 377 C 456 357 475 330 501 329 C 519 329 533 341 534 355 Q 535 365 524 362 C 510 355 500 351 487 355 C 472 359 465 369 458 377 Z',
    'M 662 377 C 664 357 645 330 619 329 C 601 329 587 341 586 355 Q 585 365 596 362 C 610 355 620 351 633 355 C 648 359 655 369 662 377 Z',
  ],
  EYE009: [
    'M 460 393 C 458 371 480 351 511 349 C 522 347 529 353 529 366 C 530 373 524 375 515 374 C 489 372 472 382 460 393 Z',
    'M 657 395 C 659 373 637 352 606 350 C 595 348 588 354 588 367 C 587 374 593 376 602 375 C 628 373 645 384 657 395 Z',
  ],
  EYE010: [
    'M 455 393 C 455 380 467 368 480 367 C 507 366 519 387 538 392 C 550 393 551 413 536 416 C 519 418 501 398 483 392 C 471 387 463 393 455 393 Z',
    'M 664 393 C 664 380 652 368 639 367 C 612 366 600 387 581 392 C 569 393 568 413 583 416 C 600 418 618 398 636 392 C 648 387 656 393 664 393 Z',
  ],
};

const matchedPresets = {
  EYE002: 8, EYE003: 4, EYE004: 5, EYE005: 10, EYE006: 14,
  EYE007: 12, EYE008: 16, EYE009: 15, EYE010: 14,
};

export function drawMatchingEyebrows(canvas, pose, eyeId, source) {
  if (source && suppliedBrows[eyeId]) drawSuppliedEyebrows(canvas, source, eyeId);
  else drawEyebrows(canvas, pose, matchedPresets[eyeId] ?? 0, source ? 37 : 0);
}

// Highest visible rim in the straight reference frame for each supplied eye.
const rimTop = {
  EYE001: 384, EYE002: 400, EYE003: 384, EYE004: 389, EYE005: 430,
  EYE006: 408, EYE007: 412, EYE008: 382, EYE009: 425, EYE010: 426,
};

export function drawSelectedBrows(canvas, pose, layer, source, eyeId) {
  const top = rimTop[eyeId] ?? 426;
  if (layer.clip) {
    const offset = Math.min(0, top - 408);
    drawSuppliedEyebrows(canvas, source, layer.clip, offset);
    return;
  }
  const preset = Number(layer.id.slice(3)) - 1;
  const [, , thickness, inner, outer] = shapes[preset] ?? shapes[0];
  const lowerEdge = Math.max(inner + thickness / 2, outer + thickness * .16);
  const lift = Math.max(0, Math.ceil(413 + lowerEdge + 9 - top));
  drawEyebrows(canvas, pose, preset, lift);
}

export function drawSuppliedEyebrows(canvas, source, clip, offsetY = 0) {
  const paths = suppliedBrows[clip];
  const x = 450;
  const y = clip === 'hype-brows' ? 314 : 320;
  const layer = createSurface();
  layer.width = 224;
  layer.height = 124;
  const context = layer.getContext('2d', {willReadFrequently: true});
  const outline = path2d();
  for (const path of paths) outline.addPath(path2d(path));
  const target = canvas.getContext('2d');
  drawFaceRelief(target, source, outline, [446, 321, 230, 123], [317, 499], 5, referencePaint, offsetY);
  context.save();
  context.translate(-x, -y);
  context.clip(outline);
  context.drawImage(source, 0, 0);
  context.restore();

  const brow = context.getImageData(0, 0, layer.width, layer.height);
  for (let offset = 0; offset < brow.data.length; offset += 4) {
    const red = brow.data[offset];
    const green = brow.data[offset + 1];
    const blue = brow.data[offset + 2];
    const gold = referencePaint(red, green, blue);
    brow.data[offset + 3] *= 1 - gold;
  }
  context.putImageData(brow, 0, 0);
  target.save();
  target.globalCompositeOperation = 'source-atop';
  target.drawImage(layer, x, y + offsetY);
  target.restore();
}
