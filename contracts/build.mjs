import fs from 'node:fs';
import solc from 'solc';
const sources = {};
function include(file) {
  const content = fs.readFileSync(file === 'IttyBitty.sol' ? file : 'node_modules/'+file,'utf8');
  sources[file] = {content};
  return {contents:content};
}
include('IttyBitty.sol');
const input = {language:'Solidity',sources,settings:{
  optimizer:{enabled:true,runs:200},evmVersion:'cancun',
  outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}
}};
const result = JSON.parse(solc.compile(JSON.stringify(input),{import:include}));
for (const issue of result.errors ?? []) console.error(issue.formattedMessage);
if (result.errors?.some(e=>e.severity==='error')) throw Error('Compilation failed');
const contract=result.contracts['IttyBitty.sol'].IttyBitty;
export const artifact={abi:contract.abi,bytecode:'0x'+contract.evm.bytecode.object};
fs.mkdirSync('out',{recursive:true});
fs.writeFileSync('out/IttyBitty.json',JSON.stringify(artifact,null,2));
fs.writeFileSync('out/input.json',JSON.stringify(input,null,2));
