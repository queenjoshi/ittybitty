import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {artifact} from './build.mjs';

const files=new Map([
  ['/', ['text/html; charset=utf-8',readFileSync('deploy.html')]],
  ['/contract.json',['application/json',JSON.stringify(artifact)]],
  ['/ethers.js',['text/javascript',readFileSync('node_modules/ethers/dist/ethers.min.js')]]
]);
createServer((req,res)=>{
  if(req.headers.host!=='127.0.0.1:8787'||req.method!=='GET'||!files.has(req.url)){
    res.writeHead(404).end();return;
  }
  const [type,data]=files.get(req.url);
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store',
    'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; style-src 'unsafe-inline'; script-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'"});
  res.end(data);
}).listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787'));
