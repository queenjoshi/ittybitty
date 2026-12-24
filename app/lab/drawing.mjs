// The server renderer installs native equivalents in its own module graph.
let native;
export function useNativeCanvas(renderer){native=renderer;}
export function createSurface(){
  return native ? native.createCanvas(1,1) : document.createElement('canvas');
}
export function path2d(...args){
  const Path=native?.Path2D || globalThis.Path2D;
  return new Path(...args);
}
export async function decodeArt(src){
  if(native)return native.load(src);
  const image=new Image();
  image.src=src;
  await image.decode();
  return image;
}
