import {createCanvas,Path2D,loadImage} from '@napi-rs/canvas';
import {readShare} from '../../../lab/share.mjs';
import {dressed} from '../../../launch/looks';
import {composeStarterFrame} from '../../../lab/compose';
import {useNativeCanvas} from '../../../lab/drawing.mjs';

export const runtime='nodejs';

// Fetch only registry artwork from a trusted origin. The full asset library
// exceeds the serverless bundle budget when included as local files.
useNativeCanvas({createCanvas,Path2D,async load(src){
  if(!src.startsWith('/itty/'))throw Error('Unexpected asset');
  const origin=process.env.NEXT_PUBLIC_SITE_URL || 'https://ittybitty.thehouseofjoshi.com';
  const response=await fetch(new URL(src,origin),{signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Missing artwork: '+src);
  return loadImage(Buffer.from(await response.arrayBuffer()));
}});

export async function GET(request,{params}){
  const look=readShare((await params).code);
  if(!look)return new Response(null,{status:404});
  const {pose,chosen,bg,pack}=look;
  if(new URL(request.url).searchParams.get('format')==='portrait'){
    const frame=await composeStarterFrame(pose,dressed(chosen,pack));
    const ctx=frame.getContext('2d');
    ctx.globalCompositeOperation='destination-over';
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,frame.width,frame.height);
    return new Response(await frame.encode('png'),{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=86400'}});
  }
  const [frame,logo]=await Promise.all([
    composeStarterFrame(pose,dressed(chosen,pack)),
    loadImage(process.cwd()+'/public/itty/itty-bitty-logo.png'),
  ]);
  const card=createCanvas(1200,630);
  const ctx=card.getContext('2d');
  ctx.fillStyle=bg;
  ctx.fillRect(0,0,1200,630);
  ctx.drawImage(logo,48,40,208,208);
  ctx.drawImage(frame,354,8,492,615);
  return new Response(await card.encode('jpeg',94),{headers:{
    'Content-Type':'image/jpeg','Cache-Control':'public, max-age=86400, s-maxage=604800',
  }});
}
