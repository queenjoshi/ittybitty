import {createPublicClient,createWalletClient,custom,isAddress,parseAbi,zeroAddress,getAddress} from 'viem';
import {base} from 'viem/chains';

export const collection=process.env.NEXT_PUBLIC_ITTY_CONTRACT;
export const configured=!!collection && isAddress(collection) && collection!==zeroAddress;
export const canSign=configured && process.env.NEXT_PUBLIC_ITTY_ADMIN==='true';

const abi=parseAbi([
  'function expansionPrice() view returns(uint256)','function restylePrice() view returns(uint256)',
  'function mintOpen() view returns(bool)','function maxSupply() view returns(uint256)',
  'function metadataRoot() view returns(string)',
  'function setMintOpen(bool)','function setMaxSupply(uint256)','function setMetadataRoot(string)',
  'function royaltyBps() view returns(uint96)','function mintPaused() view returns(bool)','function stylingPaused() view returns(bool)',
  'function setPrices(uint256,uint256,uint256)','function setRoyalty(uint96)','function setHouseLimit(uint256)','function setPaused(bool,bool)',
  'function owner() view returns(address)','function pendingOwner() view returns(address)',
  'function treasury() view returns(address)','function king() view returns(address)','function queen() view returns(address)',
  'function MINT_PRICE() view returns(uint256)','function HOUSE_LIMIT() view returns(uint256)',
  'function totalSupply() view returns(uint256)','function houseMinted() view returns(uint256)',
  'function grantPass(uint256)','function houseMint(address) returns(uint256)',
  'function withdraw()','function configure(address,address)',
  'function transferOwnership(address)','function acceptOwnership()',
  'function renounceOwnership()'
]);
const same=(a,b)=>a?.toLowerCase()===b?.toLowerCase();
export function actionsFor(state,account){
  if(!state||!account||same(account,zeroAddress))return [];
  if(same(account,state.pendingOwner))return ['acceptOwnership'];
  if(!same(account,state.owner))return [];
  return [
    'setMintOpen','setMaxSupply','setMetadataRoot','setPrices','setRoyalty','setHouseLimit','setPaused',
    ...(state.king===zeroAddress?['configure']:[]),
    ...(!state.mintPaused && (!state.maxSupply || state.totalSupply<state.maxSupply) && state.houseMinted<state.HOUSE_LIMIT?['houseMint']:[]),
    'grantPass',...(state.balance?['withdraw']:[]),'transferOwnership',
    ...(state.pendingOwner!==zeroAddress?['cancelTransfer']:[]),'renounceOwnership'
  ];
}
export function destination(value){
  if(!value||!isAddress(value)||same(value,zeroAddress)||same(value,collection))throw Error('Enter a valid, nonzero Base address other than the collection.');
  return getAddress(value);
}
export function houseClient(provider,account){
  if(!configured||!provider||!account)throw Error('Connect a wallet to the configured collection.');
  const config={chain:base,transport:custom(provider,{retryCount:0})};
  const client=createPublicClient(config);
  const wallet=createWalletClient({...config,account});
  async function verify(){
    if(await client.getChainId()!==base.id)throw Error('Switch your wallet to Base and refresh.');
    if(!same((await wallet.getAddresses())[0],account))throw Error('Wallet changed. Reconnect and review.');
  }
  async function snapshot(){
    await verify();
    const blockNumber=await client.getBlockNumber({cacheTime:0});
    const keys=['owner','pendingOwner','treasury','king','queen','MINT_PRICE','HOUSE_LIMIT','totalSupply','houseMinted','expansionPrice','restylePrice','royaltyBps','mintPaused','stylingPaused','mintOpen','maxSupply','metadataRoot'];
    const entries=await Promise.all(keys.map(async functionName=>[functionName,await client.readContract({address:collection,abi,functionName,blockNumber})]));
    return {...Object.fromEntries(entries),balance:await client.getBalance({address:collection,blockNumber})};
  }
  async function execute(action,args,previous,onHash){
    if(!canSign)throw Error('House signing is disabled.');
    const state=await snapshot();
    if(!actionsFor(state,account).includes(action))throw Error('This account cannot perform that action.');
    if(Object.keys(state).some(key=>state[key]!==previous[key]))throw Error('Collection changed. Refresh and review again.');
    const cancel=action==='cancelTransfer';
    const {request}=await client.simulateContract({address:collection,abi,account,
      functionName:cancel?'transferOwnership':action,args:cancel?[zeroAddress]:args});
    await verify();
    const hash=await wallet.writeContract(request);
    onHash(hash);
    const receipt=await client.waitForTransactionReceipt({hash,timeout:180000});
    if(receipt.status!=='success'||receipt.transactionHash!==hash)throw Error('Check the transaction on BaseScan before retrying.');
  }
  return {snapshot,execute};
}
