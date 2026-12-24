const sharp=require('sharp');
const {canvas:{width,height}}=require('./anchors.json');
// Trace the hair only, excluding the face, gold band, shoulders and gloves.
const path=`M375 428 C379 351 395 270 444 234
C501 188 574 172 617 225 Q660 207 693 246
C728 285 745 361 752 429 Q753 441 753 458
C754 527 726 565 684 562 L701 554
C672 566 638 556 628 532 Q641 546 665 543
Q648 541 642 535 C684 545 678 471 676 382
C658 313 632 277 602 276 Q541 265 519 289
C495 317 477 363 450 386 C444 477 446 554 514 526
Q504 540 475 542 Q503 552 519 544
Q494 571 429 554 C382 541 372 507 375 428Z`;
const styles={
  'chestnut-bob':path,
  'swept-bob':`M368 428 Q370 394 385 374 Q366 370 360 354 Q377 367 389 364
  C414 276 445 210 549 187 Q611 175 628 225
  C700 193 727 317 759 429 C769 529 728 570 654 560
  Q629 559 616 540 Q640 553 664 529 Q678 518 680 498
  L680 383 Q665 263 585 275 Q521 337 454 377
  Q445 406 450 495 Q463 556 518 541 Q496 572 414 552 Q350 534 368 428Z`,
  'chestnut-waves':`M367 432 Q363 392 381 373 C408 270 440 221 524 197 Q602 175 632 236
  C709 212 734 347 757 424 Q789 542 702 575 Q688 596 727 629
  C775 662 742 713 712 725 Q726 747 748 726 Q737 759 687 742
  L682 585 Q638 568 651 535 Q684 493 682 440 Q680 252 539 277
  L512 291 Q482 372 451 393 Q436 492 480 531
  C535 576 520 622 496 650 Q556 727 468 758 Q457 799 500 783
  Q491 802 460 804 Q440 846 396 820 Q416 826 424 813
  Q325 793 359 719 Q302 708 319 658 Q332 708 378 669
  Q360 607 427 561 L402 555 Q377 566 355 567 Q333 530 353 493Z`,
  'fringe-bob':`M462 510 Q502 293 620 291 Q775 276 833 433
   C923 620 744 629 736 587 Q796 612 775 454
   Q742 418 689 427 Q592 434 554 391
   Q532 457 532 567 Q544 598 569 583 C554 639 444 600 462 510Z`,
  'bow-waves':`M472 239 Q481 211 554 243 L589 232 Q653 127 665 222 L679 244 Q760 247 789 312
  C877 351 878 473 930 622 Q1076 772 1030 911 Q950 993 1033 976
  Q1024 1033 959 989 Q1038 1096 948 1126 Q998 1089 946 1051
  C977 1110 844 1181 928 1173 Q909 1235 837 1174 Q827 1232 880 1221
  Q847 1250 798 1216 L790 491 Q750 310 662 329 Q604 319 570 417 L526 481
  L526 605 Q574 703 526 760 L527 1202 Q494 1256 447 1238
  Q501 1240 489 1161 Q429 1261 398 1168 Q454 1226 450 1145
  C336 1111 282 1057 362 981 Q280 999 302 927 Q315 1002 355 947
  C170 743 380 709 398 541 Q418 348 483 301Z`
};
(async()=>{for(const [id,path] of Object.entries(styles)){
  const {data,info}=await sharp('artwork/originals/'+id+'.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const w=info.width,h=info.height;
  const mask=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path d="${path}" fill="white"/></svg>`);
  const alpha=await sharp(mask).extractChannel('alpha').raw().toBuffer();
  const bow=id==='bow-waves';
  for(let p=0;p<alpha.length;p++){
    const i=p*4,x=p%w,y=Math.floor(p/w);
    const r=data[i],g=data[i+1],b=data[i+2];
    const paper=w>1200 && (bow || x<492 || x>824) && (g>170 && b>150 && r-b<54);
    const gold=(w<1200 || (y>390 && x>525 && x<790)) && g>1.8*b+15 && r>110 && g>75;
    data[i+3]=gold||paper?0:alpha[p];
  }
  if(bow){
    // Extend the visible curls outwards through the reference's raised arms.
    for(let y=380;y<850;y++)for(const sign of [-1,1]){
      const w0=Math.min(1,(y-380)/60,(850-y)/125);
      const weight=w0*w0*(3-2*w0);
      const inside=sign<0?503:816;
      const limit=sign<0?466:847;
      const t=Math.max(0,Math.min(1,(y-533)/317));
      const outer=656+sign*(215+168*t*t*(3-2*t)+14*Math.sin((y-380)/50));
      for(let x=Math.round(outer);sign*(x-inside)>0;x-=sign){
        const from=Math.round(x+weight*(inside+(x-inside)*(limit-inside)/(outer-inside)-x));
        const i=4*(y*w+x),j=4*(y*w+from);
        data.copy(data,i,j,j+4);
      }
      for(let x=Math.round(outer)+sign;sign*(x-656)<450;x+=sign)data[4*(y*w+x)+3]=0;
    }
  }
  await sharp(data,{raw:info}).resize(width,height,{fit:'fill'}).png().toFile('public/itty/hair/straight/'+id+'.png');
}})();
