// Browser-only launch rehearsal. All amounts are integers (ETH in milli-ETH).
export const KEY='itty.launch.demo.v5';
export const DAY=86400000;
export const packs=[
  {name:'Snowflakes',id:'PAT028',price:150,points:10,series:'Seasonal'},
  {name:'Celestial',id:'PAT022',price:150,points:15,series:'Standard'},
  {name:'Art Deco',id:'PAT035',price:400,points:30,series:'Designer'},
  {name:'Dragon Scales',id:'PAT014',price:400,points:35,series:'Luxury'},
];
export const packFor=id=>packs.find(p=>p.id===id);
export const score=token=>token.bound.reduce((sum,id)=>sum+packFor(id).points,0);
const wallet=()=>({eth:1000,king:2000,queen:2000,credits:0,passes:0,packs:[]});
export function fresh(now=Date.now()){
  return {wallets:[wallet(),wallet()],user:0,pool:200,tokens:[],round:1,ends:now+DAY,entries:[],last:null,revision:0};
}
export function standings(s){
  return s.entries.map(id=>s.tokens.find(t=>t.id===id)).map(t=>({id:t.id,points:score(t)}))
    .sort((a,b)=>b.points-a.points||a.id-b.id);
}
function check(ok,reason){if(!ok)throw Error(reason)}
export function apply(input,a,now=Date.now()){
  const s=structuredClone(input);
  const w=s.wallets[s.user];
  const token=s.tokens.find(t=>t.id===a.id);
  const active=token && token.owner===s.user && !token.retired;
  const pack=packFor(a.pack);
  function debit(cost){
    check(w.king>=cost && w.queen>=cost,'Insufficient demo KING or QUEEN.');
    w.king-=cost;w.queen-=cost;
  }
  switch(a.type){
    case 'switch':s.user=1-s.user;break;
    case 'mint':
    case 'house':
    case 'claim':
      if(a.type==='mint'){check(w.eth>=25,'Insufficient demo ETH.');w.eth-=25;}
      if(a.type==='house'){check(s.pool>0,'No House mints left.');s.pool--;}
      if(a.type==='claim'){check(w.credits>0,'No available credit.');w.credits--;}
      s.tokens.push({id:s.tokens.length+1,owner:s.user,source:a.type,created:now,bound:[],wins:[],look:null,retired:false});
      break;
    case 'buy':
      check(pack,'Unknown pack.');
      debit(pack.price);w.packs.push(pack.id);break;
    case 'send':
    case 'bind':{
      const index=w.packs.indexOf(a.pack);
      check(pack && index>=0,'This pack is no longer available.');
      if(a.type==='bind'){
        check(active,'Choose an active Itty.');
        check(!token.bound.includes(pack.id),'Already attached to this Itty.');
        check(!s.entries.includes(token.id)||now<s.ends,'Start a new round before changing this entry.');
        token.bound.push(pack.id);
      }else s.wallets[1-s.user].packs.push(pack.id);
      w.packs.splice(index,1);break;
    }
    case 'save':
      check(active,'Choose an active Itty.');
      check(a.look && (!a.look.pack || token.bound.includes(a.look.pack)),'Pack must be attached first.');
      check(JSON.stringify(token.look)!==JSON.stringify(a.look),'This look is already saved.');
      if(token.look){
        if(w.passes)w.passes--;else debit(50);
      }
      token.look=a.look;break;
    case 'register':
      check(active && now<s.ends,'Registration is closed or the Itty is inactive.');
      check(!s.entries.includes(token.id),'Already registered.');
      s.entries.push(token.id);break;
    case 'next':
      check(now>=s.ends,'The current round is still open.');
      s.last={round:s.round,rankings:standings(s)};
      s.round++;s.ends=now+DAY;s.entries=[];break;
    case 'pass':w.passes++;break;
    case 'win':
      check(active,'Only active Itties can earn wins.');
      token.wins.push(now);
      if(token.wins.length===52){
        token.retired=true;token.retiredAt=now;w.credits++;
      }
      break;
    default:throw Error('Unknown action.');
  }
  s.revision++;
  return s;
}
