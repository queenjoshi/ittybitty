import {createPublicClient,http,isAddress} from 'viem';
import {base} from 'viem/chains';
import {contract,abi,restoreLook} from '../../launch/chain.mjs';
import {packFor} from '../../launch/ledger.mjs';
import {decodeFreeLook} from '../../launch/looks.js';
import {shareCode} from '../../lab/share.mjs';

export async function GET(request,{params}){
  const {id}=await params;
  if(!/^[1-9]\d{0,76}$/.test(id))return new Response(null,{status:404});
  const origin=process.env.NEXT_PUBLIC_SITE_URL;
  const rpc=process.env.BASE_RPC_URL;
  if(!rpc||!origin||!contract||!isAddress(contract))return new Response(null,{status:503});
  try{
    const client=createPublicClient({chain:base,transport:http(rpc,{retryCount:0})});
    const read=(functionName,...args)=>client.readContract({address:contract,abi,functionName,args});
    if(await client.getChainId()!==base.id)throw Error('Wrong network');
    if(BigInt(id)>await read('totalSupply'))return new Response(null,{status:404});
    const [raw,keys]=await read('styleOf',BigInt(id));
    const look=restoreLook(raw,keys);
    const code=look && shareCode(look.pose,decodeFreeLook(look),look.bg,look.pack);
    const url=path=>new URL(path,origin).href;
    const attributes=look?Object.entries({Pose:look.pose,Background:look.bg,...look.traits}).map(([trait_type,value])=>({trait_type,value})):[];
    if(look)for(const key of [look.pack,...Object.values(look.denimPacks||{})]){
      if(key)attributes.push({trait_type:'Expansion',value:packFor(key).name});
    }
    return Response.json({name:'Itty #'+id,description:'Itty Bitty by The House of Joshi',
      image:url(code?'/share/'+code+'/image?format=portrait':'/itty/straight.webp'),
      external_url:url(code?'/share/'+code:'/lab?itty='+id),attributes
    },{headers:{'Cache-Control':'public, max-age=15'}});
  }catch{return new Response(null,{status:503});}
}
