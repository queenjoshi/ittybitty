import {createSurface,path2d} from './drawing.mjs';
import {drawContactShadow} from './contact-shadow';
import {referencePaint, smoothstep} from './face-relief';
import {shoulderAnchors} from './shoulder-anchors';

const {left, right} = shoulderAnchors.straight;

const suppliedClothing = {
  'sleeveless-denim-clothing': `M 445 530 C 470 549 498 570 521 588 C 536 598 586 597 601 587 C 627 566 651 547 675 530
    Q ${right.x + 5} ${right.y - 17} 683 562 C 678 594 680 637 689 661 Q 694 671 691 681
    C 689 709 676 738 679 766 Q 682 789 687 807
    Q 692 824 693 844 L 689 858 C 665 874 611 880 560 882
    C 507 881 454 875 431 860 L 428 845 Q 428 819 436 799
    C 440 775 440 752 435 731 Q 430 710 430 681 Q 428 671 431 663
    C 441 636 444 598 438 565 Q ${left.x - 4} ${left.y - 21} 445 530 Z`,

  'denim-jacket-clothing': `M 439 531 C 462 547 495 571 520 588 C 535 598 584 598 600 589 C 627 571 655 546 675 530
    L ${right.x + 18} ${right.y - 6} C ${right.x + 12} ${right.y + 28} ${right.x + 11} ${right.y + 65} 687 659
    Q 687 685 691 715 Q 684 745 678 769 Q 677 787 684 810 L 690 839 L 686 857 L 684 867
    Q 666 884 561 887 Q 457 885 434 872 L 432 853 L 426 842 Q 436 799 439 777 Q 431 743 425 719
    Q 431 689 432 659 C ${left.x - 11} ${left.y + 65} ${left.x - 12} ${left.y + 28} ${left.x - 21} ${left.y - 1} Z`,
};

// Shared sleeveless envelope for the shoulder area. A garment may extend
// below the armholes, but no clothing can occupy the upper-arm region.
export function clipSleevelessOutfit(context, pose, raisedCollar = false) {
  const {left, right} = shoulderAnchors[pose];
  const collarHeight = raisedCollar ? 120 : 94;
  const collarWidth = raisedCollar ? 60 : 35;
  const armhole = path2d(`M ${left.x - collarWidth} ${left.y - collarHeight}
    H ${right.x + collarWidth}
    L ${right.x + 22} ${right.y - 10}
    Q ${right.x + 15} ${right.y + 44} ${right.x + 18} ${right.y + 132}
    L 1122 ${right.y + 182} V 1402 H 0 V ${left.y + 182}
    L ${left.x - 24} ${left.y + 132}
    Q ${left.x - 15} ${left.y + 44} ${left.x - 24} ${left.y - 10} Z`);
  context.clip(armhole);
}

export function drawSuppliedClothing(context, source, clip) {
  const x = 400;
  const y = 527;
  const canvas = createSurface();
  canvas.width = 311;
  canvas.height = 365;
  const layer = canvas.getContext('2d', {willReadFrequently: true});
  layer.save();
  layer.translate(-x, -y);
  layer.clip(path2d(suppliedClothing[clip]));
  layer.drawImage(source, 0, 0);

  // The reference gloves cover narrow strips at the shoulders. Fill those
  // occlusions with neighbouring garment pixels from the same reference.
  const occlusions = clip === 'denim-jacket-clothing' ? [
    ['M 420 563 Q 443 570 443 585 Q 444 596 438 601 Q 445 607 440 620 Q 444 637 436 649 Q 429 657 418 658 Z', 447, 419],
    ['M 698 563 Q 675 570 675 585 Q 674 596 680 601 Q 673 607 678 620 Q 674 637 682 649 Q 689 657 700 658 Z', 648, 674],
  ] : [];
  for (const [path, sampleX, targetX] of occlusions) {
    layer.save();
    layer.clip(path2d(path));
    layer.drawImage(source, sampleX, 560, 24, 102, targetX, 560, 29, 102);
    layer.restore();
  }
  layer.restore();

  const frame = layer.getImageData(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < canvas.height; row++) {
    for (let col = 0; col < canvas.width; col++) {
      const yy = row + y;
      const xx = col + x;
      // Key pencil colour at the neckline and sleeve openings. Leave the
      // gold buttons, stitching and HOJ thread within the jacket untouched.
      const sleeveEdge = yy >= 645 && yy < 735 && (xx < 435 || xx > 683);
      if (yy > 616 && !sleeveEdge) continue;
      const index = (row * canvas.width + col) * 4;
      const red = frame.data[index], green = frame.data[index + 1], blue = frame.data[index + 2];
      const armShadow = sleeveEdge
        ? smoothstep(11, 33, green - blue) * smoothstep(22, 55, red - blue)
        : 0;
      frame.data[index + 3] *= 1 - Math.max(armShadow, referencePaint(red, green, blue));
    }
  }
  layer.putImageData(frame, 0, 0);
  drawContactShadow(context, canvas, x, y, 9, .23);
  context.drawImage(canvas, x, y);
}
