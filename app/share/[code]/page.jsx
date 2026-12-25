import {notFound} from 'next/navigation';
import Lab from '../../lab/page';
import {readShare} from '../../lab/share.mjs';
import {siteOrigin} from '../../origin';

export async function generateMetadata({params}){
  const {code}=await params;
  if(!readShare(code))notFound();
  const url=new URL('/share/'+code,await siteOrigin()).href;
  const title='Meet my Itty · Itty Bitty';
  const description='Open this look in Itty Lab and make it your own.';
  const images=[{url:url+'/image?v=gold-band',width:1200,height:630,alt:'My customized Itty'}];
  return {title,description,robots:{index:false},
    openGraph:{type:'website',url,title,description,images},
    twitter:{card:'summary_large_image',title,description,images}};
}

export default async function Shared({params}){
  const {code}=await params;
  if(!readShare(code))notFound();
  return <Lab key={code} sharedCode={code}/>;
}
