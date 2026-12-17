// Section 4, in blueprint order. The expansion registries are never enumerated by the UI.
export function supportsSleeves(outfit,expression) {
  return !!expression && (outfit?.id==='CLT004' || !!outfit?.sleeves?.[expression.id]);
}

export const starter = {
  'Body Finish': [
    {name:'Classic Red', colour:'red'},
    {id:'BDY002', name:'Polka-Dot Pink', colour:'polka-pink'},
    {id:'BDY003', name:'Sky Blue Striped', colour:'sky'},
    {name:'Floral', pattern:'PAT005'},
    {name:'Stealth Matte Black', colour:'black', finish:'MAT002'},
    {name:'Neon Acid', colour:'neon-lime'},
  ],
  'Eraser Band': [
    {name:'Standard Pink'}, {name:'Blackout', finish:'ERA002'},
    {name:'Crimson Red', finish:'ERA003'}, {name:'Electric Blue', finish:'ERA004'},
    {name:'Gold Metal Band', finish:'BND001'}, {name:'Neon Purple', finish:'ERA005'},
  ],
  Eyes: [
    {name:'Confident', eyeLayer:'EXP008'}, {name:'Wide-Eyed', eyeLayer:'EXP010'},
    {name:'Designer Shades', overlay:'designer-shades'},
    {name:'Wild Stare', overlay:'wild-stare', withMouth:'wild-stare-with-mouth'},
    {name:'Cyber Visor', overlay:'cyber-visor', withMouth:'cyber-visor-with-mouth'}, {name:'Wink', overlay:'wink', withMouth:'wink-with-mouth'},
  ],
  Mouths: [
    {name:'Grin', id:'MTH002', overlay:'grin'}, {name:'Smirk', id:'MTH003', mouthLayer:'EXP008'},
    {name:'Feral Snarl', id:'MTH013', overlay:'feral-snarl'}, {name:'Bubble Gum', id:'MTH025', overlay:'bubble-gum'},
    {name:'Gold Grill', id:'MTH021', overlay:'gold-grill'}, {name:'Neutral', id:'MTH004', overlay:'neutral'},
  ],
  Expressions: [
    {name:'Chill', id:'EXP001'}, {name:'Hype', id:'EXP002'},
    {name:'Fierce', id:'EXP003'}, {name:'Glitch', id:'EXP004'},
    {name:'Focused', id:'EXP005'}, {name:'Relaxed', id:'EXP006'},
  ],
  Accessories: [
    {name:'None'}, {name:'Puffer Coat', id:'CLT012', sleeves:{
      EXP001:{back:'chill-puffer-sleeves'},
      EXP002:{back:'hype-puffer-sleeves',front:'hype-puffer-gloves'},
      EXP003:{back:'fierce-puffer-back',front:'fierce-puffer-front'},
      EXP004:{back:'glitch-puffer-back',front:'glitch-puffer-front'},
      EXP005:{back:'focused-puffer-back',front:'focused-puffer-front'},
      EXP006:{back:'chill-puffer-sleeves'},
    }},
    {name:'Bomber Jacket', draft:'bomber', preview:true}, {name:'Denim Jacket', id:'CLT004', legacyName:'Denim Vest'},
    {name:'Gold Joshi Medallion', draft:'medallion', preview:true},
    {name:'Dollar Chain', draft:'dollar', preview:true},
  ],
  'Motion Effects': [
    {name:'Static'}, {name:'Neon Glow Pulse', css:'pulse'}, {name:'Particle Dust', css:'dust'},
    {name:'Glitch Overlay', css:'glitch'}, {name:'Floating Bob', css:'bob'}, {name:'Gold Shimmer', css:'gold'},
  ],
};

export function withCoat(chosen) {
  if (!chosen.Accessories?.sleeves && chosen.Accessories?.id!=='CLT004') return chosen;
  return {...chosen, fullSleeve:true, Expressions:chosen.Expressions || starter.Expressions[1]};
}
