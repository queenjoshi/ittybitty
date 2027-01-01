import {createPublicClient,createWalletClient,custom,parseAbi,formatEther,zeroHash,keccak256,toHex,isAddress,zeroAddress,erc20Abi,parseEventLogs} from 'viem';
import {base} from 'viem/chains';
import {packs,jacketSlots} from './ledger.mjs';
import {decodeFreeLook,encodeLook} from './looks.js';
import {readShare,shareCode} from '../lab/share.mjs';

export const contract=process.env.NEXT_PUBLIC_ITTY_CONTRACT;
export const enabled=process.env.NEXT_PUBLIC_ITTY_PAYMENTS==='true' && !!contract && isAddress(contract) && contract.toLowerCase()!==zeroAddress;
export const abi=parseAbi([
  'function mintOpen() view returns(bool)','function maxSupply() view returns(uint256)',
  'function totalSupply() view returns(uint256)',
  'function expansionPrice() view returns(uint256)','function restylePrice() view returns(uint256)',
  'function mintPaused() view returns(bool)','function stylingPaused() view returns(bool)',
  'function MINT_PRICE() view returns(uint256)','function king() view returns(address)','function queen() view returns(address)',
  'function mint() payable returns(uint256)','function balanceOf(address) view returns(uint256)',
  'function tokenAt(address,uint256) view returns(uint256)','function ownerOf(uint256) view returns(address)',
  'function styleOf(uint256) view returns(string,bytes32[3],uint256)',
  'function quote(uint256,string,bytes32[3]) view returns(uint256,bool,bool)',
  'function save(uint256,string,bytes32[3],uint256,bool,uint256) payable',
  'event Minted(address indexed recipient,uint256 indexed tokenId,bool house)'
]);
const ids=new Map(packs.map(p=>[keccak256(toHex(p.id)),p.id]));
const hash=id=>id?keccak256(toHex(id)):zeroHash;
export function splitLook({pack,denimPacks,...regular}){
  return [JSON.stringify(regular),[hash(pack),...jacketSlots.map(slot=>hash(denimPacks?.[slot]))]];
}
export function restoreLook(raw,keys){
  if(!raw)return null;
  try{
    const saved=JSON.parse(raw);
    const pack=ids.get(keys[0])||null;
    const denimPacks=Object.fromEntries(jacketSlots.map((slot,i)=>[slot,ids.get(keys[i+1])]).filter(([,id])=>id));
    const chosen=decodeFreeLook({...saved,pack,denimPacks});
    const look=encodeLook(saved.pose,chosen,saved.bg,pack);
    if(JSON.stringify(splitLook(look))!==JSON.stringify([raw,keys]) || !readShare(shareCode(saved.pose,chosen,saved.bg,pack)))return null;
    return look;
  }catch{return null;}
}

export async function connectBase(provider,address){
  if(!enabled || !provider || !address)throw Error('Connect a wallet after launch.');
  const config={chain:base,transport:custom(provider,{retryCount:0})};
  const client=createPublicClient(config);
  const wallet=createWalletClient({...config,account:address});
  async function verify(){
    if(await client.getChainId()!==base.id)throw Error('Switch your wallet to Base and retry.');
    const [active]=await wallet.getAddresses();
    if(active?.toLowerCase()!==address.toLowerCase())throw Error('Reconnect your wallet.');
  }
  await verify();
  const nft={address:contract,abi};
  const read=(functionName,...args)=>client.readContract({...nft,functionName,args});
  const [price,king,queen,expansion,amount,mintPaused,stylingPaused,mintOpen,maxSupply,totalSupply]=await Promise.all(['MINT_PRICE','king','queen','expansionPrice','restylePrice','mintPaused','stylingPaused','mintOpen','maxSupply','totalSupply'].map(n=>read(n)));
  if(king===zeroAddress || queen===zeroAddress || king===queen)throw Error('Collection configuration is incomplete.');
  const coins=[king,queen];
  async function write(action,onHash){
    await verify();
    const {request}=await client.simulateContract({...action,account:address});
    const tx=await wallet.writeContract(request);
    onHash(tx);
    const receipt=await client.waitForTransactionReceipt({hash:tx,timeout:180000});
    if(receipt.status!=='success'||receipt.transactionHash!==tx)throw Error('Check the transaction on BaseScan before retrying.');
    return receipt;
  }
  return {
    async inventory(offset=0){
      const count=Number(await read('balanceOf',address));
      const tokens=await Promise.all(Array.from({length:Math.min(12,Math.max(0,count-offset))},async(_,i)=>{
        const id=await read('tokenAt',address,BigInt(i+offset));
        const [raw,keys,revision]=await read('styleOf',id);
        return {id:String(id),revision,look:restoreLook(raw,keys)};
      }));
      return {tokens,count,price,expansion,amount,mintPaused,stylingPaused,mintOpen,maxSupply,totalSupply};
    },
    async mint(onHash,expected=price){
      if(price!==expected)throw Error('Mint price changed. Refresh to review.');
      if(!mintOpen)throw Error('Public minting is closed.');
      if(maxSupply && totalSupply>=maxSupply)throw Error('Sold out.');
      if(mintPaused)throw Error('Minting is paused.');
      const receipt=await write({...nft,functionName:'mint',value:price},onHash);
      const event=parseEventLogs({abi,logs:receipt.logs,eventName:'Minted'}).find(e=>e.address.toLowerCase()===contract.toLowerCase()&&e.args.recipient.toLowerCase()===address.toLowerCase());
      if(!event)throw Error('Mint event missing. Check BaseScan before retrying.');
      return String(event.args.tokenId);
    },
    async quote(token,look){
      if(stylingPaused)throw Error('Styling is paused.');
      const id=BigInt(token.id);
      if((await read('ownerOf',id)).toLowerCase()!==address.toLowerCase())throw Error('Refresh your collection.');
      const parts=splitLook(look);
      if(!restoreLook(...parts))throw Error('This design cannot be saved. Choose a supported layer.');
      const args=[id,...parts];
      const [value,pass,pay]=await read('quote',...args);
      const approvals=[];
      if(pay)for(const coin of coins){
        const check=(functionName,args)=>client.readContract({address:coin,abi:erc20Abi,functionName,args});
        if(await check('balanceOf',[address])<amount)throw Error('A restyle requires '+formatEther(amount)+' each of KING and QUEEN.');
        if(await check('allowance',[address,contract])<amount)approvals.push(coin);
      }
      return {value,pass,pay,amount,approvals,args:[...args,token.revision,pass,pay?amount:0n],coins};
    },
    approve(coin,onHash,expected=amount){
      if(expected!==amount || !coins.includes(coin))throw Error('Restyle price changed. Refresh to review.');
      return write({address:coin,abi:erc20Abi,functionName:'approve',args:[contract,amount]},onHash);
    },
    save:(q,onHash)=>write({...nft,functionName:'save',args:q.args,value:q.value},onHash)
  };
}
