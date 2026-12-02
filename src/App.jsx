import React, { useEffect, useState } from "react";
import "./style.css";
import Multiplayer from "./Multiplayer";
import { supabase } from "./supabase";
const C=["red","blue","green","yellow"], HEX={red:"#ff4057",blue:"#348cff",green:"#20d99a",yellow:"#ffd84a"};
const TIPS=["Save Wild cards for tricky moments.","Watch the active colour before every move.","A +4 can turn the whole match around.","Empty your hand before the bot does.","Keep an eye on the bot's remaining cards."];
let arenaAudio;
let audioUnlocked=false;
let startupPlayed=false;
let loadingBreezePlayed=false;
function loadingSound(){
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)return;
    arenaAudio=arenaAudio||new AudioCtx();
    if(arenaAudio.state==="suspended"){arenaAudio.resume().then(()=>loadingSound()).catch(()=>{});return;}
    const now=arenaAudio.currentTime;
    const duration=9.4;
    const length=Math.floor(arenaAudio.sampleRate*duration);
    const buffer=arenaAudio.createBuffer(1,length,arenaAudio.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<length;i++){
      const t=i/length;
      data[i]=(Math.random()*2-1)*Math.sin(Math.PI*t)*Math.pow(1-t,.35);
    }
    const source=arenaAudio.createBufferSource();
    const filter=arenaAudio.createBiquadFilter();
    const gain=arenaAudio.createGain();
    filter.type="lowpass";
    filter.frequency.setValueAtTime(900,now);
    filter.frequency.exponentialRampToValueAtTime(3200,now+duration);
    filter.Q.value=.5;
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.linearRampToValueAtTime(5.0,now+1.15);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.buffer=buffer;
    source.connect(filter);filter.connect(gain);gain.connect(arenaAudio.destination);
    source.start(now);source.stop(now+duration);
  }catch(e){console.error('UNO audio error:',e);}
}
function startupSound(){
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)return;
    arenaAudio=arenaAudio||new AudioCtx();
    if(arenaAudio.state==="suspended"){arenaAudio.resume().then(()=>startupSound()).catch(()=>{});return;}
    const now=arenaAudio.currentTime,duration=1.65;
    const length=Math.floor(arenaAudio.sampleRate*duration);
    const buffer=arenaAudio.createBuffer(1,length,arenaAudio.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<length;i++){
      const t=i/length;
      const swell=Math.sin(Math.PI*t)*Math.pow(1-t,.25);
      data[i]=(Math.random()*2-1)*swell;
    }
    const source=arenaAudio.createBufferSource();
    const filter=arenaAudio.createBiquadFilter();
    const gain=arenaAudio.createGain();
    filter.type="lowpass";
    filter.frequency.setValueAtTime(180,now);
    filter.frequency.exponentialRampToValueAtTime(520,now+.9);
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.linearRampToValueAtTime(5.0,now+.28);
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.buffer=buffer;source.connect(filter);filter.connect(gain);gain.connect(arenaAudio.destination);
    source.start(now);source.stop(now+duration);
  }catch(e){console.error('UNO audio error:',e);}
}
function sfx(type="card"){
  try{
    const AudioCtx=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtx)return;
    arenaAudio=arenaAudio||new AudioCtx();
    if(arenaAudio.state==="suspended"){arenaAudio.resume().then(()=>sfx(type)).catch(()=>{});return;}
    const now=arenaAudio.currentTime;
    if(type==="transition"){
      const duration=1.15;
      const length=Math.floor(arenaAudio.sampleRate*duration);
      const buffer=arenaAudio.createBuffer(1,length,arenaAudio.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<length;i++){
        const t=i/length;
        data[i]=(Math.random()*2-1)*Math.sin(Math.PI*t)*Math.pow(1-t,.4);
      }
      const source=arenaAudio.createBufferSource();
      const filter=arenaAudio.createBiquadFilter();
      const gain=arenaAudio.createGain();
      filter.type="lowpass";
      filter.frequency.setValueAtTime(240,now);
      filter.frequency.exponentialRampToValueAtTime(900,now+.85);
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.linearRampToValueAtTime(5.0,now+.22);
      gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      source.buffer=buffer;source.connect(filter);filter.connect(gain);gain.connect(arenaAudio.destination);
      source.start(now);source.stop(now+duration);
      return;
    }
    if(type==="shuffle"||type==="card"||type==="draw"||type==="deal"){
      const duration=type==="shuffle"?2.8:(type==="deal"?.42:.48);
      const length=Math.floor(arenaAudio.sampleRate*duration);
      const buffer=arenaAudio.createBuffer(1,length,arenaAudio.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<length;i++){
        const t=i/length;
        const envelope=type==="shuffle"
          ? Math.max(0,Math.sin(Math.PI*t*2.5))*Math.pow(1-t,.25)
          : Math.sin(Math.PI*t)*Math.pow(1-t,.55);
        data[i]=(Math.random()*2-1)*envelope;
      }
      const source=arenaAudio.createBufferSource();
      const filter=arenaAudio.createBiquadFilter();
      const gain=arenaAudio.createGain();
      filter.type="lowpass";
      filter.frequency.setValueAtTime(type==="shuffle"?700:(type==="deal"?1200:1050),now);
      filter.Q.value=.35;
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.linearRampToValueAtTime(5.0,now+duration*.22);
      gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
      source.buffer=buffer;source.connect(filter);filter.connect(gain);gain.connect(arenaAudio.destination);
      source.start(now);source.stop(now+duration);
      return;
    }
  }catch(e){console.error('UNO audio error:',e);}
}

function deckMake(){let d=[];C.forEach(c=>{d.push({color:c,value:"0",id:c+"0"});for(let n=1;n<=9;n++){d.push({color:c,value:""+n,id:c+n+"a"},{color:c,value:""+n,id:c+n+"b"});}["Skip","Reverse","+2"].forEach(v=>d.push({color:c,value:v,id:c+v+"a"},{color:c,value:v,id:c+v+"b"}));});for(let i=0;i<4;i++)d.push({color:"wild",value:"WILD",id:"w"+i},{color:"wild",value:"+4",id:"p"+i});return d.sort(()=>Math.random()-.5);}
function fresh(){let deck=deckMake(),player=deck.splice(0,7),cpu=deck.splice(0,7),top=deck.shift();while(top.color==="wild"){deck.push(top);top=deck.shift();}return{deck,player,cpu,top,activeColor:top.color,turn:"player",message:"Your move. Match colour or number!",winner:null,lastMove:0};}
function Card({card,back=false,disabled=false,onClick,index=0}){if(back)return <div className="card-back" style={{"--i":index}}><span>UNO</span></div>;return <button className={"playing-card card-"+card.color+(disabled?" card-disabled":" card-ready")} onClick={onClick} disabled={disabled} style={{"--i":index,"--fan-angle":((index-3)*7)+"deg","--fan-lift":(Math.abs(index-3)*2)+"px"}}><span className="card-corner">{card.value}</span><span className="card-oval">{card.value}</span><span className="card-corner bottom">{card.value}</span></button>;}
export default function App(){
const [screen,setScreen]=useState("loading"),[progress,setProgress]=useState(0),[tip,setTip]=useState(0),[panel,setPanel]=useState(""),[game,setGame]=useState(fresh),[round,setRound]=useState(1),[pending,setPending]=useState(null),[launchGame,setLaunchGame]=useState(false),[handStyle,setHandStyle]=useState("fan"),[drawAnimating,setDrawAnimating]=useState(false),[theme,setTheme]=useState("dark"),[difficulty,setDifficulty]=useState("easy"),[coins,setCoins]=useState(Number(localStorage.getItem("uno-arena-coins")||0)),[powerInventory,setPowerInventory]=useState(()=>JSON.parse(localStorage.getItem("uno-arena-power-inventory")||"[]")),[shopClock,setShopClock]=useState(Date.now());
const [walletReady,setWalletReady]=useState(false),[shopError,setShopError]=useState("");
useEffect(()=>{if(panel!=="shop")return;const timer=setInterval(()=>setShopClock(Date.now()),1000);return()=>clearInterval(timer);},[panel]);
useEffect(()=>{let active=true;if(!supabase){setShopError("Wallet connection is not configured. Please check the app settings.");setWalletReady(false);return()=>{active=false;};}(async()=>{try{let {data}=await supabase.auth.getSession();let session=data.session;if(!session){const auth=await supabase.auth.signInAnonymously();if(auth.error)throw auth.error;session=auth.data.session;}if(!active)return;const result=await supabase.rpc("uno_get_wallet");if(result.error)throw result.error;const row=Array.isArray(result.data)?result.data[0]:result.data;if(row){setCoins(row.coins);setPowerInventory(row.inventory||[]);}setWalletReady(true);}catch(e){if(active){setShopError(e.message||"Wallet connection failed");setWalletReady(false);}}})();return()=>{active=false;};},[]);
async function refreshWallet(){if(!supabase)throw new Error("Wallet connection is not configured.");const {data,error}=await supabase.rpc("uno_get_wallet");if(error)throw error;const row=Array.isArray(data)?data[0]:data;if(row){setCoins(row.coins);setPowerInventory(row.inventory||[]);}setShopClock(Date.now());}
async function buyPowerCard(color,value){setShopError("");if(!supabase){setShopError("Wallet connection is not configured.");return;}const {error}=await supabase.rpc("uno_buy_power_card",{p_color:color,p_value:value});if(error){setShopError(error.message);return;}try{await refreshWallet();}catch(e){setShopError(e.message);}}
async function sellPowerCard(id){setShopError("");if(!supabase){setShopError("Wallet connection is not configured.");return;}const {error}=await supabase.rpc("uno_sell_power_card",{p_item_id:id});if(error){setShopError(error.message);return;}try{await refreshWallet();}catch(e){setShopError(e.message);}}
useEffect(()=>{let tt=setInterval(()=>setTip(x=>(x+1)%TIPS.length),1800);return()=>clearInterval(tt);},[]);
useEffect(()=>{if(screen!=="loading")return;let began=Date.now();let done=false;const t=setInterval(()=>{const p=Math.min(100,Math.round((Date.now()-began)/27));setProgress(p);if(p===100&&!done){done=true;clearInterval(t);setTimeout(()=>{sfx("transition");setScreen(launchGame?"dealing":"menu");setLaunchGame(false);},850);}},35);return()=>clearInterval(t);},[screen,launchGame]);
useEffect(()=>{if(screen!=="dealing")return;loadingSound();const t=setTimeout(()=>{sfx("transition");setScreen("game");},8500);return()=>clearTimeout(t);},[screen]);
const playable=card=>card.color==="wild"||card.color===game.activeColor||card.value===game.top.value;
function draw(s,who,n=1){let x={...s,deck:[...s.deck],player:[...s.player],cpu:[...s.cpu]};for(let i=0;i<n&&x.deck.length;i++)x[who].push(x.deck.shift());return x;}
function finish(x,who){if(!x[who].length){x.winner=who;x.message=who==="player"?"YOU OWN THE ARENA!":"CPU TAKES THIS ROUND!";if(who==="player"){const wins=Number(localStorage.getItem("uno-arena-wins")||0)+1;localStorage.setItem("uno-arena-wins",String(wins));supabase.rpc("uno_award_win_coins").then(({error})=>{if(error)setShopError(error.message);else refreshWallet().catch(e=>setShopError(e.message));});}}return x;}
function play(index,who,color){if(who==="player"&&game[who][index]&&game[who][index].color==="wild"&&!color){setPending(index);return;}const chosen=game[who][index];if(chosen&&(chosen.color==="wild"||chosen.color===game.activeColor||chosen.value===game.top.value))sfx("card");setGame(old=>{if(old.turn!==who||old.winner)return old;let hand=[...old[who]],card=hand[index];if(!card||!(card.color==="wild"||card.color===old.activeColor||card.value===old.top.value))return old;let x={...old,deck:[...old.deck],player:[...old.player],cpu:[...old.cpu]};x[who]=hand;hand.splice(index,1);x.top=card;x.activeColor=card.color==="wild"?(color||C[Math.floor(Math.random()*4)]):card.color;x.lastMove++;if(!hand.length)return finish(x,who);let other=who==="player"?"cpu":"player";if(card.value==="+2"||card.value==="+4"){let n=card.value==="+2"?2:4;for(let i=0;i<n&&x.deck.length;i++)x[other].push(x.deck.shift());x.turn=who;x.message=who==="player"?"Power move! CPU draws "+n+".":"CPU hit you with +"+n+"!";}else if(card.value==="Skip"||card.value==="Reverse"){x.turn=who;x.message=who==="player"?"You skipped the CPU!":"CPU skipped your turn!";}else{x.turn=other;x.message=who==="player"?"Card played! CPU is thinking...":"CPU played a card. Your turn!";}return x;});if(who==="player")setPending(null);}
function drawPlayer(){if(drawAnimating||game.turn!=="player"||game.winner||!game.deck.length)return;sfx("draw");setDrawAnimating(true);setTimeout(()=>{setGame(old=>{if(old.turn!=="player"||old.winner)return old;let x=draw(old,"player");x.turn="cpu";x.message="You drew a card. CPU's turn!";return x;});setDrawAnimating(false);},760);}
useEffect(()=>{if(screen!=="game"||game.turn!=="cpu"||game.winner)return;let t=setTimeout(()=>setGame(old=>{if(old.turn!=="cpu"||old.winner)return old;let legal=old.cpu.map((card,index)=>({card,index})).filter(({card})=>card.color==="wild"||card.color===old.activeColor||card.value===old.top.value);let i=-1;if(legal.length){if(difficulty==="easy"){i=legal[0].index;}else if(difficulty==="medium"){let ranked=[...legal].sort((a,b)=>{const score=c=>((c.value==="+4"||c.value==="+2")?5:(c.value==="Skip"||c.value==="Reverse")?3:c.color==="wild"?2:0);return score(b.card)-score(a.card)});i=ranked[0].index;}else{let counts={red:0,blue:0,green:0,yellow:0};old.cpu.forEach(c=>{if(counts[c.color]!==undefined)counts[c.color]++;});let ranked=[...legal].sort((a,b)=>{const score=c=>(c.color==="wild"?-2:counts[c.color]||0)+(c.value==="+4"?1:0)+(c.value==="+2"?0.5:0);return score(b.card)-score(a.card)});i=ranked[0].index;}}if(i<0){sfx("draw");let x=draw(old,"cpu");x.turn="player";x.message="CPU drew a card. Your turn!";return x;}sfx("card");let hand=[...old.cpu],card=hand.splice(i,1)[0],x={...old,deck:[...old.deck],player:[...old.player],cpu:hand,top:card,activeColor:card.color==="wild"?C[Math.floor(Math.random()*4)]:card.color,lastMove:old.lastMove+1};if(!hand.length)return finish(x,"cpu");if(card.value==="+2"||card.value==="+4"){let n=card.value==="+2"?2:4;for(let j=0;j<n&&x.deck.length;j++)x.player.push(x.deck.shift());x.turn="cpu";x.message="CPU used +"+n+". Draw cards!";}else if(card.value==="Skip"||card.value==="Reverse"){x.turn="cpu";x.message="CPU skipped you. It plays again!";}else{x.turn="player";x.message="Your turn! Make it count.";}return x;}),1000);return()=>clearTimeout(t);},[game,screen]);
function enableArenaAudio(){audioUnlocked=true;if(!startupPlayed){startupSound();startupPlayed=true;}if(screen==="loading"&&!loadingBreezePlayed){loadingSound();loadingBreezePlayed=true;}}
function start(){enableArenaAudio();loadingBreezePlayed=false;loadingSound();loadingBreezePlayed=true;for(let i=0;i<14;i++)setTimeout(()=>sfx("deal"),5750+i*330);setTimeout(()=>sfx("shuffle"),5050);setGame(fresh());setPending(null);setPanel("");setProgress(0);setLaunchGame(true);setScreen("loading");}
function choose(c){let i=pending;setPending(null);play(i,"player",c);}
if(screen==="loading")return <div className="loading-screen" onPointerDown={enableArenaAudio}><div className="loading-orbit orbit-a"/><div className="loading-orbit orbit-b"/><div className="loading-logo"><b className="logo-card red">7</b><b className="logo-card blue">U</b><b className="logo-card yellow">N</b><b className="logo-card green">O</b></div><h1 className="loading-title">LAMBO'S <b>UNO ARENA</b></h1><p className="loading-subtitle">SHUFFLING THE DECK • PREPARING THE ARENA</p><div className="loading-track"><div style={{width:progress+"%"}}/></div><strong className="loading-percent">{progress}%</strong><div className="loading-tip"><b>✦ PRO TIP</b><p key={tip}>{TIPS[tip]}</p></div><span className="floating-card fc-one">+4</span><span className="floating-card fc-two">UNO</span><span className="floating-card fc-three">9</span><div className="loading-mini-pack"><b>UNO</b><small>LAMBO'S ARENA</small></div></div>;
if(screen==="dealing")return <div className="dealing-screen"><div className="deal-aura"/><div className="deal-kicker">LAMBO'S UNO ARENA PRESENTS</div><div className="deal-pack"><span className="pack-glint">✦</span><small>THE OFFICIAL</small><strong>LAMBO'S</strong><b>UNO ARENA</b><i>✦ 108 CARDS ✦</i></div><div className="deal-full-stack">{Array.from({length:14},(_,i)=><span key={i} style={{"--stack-index":i}}/>)}</div><div className="deal-shuffle"><span/><span/><span/></div><div className="deal-recipient deal-bot-label">🤖 ARENA BOT</div><div className="deal-recipient deal-you-label">LAMBO BRO</div><div className="deal-flight">{Array.from({length:14},(_,i)=><i key={i} style={{"--deal-index":i,"--deal-x":((Math.floor(i/2)-3)*30)+"px","--deal-y":(i%2===0? "-235px":"235px"),"--deal-angle":((Math.floor(i/2)-3)*5)+"deg"}}>{"UNO"}</i>)}</div><h2>SHUFFLING & DEALING</h2><p>ONE CARD TO YOU. ONE CARD TO THE BOT. REPEAT!</p><div className="deal-progress"><span/></div></div>;
if(screen==="multiplayer")return <Multiplayer onBack={()=>setScreen("menu")} />;
if(screen==="menu")return <div className="menu-screen" onPointerDown={enableArenaAudio}><div className="menu-glow mg-one"/><div className="menu-glow mg-two"/><header className="menu-top"><div className="brand-mark"><span>U</span></div><div className="brand-copy"><strong>LAMBO'S <b>UNO ARENA</b></strong><small>THE TABLE IS YOURS</small></div><div className="coin-balance">🪙 {coins} COINS</div><span className="menu-version">SEASON 01</span></header><main className="menu-hero"><div className="menu-kicker">✦ THE ULTIMATE CARD BATTLE ✦</div><div className="menu-logo-cards"><b className="menu-card mc-red">7</b><b className="menu-card mc-blue">U</b><b className="menu-card mc-yellow">N</b><b className="menu-card mc-green">O</b></div><h1>UNO <em>ARENA</em></h1><p className="menu-tagline">ONE TABLE. ONE CHAMPION. <b>IS IT YOU?</b></p><button className="menu-play" onClick={start}>▶　PLAY NOW　 →</button><button className="multiplayer-launch" onClick={()=>setScreen("multiplayer")}><span className="multiplayer-launch-badge">NEW</span><span className="multiplayer-launch-icon">♟</span><span><b>MULTIPLAYER</b><small>2–6 PLAYERS · ONLINE ROOMS</small></span><span className="multiplayer-launch-arrow">→</span></button><div className="menu-options"><button onClick={()=>setPanel("modes")}>⚔ GAME MODES</button><button onClick={()=>setPanel("shop")}>🪙 CARD SHOP</button><button onClick={()=>setPanel("how")}>✦ HOW TO PLAY</button><button onClick={()=>setPanel("settings")}>⚙ SETTINGS</button></div><div className="menu-tip"><b>✦ ARENA TIP</b>　{TIPS[(round-1)%TIPS.length]}</div></main><footer className="menu-footer">BUILT FOR THE BOLD　•　LAMBO BRO © 2026</footer>{panel&&<div className="menu-modal"><div className="menu-modal-card"><button className="modal-x" onClick={()=>setPanel("")}>×</button><small className="modal-eyebrow">LAMBO'S UNO ARENA</small><h2>{panel==="how"?"HOW TO PLAY":panel==="modes"?"GAME MODES":panel==="shop"?"CARD SHOP":"SETTINGS"}</h2>{panel==="bag"?<div className="modal-copy"><h3>POWER-UP BAG</h3><p>Choose one of your owned power cards.</p>{powerInventory.slice(0,5).map(card=><button className="bag-item" key={card.id} onClick={()=>{setPanel("");setGame(old=>{const next={...old,deck:[...old.deck],player:[...old.player],cpu:[...old.cpu]};const target=old.turn==="player"?"cpu":"player";const amount=card.value==="+4"?4:2;for(let i=0;i<amount&&next.deck.length;i++)next[target].push(next.deck.shift());next.message="POWER-UP! "+target.toUpperCase()+" draws "+amount+" cards.";return next;});}}>{card.color.toUpperCase()} {card.value}</button>)}{powerInventory.length===0&&<p>No power cards in your bag yet. Visit the shop!</p>}</div>:panel==="shop"?<div className="modal-copy"><p><b>YOUR BALANCE: {coins} COINS</b></p>{!walletReady&&<p>CONNECTING TO YOUR PLAYER WALLET…</p>}{shopError&&<p className="multi-error">{shopError}</p>}<div className="shop-list">{[["red","+2",50],["blue","+2",50],["green","+2",50],["yellow","+2",50],["wild","+2",100],["wild","+4",150]].map(([color,value,price])=><div className="shop-row" key={color+value}><span>{color==="wild"?"ALL-COLOUR":color.toUpperCase()} {value}</span><b>{price} COINS</b><button disabled={!walletReady||coins<price} onClick={()=>buyPowerCard(color,value)}>BUY</button></div>)}</div><p>YOUR POWER CARDS ({powerInventory.length})</p>{powerInventory.map(card=><div className="shop-row" key={card.id}><span>{card.color.toUpperCase()} {card.value}</span><b>{Math.max(1,Math.round(card.purchasePrice*(shopClock-card.purchasedAt>=60000?1:.7)))} COINS</b><button disabled={!walletReady} onClick={()=>sellPowerCard(card.id)}>{shopClock-card.purchasedAt>=60000?"SELL 100%":"SELL 70%"}</button></div>)}<p>Sell immediately for 70%, or wait 1 minute for 100%.</p></div>:panel==="how"?<div className="modal-copy"><p>🎴 Match the top card by colour or number.</p><p>🌈 Wild cards let YOU choose the next colour.</p><p>⚡ +2 and +4 make your opponent draw cards.</p><p>🏆 Empty your hand first to win.</p><p>💡 Tap Draw a Card when you have no move.</p></div>:panel==="modes"?<div className="modal-copy"><p><b>⚔ CLASSIC DUEL</b><br/>You vs Arena Bot — available now.</p><p>👥 Multiplayer — 2 to 6 players. Open the new Multiplayer mode from the main menu.</p><p>🏆 Tournament — coming soon.</p></div>:<div className="modal-copy"><p>✨ Motion effects: ON</p><p>📱 Mobile layout: automatic</p><p>🔊 Sound effects: ON — shuffle, deal, draw and card plays</p><div className="theme-setting"><span>SCREEN THEME</span><div className="theme-switch"><button className={theme==="dark"?"selected":""} onClick={()=>setTheme("dark")}>🌙 DARK</button><button className={theme==="light"?"selected":""} onClick={()=>setTheme("light")}>☀️ LIGHT</button></div></div><div className="theme-setting"><span>DIFFICULTY</span><div className="theme-switch difficulty-switch"><button className={difficulty==="easy"?"selected":""} onClick={()=>setDifficulty("easy")}>EASY · GEMINI</button><button className={difficulty==="medium"?"selected":""} onClick={()=>setDifficulty("medium")}>MED · GROK</button><button className={difficulty==="hard"?"selected":""} onClick={()=>setDifficulty("hard")}>HARD · GPT</button></div></div></div>}<button className="modal-action" onClick={()=>setPanel("")}>GOT IT</button></div></div>}</div>;
const yourTurn=game.turn==="player"&&!game.winner;
return <div className={"arena-shell theme-"+theme}><div className="ambient ambient-one"/><div className="ambient ambient-two"/><header className="topbar"><button className="back-menu" onClick={()=>setScreen("menu")}>← MENU</button><div className="brand-mark"><span>U</span></div><div className="brand-copy"><strong>LAMBO'S <b>UNO ARENA</b></strong><small>THE TABLE IS YOURS</small></div><div className="coin-balance game-coins">🪙 {coins}</div><div className="round-pill">ROUND <strong>{round}</strong></div></header><main className="arena-content"><div className="hero-line"><div><span className="eyebrow">LIVE MATCH <i/></span><h1>PLAY <em>TO WIN.</em></h1></div><div className="score-chip"><span>YOUR HAND</span><strong>{game.player.length}<small> CARDS</small></strong></div></div><section className="game-table"><div className="table-shine"/><div className="opponent-row"><div className={"avatar-bot "+(game.turn==="cpu"?"thinking":"")}><span>🤖</span><i/></div><div className="opponent-info"><strong>ARENA BOT</strong><small>{game.turn==="cpu"?"THINKING...":"YOUR RIVAL"}</small></div><div className="opponent-count"><strong>{game.cpu.length}</strong><span>CARDS</span></div><div className="opponent-cards">{Array.from({length:Math.min(game.cpu.length,5)}).map((_,i)=><Card key={i} back index={i}/>)}</div></div><div className={"draw-flight-card "+(drawAnimating?"draw-active":"")}><span>UNO</span></div><div className="center-stage"><div className="deck-stack" onClick={drawPlayer} role="button" tabIndex={0}><div className="deck-shadow"/><div className="card-back deck-card"><span>UNO</span></div><small>DRAW PILE</small></div><div className="table-center"><div className="turn-label"><span className={game.turn==="player"?"turn-dot you":"turn-dot"}/>{game.turn==="player"?"YOUR TURN":"BOT'S TURN"}</div><div key={game.lastMove} className="top-card-wrap"><Card card={game.top}/></div><div className="active-colour"><span style={{background:HEX[game.activeColor]}}/> {game.activeColor.toUpperCase()} ACTIVE</div></div><div className="arena-stat"><span>CARDS LEFT</span><strong>{game.deck.length}</strong><small>IN THE DECK</small></div></div><div className="message-bar">✦　{game.message}　✦</div><div className="player-row"><div className="player-tag"><div className="player-avatar">L</div><div><strong>LAMBO BRO</strong><small>{yourTurn?"YOUR MOVE":"HOLD TIGHT"}</small></div><button className="hand-style-toggle" onClick={()=>setHandStyle(s=>s==="fan"?"line":"fan")}>{handStyle==="fan"?"↔ STRAIGHT HAND":"⌒ FAN HAND"}</button></div><div className={"player-hand "+(handStyle==="fan"?"hand-fan":"hand-line")}>{game.player.map((card,i)=><Card key={card.id} card={card} index={i} disabled={!yourTurn||!playable(card)} onClick={()=>play(i,"player")}/>)}</div></div></section><div className="controls-row"><button className="arena-bag-button" onClick={()=>setPanel("bag")} aria-label="Open power-up bag">🎒</button><button className="draw-button" onClick={drawPlayer} disabled={!yourTurn||!game.deck.length||drawAnimating}>{drawAnimating?"DRAWING...":"＋ DRAW A CARD"}</button><div className="rule-hint">MATCH <b>COLOUR</b> OR <b>NUMBER</b></div><button className="restart-button" onClick={()=>{setRound(r=>r+1);setGame(fresh());}}>↻ NEW ROUND</button></div><div className="in-game-tip"><b>✦ QUICK TIP</b>　{TIPS[(game.lastMove+round)%TIPS.length]}</div>{game.winner&&<div className="result-overlay"><div className="result-card"><div className="trophy">🏆</div><span>ROUND COMPLETE</span><h2>{game.winner==="player"?"ARENA CHAMPION!":"BOT WINS THIS TIME"}</h2><p>Run it back. The arena is waiting.</p><button onClick={()=>{setRound(r=>r+1);setGame(fresh());}}>PLAY AGAIN →</button><button className="result-menu" onClick={()=>setScreen("menu")}>MAIN MENU</button></div></div>}{pending!==null&&<div className="color-overlay"><div className="color-picker-card"><div className="color-picker-spark">✦</div><small className="modal-eyebrow">YOUR WILD CARD</small><h2>CHOOSE A COLOUR</h2><p>You decide what colour comes next.</p><div className="peek-title">👀 YOUR HAND — QUICK PEEK</div><div className="peek-hand">{game.player.map((card,i)=><div key={card.id} className={"peek-card peek-"+card.color}><b>{card.value}</b></div>)}</div>{(()=>{const counts=C.reduce((o,c)=>(o[c]=game.player.filter(card=>card.color===c).length,o),{});const total=C.reduce((n,c)=>n+counts[c],0);const best=Math.max(...C.map(c=>counts[c]));const recommended=best?C.filter(c=>counts[c]===best):[];return <div className="colour-advice"><div className="colour-percent-title">YOUR COLOUR MIX <small>(COLOURED CARDS)</small></div><div className="colour-percent-row">{C.map(c=><div key={c} className="colour-percent"><span className={"percent-dot "+c}/><b>{c}</b><strong>{total?Math.round(counts[c]/total*100):0}%</strong></div>)}</div><p>💡 TIP: {best?<>Keep <b>{recommended.join(" / ").toUpperCase()}</b> — you have the most cards in {recommended.length>1?"these colours":"this colour"}.</>:"No coloured cards in your hand. Pick the colour you want to build!"}</p></div>})()}<div className="peek-divider">NOW CHOOSE THE NEXT COLOUR</div><div className="color-options">{C.map(c=><button key={c} className={"color-choice "+c} onClick={()=>choose(c)}><span/>{c}</button>)}</div><small className="picker-foot">YOUR CHOICE. YOUR STRATEGY.</small></div></div>}</main><footer className="footer-line">LB　BUILT FOR THE BOLD　•　LAMBO BRO © 2026</footer></div>;
}