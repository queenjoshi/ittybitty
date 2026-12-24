// Section 4, in blueprint order. The expansion registries are never enumerated by the UI.
export const gestureJacket=layer=>['CLT004','CLT005','CLT008'].includes(layer?.id);
export function supportsSleeves(outfit,expression) {
  return !!expression && (gestureJacket(outfit) || !!outfit?.sleeves?.[expression.id]);
}

const femaleStyles = ['Original Round','Almond','Upturned','Downturned','Sleepy','Focused','Fierce','Wide Open','Relaxed','Squinting'];
function femaleLayers(prefix) {
  return femaleStyles.map((name,index)=>({name,id:prefix+String(index+1).padStart(3,'0')}));
}

export const starter = {
  'Body Colour': [
    'Blue','Dark Blue','Red','Purple','Yellow','Orange','Green','Dark Green','Black','White',
    'Neon Blue','Neon Pink','Neon Purple','Neon Yellow','Neon Orange','Neon Green',
  ].map(name=>({name,colour:name.toLowerCase().replace(' ','-')})),
  'Body Finish': [
    {name:'Classic Red', colour:'red'},
    {id:'BDY002', name:'Polka-Dot Pink', colour:'polka-pink'},
    {id:'BDY003', name:'Sky Blue Striped', colour:'sky'},
    {name:'Floral', pattern:'PAT005'},
    {name:'Stealth Matte Black', colour:'black', finish:'MAT002'},
    {name:'Neon Acid', colour:'neon-lime'},
  ],
  'Eraser Colour': [
    {name:'Standard Pink', swatch:'#ff6487'},
    {name:'Blackout', finish:'ERA002', swatch:'#24232b'},
    {name:'Crimson Red', finish:'ERA003', swatch:'#c82441'},
    {name:'Electric Blue', finish:'ERA004', swatch:'#306dff'},
    {name:'Neon Purple', finish:'ERA005', swatch:'#ad45f9'},
  ],
  'Eraser Band': [{name:'Gold Metal Band', finish:'BND001'}],
  'Eye Colour': [
    {name:'Original'},
    {name:'Brown', swatch:'#98552b'},
    {name:'Blue', swatch:'#247bff'},
    {name:'Purple', swatch:'#a650ee'},
  ],
  Eyes: [
    {name:'Confident', eyeLayer:'EXP008'}, {name:'Wide-Eyed', eyeLayer:'EXP010'},
    {name:'Designer Shades', overlay:'designer-shades'},
    {name:'Wild Stare', overlay:'wild-stare', withMouth:'wild-stare-with-mouth'},
    {name:'Cyber Visor', overlay:'cyber-visor', withMouth:'cyber-visor-with-mouth'}, {name:'Wink', overlay:'wink', withMouth:'wink-with-mouth'},
  ],
  'Female Eyes': femaleLayers('EYE'),
  'Female Brows': femaleLayers('BRW'),
  Mouths: [
    {name:'Grin', id:'MTH002', overlay:'grin'}, {name:'Smirk', id:'MTH003', mouthLayer:'EXP008'},
    {name:'Feral Snarl', id:'MTH013', overlay:'feral-snarl'}, {name:'Bubble Gum', id:'MTH025', overlay:'bubble-gum'},
    {name:'Gold Grill', id:'MTH021', overlay:'gold-grill'}, {name:'Neutral', id:'MTH004', overlay:'neutral'},
  ],
  Expressions: [
    {name:'Chill', id:'EXP001', femaleStyle:8},
    {name:'Hype', id:'EXP002', femaleStyle:7},
    {name:'Fierce', id:'EXP003', femaleStyle:6},
    {name:'Glitch', id:'EXP004', femaleStyle:2},
    {name:'Focused', id:'EXP005', femaleStyle:5},
    {name:'Relaxed', id:'EXP006', femaleStyle:9},
    {name:'Confident Grin', id:'EXP021', baseExpression:'EXP008', defaultMouth:{overlay:'grin'}, femaleStyle:1},
    {name:'Happy', id:'EXP007', femaleStyle:0},
    {name:'Confident', id:'EXP008', femaleStyle:1},
    {name:'Cool', id:'EXP009', femaleStyle:9},
    {name:'Excited', id:'EXP010', femaleStyle:7},
    {name:'Angry', id:'EXP011', femaleStyle:6},
    {name:'Confused', id:'EXP012', femaleStyle:1},
    {name:'Surprised', id:'EXP013', femaleStyle:7},
    {name:'Mischievous', id:'EXP014', femaleStyle:2},
    {name:'Sad', id:'EXP015', femaleStyle:3},
    {name:'Love', id:'EXP016', femaleStyle:0},
    {name:'Thinking', id:'EXP017', femaleStyle:5},
    {name:'Celebration', id:'EXP018', femaleStyle:7},
    {name:'Greeting', id:'EXP019', femaleStyle:0},
    {name:'Sleepy', id:'EXP020', femaleStyle:4},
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
  chosen=compatibleClothing(chosen);
  const outfit=chosen.Clothing ?? chosen.Accessories;
  if(outfit?.fittedLayer){
    return {...chosen,fullSleeve:false,'Hand Gesture':chosen['Hand Gesture'] ?? chosen.Expressions ?? starter.Expressions[0]};
  }
  if(gestureJacket(outfit)){
    const hand=chosen['Hand Gesture'] ?? chosen.Expressions ?? starter.Expressions[0];
    return {...chosen,fullSleeve:supportsSleeves(outfit,hand),'Hand Gesture':hand};
  }
  if (!chosen.Accessories?.sleeves) return chosen;
  return {...chosen, fullSleeve:true, Expressions:chosen.Expressions || starter.Expressions[1]};
}

export function femaleFace(expression) {
  const index=expression?.femaleStyle ?? 0;
  return {'Female Eyes':starter['Female Eyes'][index],'Female Brows':starter['Female Brows'][index]};
}

// Keep legacy artwork available to previously saved portraits only.
const freeExpressions=starter.Expressions.filter(item=>
  ['EXP001','EXP002','EXP003','EXP004','EXP005','EXP006','EXP021'].includes(item.id));
export const freeLayers={
  'Body Colour':starter['Body Colour'],
  'Body Finish':starter['Body Finish'],
  'Eraser Colour':starter['Eraser Colour'],
  'Eye Colour':starter['Eye Colour'],
  Expressions:freeExpressions,
  'Female Hair':[{id:'auburn-waves',name:'Auburn Waves'},{id:'copper-waves',name:'Copper Waves'},{id:'caramel-bob',name:'Caramel Bob'}],
  'Hand Gesture':freeExpressions,
  Headwear:[{id:'christmas',name:'Christmas Hat'},{id:'jester-gold',name:'Jester Hat'},{id:'royal-blue',name:'Royal Blue Cap'}],
  Clothing:[{id:'CLT008',name:'Cardigan'},{id:'CLT069',name:'Pink Floral Sundress',femaleOnly:true,fittedLayer:'CLT069',defaultGesture:'EXP003'},
    {id:'CLT070',name:'Purple Tulle Dress',femaleOnly:true,fittedLayer:'CLT070',defaultGesture:'EXP001',presets:['EXP001','EXP002','EXP003','EXP004','EXP005','EXP006','EXP021']},
    {id:'CLT071',name:'Midnight Stars Dress',femaleOnly:true,fittedLayer:'CLT071',defaultGesture:'EXP021'},
    {id:'CLT072',name:'Ruby Velvet Dress',femaleOnly:true,fittedLayer:'CLT072',defaultGesture:'EXP021'}],
  Mouths:starter.Mouths,
};

export function availableClothing(female) {
  return freeLayers.Clothing.filter(item=>female || !item.femaleOnly);
}

export function compatibleClothing(chosen) {
  if(chosen.female || !chosen.Clothing?.femaleOnly)return chosen;
  const {Clothing,jacketPacks,...rest}=chosen;
  return rest;
}

export function defaultDress(chosen) {
  if (chosen.Clothing || chosen.Accessories?.id || chosen.Memes?.pencilCostume) return null;
  if (!chosen.Expressions && !chosen['Hand Gesture']) return null;
  return chosen.female ? 'white-flare' : 'white-dress';
}
