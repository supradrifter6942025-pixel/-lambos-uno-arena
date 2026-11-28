import React, { useState } from "react";

const modes = [
  { id: "classic", icon: "🃏", title: "CLASSIC UNO", desc: "The original card battle. Play by classic rules.", color: "blue" },
  { id: "crazy", icon: "🔥", title: "CRAZY UNO", desc: "Wild powers, surprise cards and total chaos.", color: "pink" },
  { id: "boss", icon: "👑", title: "BOSS CAMPAIGN", desc: "Beat Gemini, Grok and ChatGPT to face Lambo Bro.", color: "gold" },
  { id: "shop", icon: "🪙", title: "CARD WORKSHOP", desc: "Collect, merge and upgrade your cards.", color: "green" }
];

export default function App() {
  const [page, setPage] = useState("home");
  const [coins] = useState(() => Number(localStorage.getItem("lamboCoins") || 0));

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">🃏</span><span>LAMBO'S <b>UNO ARENA</b></span></div>
        <div className="coin-pill">🪙 {coins} COINS</div>
      </header>

      <main className="main-content">
        {page === "home" ? (
          <>
            <div className="hero">
              <div className="eyebrow">THE ULTIMATE CARD BATTLE</div>
              <h1>YOUR ARENA.<br /><span>YOUR RULES.</span></h1>
              <p>Challenge rivals, collect powerful cards and become the UNO champion.</p>
              <div className="hero-cards" aria-hidden="true">
                <div className="playing-card card-red">5</div>
                <div className="playing-card card-blue">＋2</div>
                <div className="playing-card card-yellow">↻</div>
                <div className="playing-card card-green">WILD</div>
              </div>
            </div>

            <section className="mode-section">
              <div className="section-heading">
                <div><div className="eyebrow">CHOOSE YOUR BATTLE</div><h2>ENTER THE ARENA</h2></div>
                <span className="live-tag">● READY TO PLAY</span>
              </div>
              <div className="mode-grid">
                {modes.map(mode => (
                  <button className={`mode-card ${mode.color}`} key={mode.id} onClick={() => setPage(mode.id)}>
                    <span className="mode-icon">{mode.icon}</span>
                    <span className="mode-title">{mode.title}</span>
                    <span className="mode-desc">{mode.desc}</span>
                    <span className="mode-arrow">ENTER ARENA ↗</span>
                  </button>
                ))}
              </div>
            </section>
          </>
        ) : (
          <section className="subpage">
            <button className="back-button" onClick={() => setPage("home")}>← BACK TO HOME</button>
            <div className="eyebrow">LAMBO'S UNO ARENA</div>
            <h1>{modes.find(m => m.id === page)?.title}</h1>
            {page === "boss" ? (
              <div className="boss-list">
                <div>🟢 <b>Gemini · EASY</b><span>5 wins to unlock Grok</span></div>
                <div>🔵 <b>Grok · MEDIUM</b><span>10 wins to unlock ChatGPT</span></div>
                <div>🟠 <b>ChatGPT · HARD</b><span>15 wins to unlock Lambo Bro</span></div>
                <div>👑 <b>Lambo Bro · IMPOSSIBLE</b><span>20 wins · FINAL BOSS</span></div>
              </div>
            ) : page === "shop" ? (
              <p className="coming-soon">Your card collection and merging workshop will appear here.</p>
            ) : (
              <p className="coming-soon">The card table is being prepared. Gameplay is coming next!</p>
            )}
          </section>
        )}
      </main>
      <footer>MADE FOR THE FEARLESS <span>•</span> LAMBO'S UNO ARENA</footer>
    </div>
  );
}