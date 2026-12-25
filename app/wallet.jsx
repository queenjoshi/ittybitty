'use client';
import {createContext,useContext,useEffect,useRef,useState} from 'react';

const Wallet=createContext(null);
const projectId=process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || '1607fe4ddde7fb2718493721f8b85ae4';
const baseChainId=8453;
const key='itty.wallet';
let pairing;
function qrProvider(){
  return pairing ??= import('@walletconnect/ethereum-provider').then(({EthereumProvider})=>
    EthereumProvider.init({projectId,chains:[baseChainId],showQrModal:true})
  ).catch(error=>{pairing=null;throw error});
}

export function useWallet(){return useContext(Wallet);}

export function WalletButton(){
  const {address,open,busy}=useContext(Wallet);
  const label=address?address.slice(0,6)+'…'+address.slice(-4):busy?'Connecting…':'Connect wallet';
  return <button className="connect-itty" aria-label={label} onClick={open} disabled={busy}>
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5M21 12h-6v4h6"/></svg>
    <span>{label}</span></button>
}

export default function WalletRoot({children}){
  const dialog=useRef(null);
  const [active,setActive]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [available,setAvailable]=useState(false);
  const open=()=>{setAvailable(!!window.ethereum?.request);setError('');dialog.current.showModal()};
  function clear(){
    setActive(null);
    try{sessionStorage.removeItem(key)}catch{}
  }
  async function connect(kind,restore=false){
    setBusy(true);
    setError('');
    try{
      if(kind==='qr')dialog.current.close();
      const provider=kind==='qr'?await qrProvider():window.ethereum;
      if(kind==='qr'&&!restore&&!provider.session)await provider.connect();
      if(kind==='qr' && Number(await provider.request({method:'eth_chainId'}))!==baseChainId){
        if(restore)throw new Error('Reconnect on Base');
        await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:'0x'+baseChainId.toString(16)}]});
        if(Number(await provider.request({method:'eth_chainId'}))!==baseChainId)throw new Error('Base required');
      }
      const [address]=await provider.request({method:restore?'eth_accounts':'eth_requestAccounts'});
      if(!address)throw new Error();
      setActive({provider,address,kind});
      try{sessionStorage.setItem(key,kind)}catch{}
      dialog.current.close();
    }catch(e){
      clear();
      if(!restore){
        setError(e.code===4001?'Request declined. You can try again.':'Connection failed. Unlock your wallet and try again.');
        dialog.current.showModal();
      }
    }finally{setBusy(false)}
  }
  useEffect(()=>{
    let kind;
    try{kind=sessionStorage.getItem(key)}catch{}
    if(kind==='browser'||(kind==='qr'&&projectId))connect(kind,true);
  },[]);
  useEffect(()=>{
    if(!active)return;
    const {provider}=active;
    const update=([address])=>address?setActive({...active,address}):clear();
    provider.on?.('accountsChanged',update);
    provider.on?.('disconnect',clear);
    return ()=>{
      provider.removeListener?.('accountsChanged',update);
      provider.removeListener?.('disconnect',clear);
    };
  },[active]);
  async function disconnect(){
    if(active.kind==='qr'){
      try{await active.provider.disconnect()}catch{setError('Check your wallet to end the WalletConnect session.');return}
    }
    clear();
    dialog.current.close();
  }
  return <Wallet.Provider value={{provider:active?.provider,address:active?.address,open,busy}}>
    {children}
    <dialog ref={dialog} className="wallet-box" aria-labelledby="wallet-title">
      <button className="dismiss" aria-label="Close" onClick={()=>dialog.current.close()}>×</button>
      <h2 id="wallet-title">{active?'Connected wallet':'Connect wallet'}</h2>
      <p>Connect to view your Itties on Base. You approve each transaction in your wallet.</p>
      {active?<><code>{active.address}</code><button onClick={disconnect}>Disconnect from site</button></>:<>
        {available?<button disabled={busy} onClick={()=>connect('browser')}>Browser wallet</button>:<p>Open this site in a wallet browser or enable an Ethereum wallet extension.</p>}
        {projectId&&<button disabled={busy} onClick={()=>connect('qr')}>WalletConnect · Base mainnet QR</button>}
      </>}
      {error&&<p role="alert">{error}</p>}
    </dialog>
  </Wallet.Provider>
}
