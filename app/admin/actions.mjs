import {parseEther,formatEther,parseUnits,formatUnits,maxUint256} from 'viem';
import {destination} from './house.mjs';

export const controls={
  setPrices:['Change prices','Prices apply to future transactions. Restyling costs the same amount of each token.',['Mint · ETH','Expansion · ETH','Restyle · each of KING and QUEEN']],
  setRoyalty:['Change royalty','Marketplace royalties go to the fixed treasury. Enter a percentage from 0 to 100.',['Royalty (%)']],
  setHouseLimit:['Change House mint cap','The cap includes all prior House mints. The collection cap also applies.',['Lifetime House mint cap']],
  setMintOpen:['Change public minting','Opening allows direct sales once tokens are configured and minting is unpaused, even with website payments off. House mints are independent.',['Public minting']],
  setMaxSupply:['Change total supply cap','Includes public and House mints. Enter 0 for unlimited supply.',['Total supply cap']],
  setMetadataRoot:['Change metadata URL','Changes the metadata directory for every existing and future Itty.',['HTTPS or IPFS directory ending in /']],
  setPaused:['Manage pauses','Minting covers both public and House mints. Styling covers saves. Transfers and withdrawals stay available.',['Minting','Styling']],
  configure:['Configure KING and QUEEN','Permanent. This enables styling. Public sales also require the public mint switch to be open. Verify both 18-decimal tokens.',['KING token address','QUEEN token address']],
  houseMint:['Mint a House Itty','Issue one blank Itty from the House allocation. Confirm the receiving wallet.',['Recipient wallet']],
  grantPass:['Grant a restyle pass','The pass belongs to this Itty and covers one regular restyle.',['Itty number']],
  withdraw:['Withdraw ETH','Send the full contract balance to the treasury.'],
  transferOwnership:['Nominate a new owner','The nominated wallet must accept. You will lose owner access when it does.',['New owner wallet']],
  cancelTransfer:['Cancel ownership transfer','Remove the pending owner nomination.'],
  acceptOwnership:['Accept ownership','Take over all House controls from the current owner.'],
  renounceOwnership:['Renounce ownership','Irreversible. This permanently disables every owner-only control, including House minting and configuration.']
};
export function prepare(action,inputs){
  const values=(controls[action][2]||[]).map((_,i)=>inputs[i]?.trim());
  if(action==='setMintOpen'){
    if(!['Open','Closed'].includes(values[0]))throw Error('Choose Open or Closed.');
    return [values[0]==='Open'];
  }
  if(action==='setMetadataRoot'){
    const [root]=values;
    const url=new URL(root);
    if(!['https:','ipfs:'].includes(url.protocol)||!url.hostname||url.username||url.password||/[?#\s\\]/.test(root)||!root.endsWith('/'))
      throw Error('Use an HTTPS or IPFS directory ending in /.');
    return [root];
  }
  if(action==='setPaused')return values.map(v=>{
    if(!['Paused','Open'].includes(v))throw Error('Choose a valid status.');
    return v==='Paused';
  });
  if(action==='setPrices')return values.map(v=>{
    if(!/^\d+(\.\d{1,18})?$/.test(v)||parseEther(v)<=0n||parseEther(v)>maxUint256)throw Error('Use positive prices with up to 18 decimal places.');
    return parseEther(v);
  });
  if(action==='setRoyalty'){
    if(!/^\d+(\.\d{1,2})?$/.test(values[0])||parseUnits(values[0],2)>10000n)throw Error('Enter 0 to 100 with at most two decimals.');
    return [parseUnits(values[0],2)];
  }
  if(action==='setHouseLimit'||action==='setMaxSupply'){
    if(!/^\d+$/.test(values[0])||BigInt(values[0])>maxUint256)throw Error('Enter a whole number.');
    return [BigInt(values[0])];
  }
  if(action==='grantPass'){
    if(!/^[1-9][0-9]{0,76}$/.test(values[0]))throw Error('Enter a positive Itty number.');
    return [BigInt(values[0])];
  }
  const args=values.map(destination);
  if(action==='configure' && args[0]===args[1])throw Error('Choose two different token contracts.');
  return args;
}

export function defaults(action,state){
  if(action==='setPrices')return [state.MINT_PRICE,state.expansionPrice,state.restylePrice].map(n=>formatEther(n));
  if(action==='setRoyalty')return [formatUnits(state.royaltyBps,2)];
  if(action==='setMintOpen')return [state.mintOpen?'Open':'Closed'];
  if(action==='setMaxSupply')return [String(state.maxSupply)];
  if(action==='setMetadataRoot')return [state.metadataRoot];
  if(action==='setHouseLimit')return [String(state.HOUSE_LIMIT)];
  if(action==='setPaused')return [state.mintPaused,state.stylingPaused].map(v=>v?'Paused':'Open');
  return [];
}
