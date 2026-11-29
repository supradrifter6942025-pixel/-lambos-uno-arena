import React, { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import "./multiplayer.css";

const RANKS = [
  { name: "Bronze", min: 0, icon: "🥉" },
  { name: "Silver", min: 3, icon: "🥈" },
  { name: "Gold", min: 8, icon: "🥇" },
  { name: "Diamond", min: 15, icon: "💎" },
  { name: "Champion", min: 25, icon: "👑" },
];
const rankFor = (wins) => [...RANKS].reverse().find((r) => wins >= r.min) || RANKS[0];

export default function Multiplayer({ onBack }) {
  const [username, setUsername] = useState(() => localStorage.getItem("uno-arena-username") || "Lambo Bro");
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [joinCode, setJoinCode] = useState("");
  const [room, setRoom] = useState(null);
  const [players, setPlayers] = useState([]);
  const [userId, setUserId] = useState(null);
  const [wins, setWins] = useState(Number(localStorage.getItem("uno-arena-wins") || 0));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const rank = useMemo(() => rankFor(wins), [wins]);
  const cleanName = username.trim().slice(0, 18);

  useEffect(() => {
    if (!supabase) {
      setError("Supabase settings are missing. Check the two public environment variables in Vercel.");
      return;
    }
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (sessionError) { setError(sessionError.message); return; }
      let session = data.session;
      if (!session) {
        const result = await supabase.auth.signInAnonymously();
        if (result.error) {
          setError(result.error.message.includes("Anonymous")
            ? "Enable Anonymous Sign-Ins in Supabase Authentication → Sign In / Providers, then try again."
            : result.error.message);
          return;
        }
        session = result.data.session;
      }
      setUserId(session?.user?.id || null);
    });
  }, []);

  useEffect(() => {
    if (!room?.id || !supabase) return;
    let alive = true;
    const loadPlayers = async () => {
      const { data, error: loadError } = await supabase
        .from("uno_room_players")
        .select("user_id, username, rank, joined_at")
        .eq("room_id", room.id)
        .order("joined_at", { ascending: true });
      if (alive && !loadError) setPlayers(data || []);
      if (alive && loadError) setError(loadError.message);
    };
    loadPlayers();
    const channel = supabase.channel("uno-room-" + room.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "uno_room_players", filter: "room_id=eq." + room.id }, loadPlayers)
      .subscribe();
    return () => { alive = false; supabase.removeChannel(channel); };
  }, [room?.id]);

  async function createRoom() {
    if (!supabase || !userId) { setError("Connecting to the arena… wait a moment and try again."); return; }
    if (cleanName.length < 2) { setError("Username must have at least 2 characters."); return; }
    setBusy(true); setError(""); setNotice("");
    localStorage.setItem("uno-arena-username", cleanName);
    const { data, error: rpcError } = await supabase.rpc("create_uno_room", {
      p_username: cleanName, p_rank: rank.name, p_max_players: maxPlayers
    });
    if (rpcError) setError(rpcError.message);
    else {
      const result = Array.isArray(data) ? data[0] : data;
      setRoom({ id: result.room_id, code: result.room_code, max_players: maxPlayers, is_host: true });
    }
    setBusy(false);
  }

  async function joinRoom() {
    if (!supabase || !userId) { setError("Connecting to the arena… wait a moment and try again."); return; }
    if (cleanName.length < 2) { setError("Username must have at least 2 characters."); return; }
    if (joinCode.trim().length !== 6) { setError("Enter the six-character room code."); return; }
    setBusy(true); setError(""); setNotice("");
    localStorage.setItem("uno-arena-username", cleanName);
    const { data, error: rpcError } = await supabase.rpc("join_uno_room", {
      p_code: joinCode.trim().toUpperCase(), p_username: cleanName, p_rank: rank.name
    });
    if (rpcError) setError(rpcError.message);
    else {
      const result = Array.isArray(data) ? data[0] : data;
      setRoom({ id: result.room_id, code: result.room_code, max_players: result.max_players, is_host: false });
    }
    setBusy(false);
  }

  async function leaveRoom() {
    if (supabase && room && userId) {
      await supabase.from("uno_room_players").delete().eq("room_id", room.id).eq("user_id", userId);
    }
    setRoom(null); setPlayers([]); setError(""); setNotice("");
  }

  async function copyCode() {
    try { await navigator.clipboard.writeText(room.code); setNotice("ROOM CODE COPIED!"); }
    catch { setNotice("Room code: " + room.code); }
  }

  return <div className="multi-screen">
    <div className="multi-glow multi-glow-a" /><div className="multi-glow multi-glow-b" />
    <header className="multi-header">
      <button className="multi-back" onClick={room ? leaveRoom : onBack}>← {room ? "LEAVE ROOM" : "MAIN MENU"}</button>
      <div className="multi-brand"><span>U</span><div><b>LAMBO'S UNO ARENA</b><small>ONLINE MULTIPLAYER</small></div></div>
      <span className="multi-new">NEW MODE</span>
    </header>
    <main className="multi-main">
      {!room ? <>
        <div className="multi-eyebrow">✦ THE ARENA IS BIGGER NOW ✦</div>
        <h1>PLAY <em>TOGETHER.</em></h1>
        <p className="multi-subtitle">CREATE A ROOM OR JOIN YOUR FRIENDS</p>
        <section className="multi-profile">
          <div className="multi-avatar">{(cleanName[0] || "L").toUpperCase()}</div>
          <div className="multi-profile-info"><small>YOUR PLAYER PROFILE</small><strong>{cleanName || "Choose a username"}</strong><span>{rank.icon} {rank.name} Rank · {wins} wins</span></div>
          <label className="multi-name-field"><span>USERNAME</span><input maxLength={18} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter your username" /></label>
        </section>
        <div className="multi-rank-track">
          {RANKS.map((r) => <div key={r.name} className={wins >= r.min ? "rank-step unlocked" : "rank-step"}><span>{r.icon}</span><b>{r.name}</b><small>{r.min}+ wins</small></div>)}
        </div>
        <div className="multi-room-grid">
          <section className="multi-panel">
            <div className="multi-panel-icon">＋</div><h2>CREATE ROOM</h2><p>Invite up to five friends with a private room code.</p>
            <label className="multi-select-label">PLAYER LIMIT
              <select value={maxPlayers} onChange={(e) => setMaxPlayers(Number(e.target.value))}>
                {[2,3,4,5,6].map((n) => <option key={n} value={n}>{n} PLAYERS</option>)}
              </select>
            </label>
            <button className="multi-primary" disabled={busy || !userId} onClick={createRoom}>{busy ? "CREATING…" : "CREATE ROOM →"}</button>
          </section>
          <section className="multi-panel">
            <div className="multi-panel-icon">↗</div><h2>JOIN ROOM</h2><p>Enter the six-character code shared by your friend.</p>
            <label className="multi-select-label">ROOM CODE
              <input className="multi-code-input" maxLength={6} value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} placeholder="ABC123" />
            </label>
            <button className="multi-secondary" disabled={busy || !userId} onClick={joinRoom}>{busy ? "JOINING…" : "JOIN ROOM →"}</button>
          </section>
        </div>
        {!userId && !error && <p className="multi-wait">CONNECTING TO THE MULTIPLAYER SERVER…</p>}
      </> : <>
        <div className="multi-eyebrow">✦ ROOM LOBBY ✦</div>
        <h1>YOU'RE <em>IN.</em></h1>
        <p className="multi-subtitle">SHARE THE CODE AND WAIT FOR YOUR CREW</p>
        <section className="multi-lobby">
          <div className="multi-room-code"><small>ROOM CODE</small><strong>{room.code}</strong><button onClick={copyCode}>COPY CODE</button></div>
          <div className="multi-lobby-meta"><span>{players.length} / {room.max_players || maxPlayers} PLAYERS</span><span>WAITING FOR PLAYERS</span></div>
          <div className="multi-player-list">
            {players.map((p, i) => <div className="multi-player" key={p.user_id}><span className="multi-player-number">{i + 1}</span><div className="multi-player-avatar">{p.username.slice(0,1).toUpperCase()}</div><div className="multi-player-copy"><b>{p.username}{p.user_id === userId ? " (YOU)" : ""}</b><small>{p.rank} RANK {i === 0 ? "· HOST" : ""}</small></div><span className="multi-ready">CONNECTED</span></div>)}
            {Array.from({length: Math.max(0, (room.max_players || maxPlayers) - players.length)}).map((_, i) => <div className="multi-player multi-empty" key={"empty-" + i}><span className="multi-player-number">＋</span><div className="multi-player-avatar">?</div><div className="multi-player-copy"><b>WAITING FOR PLAYER</b><small>SHARE YOUR ROOM CODE</small></div><span className="multi-ready">OPEN SLOT</span></div>)}
          </div>
          <p className="multi-lobby-note">{room.is_host ? "You're the host. The match-start control will unlock when at least 2 players have joined." : "You're in the room. The host will start the match."}</p>
          <button className="multi-secondary" onClick={leaveRoom}>LEAVE ROOM</button>
        </section>
      </>}
      {error && <div className="multi-error">⚠ {error}</div>}
      {notice && <div className="multi-notice">✦ {notice}</div>}
      <p className="multi-footnote">RANKS: BRONZE → SILVER → GOLD → DIAMOND → CHAMPION</p>
    </main>
  </div>;
}
