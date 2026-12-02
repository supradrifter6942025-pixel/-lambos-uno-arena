import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./multiplayer.css";
import "./multiplayer-game.css";

let multiAudio;function multiSfx(kind="card"){try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;multiAudio=multiAudio||new Ctx();if(multiAudio.state==="suspended")multiAudio.resume();const now=multiAudio.currentTime,dur=kind==="shuffle"?1.1:.22,n=Math.floor(multiAudio.sampleRate*dur),buf=multiAudio.createBuffer(1,n,multiAudio.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++){const t=i/n;data[i]=(Math.random()*2-1)*Math.sin(Math.PI*t)*(kind==="shuffle"?.22:.12);}const src=multiAudio.createBufferSource(),filter=multiAudio.createBiquadFilter(),gain=multiAudio.createGain();filter.type="lowpass";filter.frequency.value=kind==="shuffle"?1500:2400;gain.gain.value=kind==="shuffle"?.12:.16;src.buffer=buf;src.connect(filter);filter.connect(gain);gain.connect(multiAudio.destination);src.start(now);}catch(e){}}
const RANKS = [
  { name: "Bronze", min: 0, icon: "🥉" },
  { name: "Silver", min: 3, icon: "🥈" },
  { name: "Gold", min: 8, icon: "🥇" },
  { name: "Diamond", min: 15, icon: "💎" },
  { name: "Champion", min: 25, icon: "👑" },
];
const rankFor = (wins) => [...RANKS].reverse().find((r) => wins >= r.min) || RANKS[0];
const COLORS = ["red", "blue", "green", "yellow"];
function makeDeck() {
  const d=[];
  COLORS.forEach(color=>{
    d.push({color,value:"0",id:color+"0"});
    for(let n=1;n<=9;n++){d.push({color,value:String(n),id:color+n+"a"},{color,value:String(n),id:color+n+"b"});}
    ["Skip","Reverse","+2"].forEach(value=>{d.push({color,value,id:color+value+"a"},{color,value,id:color+value+"b"});});
  });
  for(let i=0;i<4;i++){d.push({color:"wild",value:"WILD",id:"wild"+i},{color:"wild",value:"+4",id:"plus4"+i});}
  for(let i=d.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
  return d;
}
function newGame(players) {
  const deck=makeDeck();
  const seats=players.map(p=>({...p,hand:deck.splice(0,7)}));
  let top=deck.shift(); while(top.color==="wild"){deck.push(top);top=deck.shift();}
  return {players:seats,deck,discard:[top],activeColor:top.color,turn:0,direction:1,winner:null,message:"Game on! Match the colour or number."};
}
function MultiplayerGame({room,players,userId,onLeave}) {
  const [game,setGame]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [onlineIds,setOnlineIds]=useState([]);
  const [chooseWild,setChooseWild]=useState(null); 
  const [bagOpen,setBagOpen]=useState(false),[bagCards,setBagCards]=useState([]);
  const current=game?.players?.[game.turn];
  const me=game?.players?.find(p=>p.user_id===userId);
  const myTurn=!!me&&current?.user_id===userId&&!game?.winner;
  useEffect(()=>{
    if(!userId)return;
    const presence=supabase.channel("uno-presence-"+room.id,{config:{presence:{key:userId}}})
      .on("presence",{event:"sync"},()=>{
        const state=presence.presenceState();
        const ids=Object.entries(state).flatMap(([key,metas])=>metas.map(meta=>meta.user_id||key));
        setOnlineIds([...new Set(ids)]);
      })
      .subscribe(async status=>{
        if(status==="SUBSCRIBED"){
          await presence.track({user_id:userId,online_at:new Date().toISOString()});
        }
      });
    return()=>{supabase.removeChannel(presence);};
  },[room.id,userId]);
  useEffect(()=>{
    let alive=true;
    async function load(){const {data,error:e}=await supabase.from("uno_game_state").select("state").eq("room_id",room.id).maybeSingle();if(alive&&data?.state)setGame(data.state);if(alive&&e)setError(e.message);}
    load();
    const ch=supabase.channel("uno-game-"+room.id).on("postgres_changes",{event:"*",schema:"public",table:"uno_game_state",filter:"room_id=eq."+room.id},payload=>{if(payload.new?.state)setGame(payload.new.state);}).subscribe();
    return()=>{alive=false;supabase.removeChannel(ch);};
  },[room.id]);
  async function publish(next){setBusy(true);setError("");const {error:e}=await supabase.from("uno_game_state").update({state:next,updated_at:new Date().toISOString()}).eq("room_id",room.id);if(e)setError(e.message);else setGame(next);setBusy(false);}
  async function start(){multiSfx("shuffle");if(players.length<2){setError("You need at least 2 players.");return;}setBusy(true);setError("");const next=newGame(players.map(p=>({user_id:p.user_id,username:p.username,rank:p.rank})));const {error:e}=await supabase.from("uno_game_state").insert({room_id:room.id,state:next});if(e){setError(e.message);setBusy(false);return;}setGame(next);setBusy(false);}
  function reshuffle(g){if(g.deck.length)return g;const discard=[...g.discard];const top=discard.pop();return {...g,deck:discard.sort(()=>Math.random()-.5),discard:[top]};}
  async function draw(){if(!myTurn||busy)return;multiSfx("draw");let g=reshuffle({...game,players:game.players.map(p=>({...p,hand:[...p.hand]})),deck:[...game.deck],discard:[...game.discard]});if(!g.deck.length){setError("No cards left to draw.");return;}g.players[g.turn].hand.push(g.deck.shift());g.turn=(g.turn+g.direction+g.players.length)%g.players.length;g.message=me.username+" drew a card.";await publish(g);}
  async function play(card,color){if(!myTurn||busy)return;multiSfx("card");if(card.color!=="wild"&&card.color!==game.activeColor&&card.value!==game.discard[game.discard.length-1].value)return;if(card.color==="wild"&&!color){setChooseWild(card.id);return;}
    const g={...game,players:game.players.map(p=>({...p,hand:[...p.hand]})),deck:[...game.deck],discard:[...game.discard]};
    const p=g.players[g.turn];p.hand=p.hand.filter(c=>c.id!==card.id);g.discard.push(card);g.activeColor=card.color==="wild"?color:card.color;
    if(!p.hand.length){g.winner=p.user_id;g.message=p.username+" WINS THE MATCH!";await publish(g);return;}
    let steps=1;
    if(card.value==="Skip")steps=2;
    if(card.value==="Reverse"){g.direction*=-1;if(g.players.length===2)steps=2;}
    if(card.value==="+2"||card.value==="+4"){const target=(g.turn+g.direction+g.players.length)%g.players.length;const count=card.value==="+2"?2:4;let drawState=reshuffle(g);for(let i=0;i<count&&drawState.deck.length;i++)drawState.players[target].hand.push(drawState.deck.shift());Object.assign(g,drawState);steps=2;}
    g.turn=(g.turn+g.direction*steps+g.players.length*2)%g.players.length;g.message=p.username+" played "+card.value+".";setChooseWild(null);await publish(g);
  }
  if(!game)return <section className="multi-lobby"><h2>ROOM LOBBY</h2><p>{players.length} / {room.max_players} players connected</p><div className="multi-player-list">{players.map((p,i)=><div className="multi-player" key={p.user_id}><span className="multi-player-number">{i+1}</span><div className="multi-player-copy"><b>{p.username}{p.user_id===userId?" (YOU)":""}</b><small>{p.rank}</small></div></div>)}</div>{room.is_host?<button className="multi-primary" disabled={busy||players.length<2} onClick={start}>{busy?"STARTING…":"START UNO MATCH →"}</button>:<p>Waiting for the host to start…</p>}<button className="multi-secondary" onClick={onLeave}>LEAVE ROOM</button>{error&&<p className="multi-error">{error}</p>}</section>;
  if(game.winner)return <section className="live-game"><div className="live-winner">🏆 {game.players.find(p=>p.user_id===game.winner)?.username} WINS!</div><p>{game.message}</p><button className="multi-secondary" onClick={onLeave}>BACK TO ROOMS</button></section>;
  return <section className="live-game">
    <div className="live-game-head"><div><small>LIVE MULTIPLAYER MATCH</small><h2>UNO ARENA</h2></div><button className="multi-secondary" onClick={onLeave}>LEAVE</button></div>
    <div className="live-seats">{game.players.map((p,i)=>{const connected=onlineIds.includes(p.user_id);return <div className={"live-seat "+(i===game.turn?"is-turn":"")} key={p.user_id}><b>{p.username}{p.user_id===userId?" (YOU)":""}</b><span>{p.hand.length} cards</span>{p.user_id===userId?<small className="live-self-label">YOU</small>:<span className={"live-signal "+(connected?"is-online":"is-offline")} title={connected?"Opponent connected":"Opponent disconnected"} aria-label={connected?"Opponent connected":"Opponent disconnected"}><i/><i/><i/><small>{connected?"ONLINE":"OFFLINE"}</small></span>}{i===game.turn&&<em>YOUR TURN</em>}</div>})}</div>
    <p className="live-message">{game.message}</p>
    <div className="live-table"><div className="live-discard"><span className={"live-card "+game.discard[game.discard.length-1].color}>{game.discard[game.discard.length-1].value}</span><small>ACTIVE: {game.activeColor.toUpperCase()}</small></div></div>
    {chooseWild&&<div className="live-colors"><b>CHOOSE A COLOUR</b>{COLORS.map(c=><button key={c} className={"live-color "+c} onClick={()=>play(me.hand.find(x=>x.id===chooseWild),c)}>{c}</button>)}</div>}
    <div className="live-hand-title">{myTurn?"YOUR TURN — PLAY A CARD":"YOUR HAND"}</div>
    <div className="live-hand live-hand-fan">{me?.hand.map((card,i)=><button key={card.id} style={{"--fan":(i-(me.hand.length-1)/2)*5+"deg","--lift":Math.abs(i-(me.hand.length-1)/2)*2+"px"}} disabled={!myTurn||busy||(card.color!=="wild"&&card.color!==game.activeColor&&card.value!==game.discard[game.discard.length-1].value)} className={"live-card "+card.color} onClick={()=>play(card)}>{card.value}</button>)}</div>
    <div className="live-bottom-actions"><button className="live-bag-button" onClick={()=>setBagOpen(v=>!v)} aria-label="Open power-up bag">🎒</button><button className="multi-primary live-draw" disabled={!myTurn||busy} onClick={draw}>{busy?"SYNCING…":"DRAW A CARD"}</button></div>{bagOpen&&<div className="live-bag-panel"><b>POWER-UP BAG</b>{bagCards.map(card=><button key={card.id} onClick={async()=>{if(!myTurn||busy)return;setBusy(true);const {data,error:e}=await supabase.rpc("uno_use_power_card",{p_item_id:card.id});if(e){setError(e.message);setBusy(false);return;}const used=Array.isArray(data)?data[0]:data;const g={...game,players:game.players.map(p=>({...p,hand:[...p.hand]})),deck:[...game.deck],discard:[...game.discard]};const target=(g.turn+g.direction+g.players.length)%g.players.length;const amount=used.card_value==="+4"?4:2;for(let i=0;i<amount&&g.deck.length;i++)g.players[target].hand.push(g.deck.shift());g.turn=(g.turn+g.direction*2+g.players.length*2)%g.players.length;g.message="BAG POWER-UP! "+used.card_value+" — opponent draws "+amount+" cards.";setBagCards(items=>items.filter(x=>x.id!==card.id));await publish(g);setBagOpen(false);}}>{card.color.toUpperCase()} {card.value}</button>)}{bagCards.length===0&&<small>No power cards yet — visit the shop.</small>}</div>}
    {error&&<p className="multi-error">{error}</p>}
  </section>;
}
export default function Multiplayer({ onBack }) {
  const [username,setUsername]=useState(()=>{const saved=localStorage.getItem("uno-arena-username");return !saved||saved.trim().toLowerCase()==="lambo bro"?"User":saved;});
  const [maxPlayers,setMaxPlayers]=useState(2),[joinCode,setJoinCode]=useState(""),[room,setRoom]=useState(null),[players,setPlayers]=useState([]),[userId,setUserId]=useState(null);
  const [wins,setWins]=useState(Number(localStorage.getItem("uno-arena-wins")||0)),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const rank=useMemo(()=>rankFor(wins),[wins]),cleanName=username.trim().slice(0,18);
  useEffect(()=>{if(!supabase){setError("Supabase settings are missing. Check Vercel environment variables.");return;}supabase.auth.getSession().then(async({data,error:e})=>{if(e){setError(e.message);return;}let session=data.session;if(!session){const r=await supabase.auth.signInAnonymously();if(r.error){setError(r.error.message);return;}session=r.data.session;}setUserId(session?.user?.id||null);});},[]);
  useEffect(()=>{if(!room?.id||!supabase)return;let alive=true;const load=async()=>{const {data,error:e}=await supabase.from("uno_room_players").select("user_id,username,rank,joined_at").eq("room_id",room.id).order("joined_at",{ascending:true});if(alive&&!e)setPlayers(data||[]);if(alive&&e)setError(e.message);};load();const ch=supabase.channel("uno-room-"+room.id).on("postgres_changes",{event:"*",schema:"public",table:"uno_room_players",filter:"room_id=eq."+room.id},load).subscribe();return()=>{alive=false;supabase.removeChannel(ch);};},[room?.id]);
  async function createRoom(){if(!userId||!supabase)return;setBusy(true);setError("");localStorage.setItem("uno-arena-username",cleanName);const {data,error:e}=await supabase.rpc("create_uno_room",{p_username:cleanName,p_rank:rank.name,p_max_players:maxPlayers});if(e)setError(e.message);else{const r=Array.isArray(data)?data[0]:data;setRoom({id:r.room_id,code:r.room_code,max_players:maxPlayers,is_host:true});}setBusy(false);}
  async function joinRoom(){if(!userId||!supabase)return;setBusy(true);setError("");localStorage.setItem("uno-arena-username",cleanName);const {data,error:e}=await supabase.rpc("join_uno_room",{p_code:joinCode.trim().toUpperCase(),p_username:cleanName,p_rank:rank.name});if(e)setError(e.message);else{const r=Array.isArray(data)?data[0]:data;setRoom({id:r.room_id,code:r.room_code,max_players:r.max_players,is_host:false});}setBusy(false);}
  async function leaveRoom(){if(supabase&&room&&userId)await supabase.from("uno_room_players").delete().eq("room_id",room.id).eq("user_id",userId);setRoom(null);setPlayers([]);setError("");setNotice("");}
  async function copyCode(){try{await navigator.clipboard.writeText(room.code);setNotice("ROOM CODE COPIED!");}catch{setNotice("Room code: "+room.code);}}
  return <div className="multi-screen"><div className="multi-glow multi-glow-a"/><div className="multi-glow multi-glow-b"/>
    <header className="multi-header"><button className="multi-back" onClick={room?leaveRoom:onBack}>← {room?"LEAVE ROOM":"MAIN MENU"}</button><div className="multi-brand"><span>U</span><div><b>LAMBO'S UNO ARENA</b><small>ONLINE MULTIPLAYER</small></div></div><span className="multi-new">LIVE MODE</span></header>
    <main className="multi-main">
      {!room?<><div className="multi-eyebrow">✦ THE ARENA IS BIGGER NOW ✦</div><h1>PLAY <em>TOGETHER.</em></h1><p className="multi-subtitle">CREATE A ROOM OR JOIN YOUR FRIENDS</p>
        <section className="multi-profile"><div className="multi-avatar">{(cleanName[0]||"U").toUpperCase()}</div><div className="multi-profile-info"><small>YOUR PLAYER PROFILE</small><strong>{cleanName||"Choose a username"}</strong><span>{rank.icon} {rank.name} Rank · {wins} wins</span></div><label className="multi-name-field"><span>USERNAME</span><input maxLength={18} value={username} onChange={e=>setUsername(e.target.value)} placeholder="Enter your username"/></label></section>
        <div className="multi-rank-track">{RANKS.map(r=><div key={r.name} className={wins>=r.min?"rank-step unlocked":"rank-step"}><span>{r.icon}</span><b>{r.name}</b><small>{r.min}+ wins</small></div>)}</div>
        <div className="multi-room-grid"><section className="multi-panel"><div className="multi-panel-icon">＋</div><h2>CREATE ROOM</h2><p>Invite up to five friends.</p><label className="multi-select-label">PLAYER LIMIT<select value={maxPlayers} onChange={e=>setMaxPlayers(Number(e.target.value))}>{[2,3,4,5,6].map(n=><option key={n} value={n}>{n} PLAYERS</option>)}</select></label><button className="multi-primary" disabled={busy||!userId||cleanName.length<2} onClick={createRoom}>{busy?"CREATING…":"CREATE ROOM →"}</button></section>
        <section className="multi-panel"><div className="multi-panel-icon">↗</div><h2>JOIN ROOM</h2><p>Enter your friend's six-character code.</p><label className="multi-select-label">ROOM CODE<input className="multi-code-input" maxLength={6} value={joinCode} onChange={e=>setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,""))} placeholder="ABC123"/></label><button className="multi-secondary" disabled={busy||!userId||joinCode.length!==6||cleanName.length<2} onClick={joinRoom}>{busy?"JOINING…":"JOIN ROOM →"}</button></section></div>
        {!userId&&!error&&<p className="multi-wait">CONNECTING TO MULTIPLAYER…</p>}
      </>:<><div className="multi-eyebrow">✦ ROOM {room.code} ✦</div><h1>YOU'RE <em>IN.</em></h1><p className="multi-subtitle">SHARE THE CODE AND START PLAYING</p>
        <section className="multi-lobby"><div className="multi-room-code"><small>ROOM CODE</small><strong>{room.code}</strong><button onClick={copyCode}>COPY CODE</button></div><div className="multi-lobby-meta"><span>{players.length} / {room.max_players} PLAYERS</span><span>LIVE ROOM</span></div><div className="multi-player-list">{players.map((p,i)=><div className="multi-player" key={p.user_id}><span className="multi-player-number">{i+1}</span><div className="multi-player-avatar">{p.username.slice(0,1).toUpperCase()}</div><div className="multi-player-copy"><b>{p.username}{p.user_id===userId?" (YOU)":""}</b><small>{p.rank} RANK {i===0?"· HOST":""}</small></div><span className="multi-ready">ONLINE</span></div>)}</div><MultiplayerGame room={room} players={players} userId={userId} onLeave={leaveRoom}/></section>
      </>}
      {error&&<div className="multi-error">⚠ {error}</div>}{notice&&<div className="multi-notice">✦ {notice}</div>}<p className="multi-footnote">RANKS: BRONZE → SILVER → GOLD → DIAMOND → CHAMPION</p>
    </main>
  </div>;
}
