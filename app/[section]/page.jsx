import Info,{guides} from "../info";
export async function generateMetadata({params}){const {section}=await params; if(Object.hasOwn(guides,section))return {title:guides[section][0]+" · Itty Bitty"};}
import Launch from '../launch/dashboard';
import {notFound} from 'next/navigation';
const pages=['mint','inventory','expansions','wins','vault','tournament'];
export function generateStaticParams(){return pages.concat(Object.keys(guides)).map(section=>({section}));}
export default async function Page({params}){
  const {section}=await params;
  if(Object.hasOwn(guides,section))return <Info slug={section}/>;
  if(!pages.includes(section))notFound();
  return <Launch section={section}/>;
}
