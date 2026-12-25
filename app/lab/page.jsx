import Lab from './Lab';
import {siteOrigin} from '../origin';
import {readLabLink,labLink} from './links.mjs';
import {shareCode} from './share.mjs';

export async function generateMetadata({searchParams}){
  const params=new URLSearchParams();
  for(const [name,input] of Object.entries(await searchParams)){
    for(const value of [].concat(input))params.append(name,value);
  }
  if(!params.size||params.has('itty'))return {};
  const {pose,chosen,bg,pack}=readLabLink(params);
  const origin=await siteOrigin();
  const url=new URL(labLink(pose,chosen,bg,pack),origin).href;
  const image=new URL('/share/'+shareCode(pose,chosen,bg,pack)+'/image',origin).href;
  const title='Meet my Itty · Itty Bitty';
  const images=[{url:image,width:1200,height:630,alt:'My customized Itty'}];
  return {title,openGraph:{title,url,images},twitter:{card:'summary_large_image',title,images}};
}

export default function Page(){return <Lab/>;}
