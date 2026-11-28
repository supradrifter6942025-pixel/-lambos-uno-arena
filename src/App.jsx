import React, { useEffect, useState } from "react";
import "./style.css";

const COLORS = ["red", "blue", "green", "yellow"];
const COLOR_HEX = { red: "#ff4057", blue: "#348cff", green: "#20d99a", yellow: "#ffd84a" };

function shuffle(cards) {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeDeck() {
  const cards = [];
  COLORS.forEach(color => {
    cards.push({ color, value: "0", id: color + "-0" });
    for (let n = 1; n <= 9; n++) {
      cards.push({ color, value: String(n), id: color + "-" + n + "-a" });
      cards.push({ color, value: String(n), id: color + "-" + n + "-b" });
    }
    ["Skip", "Reverse", "+2"].forEach((value, i) => {
      cards.push({ color, value, id: color + "-" + value + "-a" + i });
      cards.push({ color, value, id: color + "-" + value + "-b" + i });
    });
  });
  for (let i = 0; i < 4; i++) {
    cards.push({ color: "wild", value: "WILD", id: "wild-" + i });
    cards.push({ color: "wild", value: "+4", id: "plus4-" + i });
  }
  return shuffle(cards);
}

function freshGame() {
  const deck = makeDeck();
  const player = deck.splice(0, 7);
  const cpu = deck.splice(0, 7);
  let top = deck.shift();
  while (top.color === "wild") {
    deck.push(top);
    top = deck.shift();
  }
  return {
    deck, player, cpu, top, activeColor: top.color,
    turn: "player", message: "Your move. Match the colour or number!",
    winner: null, lastMove: 0
  };
}

function Card({ card, back = false, disabled = false, onClick, index = 0 }) {
  if (back) {
    return <div className="card-back" style={{ "--i": index }}><span>UNO</span></div>;
  }
  return (
    <button
      className={`playing-card card-${card.color} ${disabled ? "card-disabled" : "card-ready"}`}
      onClick={onClick}
      disabled={disabled}
      style={{ "--i": index }}
      aria-label={card.color + " " + card.value}
    >
      <span className="card-corner">{card.value}</span>
      <span className="card-oval">{card.value}</span>
      <span className="card-corner bottom">{card.value}</span>
    </button>
  );
}

export default function App() {
  const [game, setGame] = useState(freshGame);
  const [toast, setToast] = useState("");
  const [round, setRound] = useState(1);

  const canPlay = card => card.color === "wild" || card.color === game.activeColor || card.value === game.top.value;

  function drawFromDeck(state, who, amount = 1) {
    const next = { ...state, deck: [...state.deck], player: [...state.player], cpu: [...state.cpu] };
    for (let i = 0; i < amount; i++) {
      if (!next.deck.length) break;
      next[who].push(next.deck.shift());
    }
    return next;
  }

  function finishIfNeeded(next, who) {
    if (next[who].length === 0) {
      next.winner = who;
      next.message = who === "player" ? "YOU OWN THE ARENA!" : "CPU TAKES THIS ROUND!";
    }
    return next;
  }

  function play(index, who) {
    setGame(old => {
      if (old.turn !== who || old.winner) return old;
      const hand = [...old[who]];
      const card = hand[index];
      if (!card || !(card.color === "wild" || card.color === old.activeColor || card.value === old.top.value)) return old;

      const next = { ...old, deck: [...old.deck], player: [...old.player], cpu: [...old.cpu] };
      next[who] = hand;
      next[who].splice(index, 1);
      next.top = card;
      next.activeColor = card.color === "wild" ? COLORS[Math.floor(Math.random() * 4)] : card.color;
      next.lastMove = old.lastMove + 1;

      if (next[who].length === 0) return finishIfNeeded(next, who);

      const other = who === "player" ? "cpu" : "player";
      if (card.value === "+2" || card.value === "+4") {
        const amount = card.value === "+2" ? 2 : 4;
        for (let i = 0; i < amount; i++) {
          if (next.deck.length) next[other].push(next.deck.shift());
        }
        next.turn = who;
        next.message = who === "player" ? "Power move! CPU draws " + amount + "." : "CPU hit you with +" + amount + "!";
      } else if (card.value === "Skip" || card.value === "Reverse") {
        next.turn = who;
        next.message = who === "player" ? "You skipped the CPU. Play again!" : "CPU skipped your turn!";
      } else {
        next.turn = other;
        next.message = who === "player" ? "Card played! CPU is thinking..." : "CPU played a card. Your turn!";
      }
      return next;
    });
  }

  function drawPlayer() {
    setGame(old => {
      if (old.turn !== "player" || old.winner || !old.deck.length) return old;
      const next = drawFromDeck(old, "player");
      next.turn = "cpu";
      next.message = "You drew a card. CPU's turn!";
      return next;
    });
  }

  useEffect(() => {
    if (game.turn !== "cpu" || game.winner) return;
    const timer = setTimeout(() => {
      setGame(old => {
        if (old.turn !== "cpu" || old.winner) return old;
        const index = old.cpu.findIndex(canPlay);
        if (index >= 0) {
          const hand = [...old.cpu];
          const card = hand.splice(index, 1)[0];
          const next = { ...old, cpu: hand, deck: [...old.deck], player: [...old.player], top: card, activeColor: card.color === "wild" ? COLORS[Math.floor(Math.random() * 4)] : card.color, lastMove: old.lastMove + 1 };
          if (!hand.length) return finishIfNeeded(next, "cpu");
          if (card.value === "+2" || card.value === "+4") {
            const amount = card.value === "+2" ? 2 : 4;
            for (let i = 0; i < amount; i++) if (next.deck.length) next.player.push(next.deck.shift());
            next.turn = "cpu";
            next.message = "CPU used +" + amount + ". You have to draw!";
          } else if (card.value === "Skip" || card.value === "Reverse") {
            next.turn = "cpu";
            next.message = "CPU skipped you. It plays again!";
          } else {
            next.turn = "player";
            next.message = "Your turn! Make it count.";
          }
          return next;
        }
        const next = drawFromDeck(old, "cpu");
        next.turn = "player";
        next.message = "CPU drew a card. Your turn!";
        return next;
      });
    }, 1050);
    return () => clearTimeout(timer);
  }, [game]);

  function newRound() {
    setRound(r => r + 1);
    setGame(freshGame());
    setToast("NEW ROUND — GOOD LUCK!");
    setTimeout(() => setToast(""), 1700);
  }

  const isPlayerTurn = game.turn === "player" && !game.winner;

  return (
    <div className="arena-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <header className="topbar">
        <div className="brand-mark"><span>U</span></div>
        <div className="brand-copy"><strong>LAMBO'S <b>UNO ARENA</b></strong><small>THE TABLE IS YOURS</small></div>
        <div className="round-pill">ROUND <strong>{round}</strong></div>
      </header>

      <main className="arena-content">
        <div className="hero-line">
          <div><span className="eyebrow">LIVE MATCH <i /></span><h1>PLAY <em>TO WIN.</em></h1></div>
          <div className="score-chip"><span>YOUR HAND</span><strong>{game.player.length}<small> CARDS</small></strong></div>
        </div>

        <section className="game-table">
          <div className="table-shine" />
          <div className="opponent-row">
            <div className={`avatar-bot ${game.turn === "cpu" ? "thinking" : ""}`}><span>🤖</span><i /></div>
            <div className="opponent-info"><strong>ARENA BOT</strong><small>{game.turn === "cpu" ? "THINKING..." : "YOUR RIVAL"}</small></div>
            <div className="opponent-count"><strong>{game.cpu.length}</strong><span>CARDS</span></div>
            <div className="opponent-cards">
              {Array.from({ length: Math.min(game.cpu.length, 5) }).map((_, i) => <Card key={i} back index={i} />)}
            </div>
          </div>

          <div className="center-stage">
            <div className="deck-stack" onClick={drawPlayer} role="button" tabIndex={0} onKeyDown={e => e.key === "Enter" && drawPlayer()}>
              <div className="deck-shadow" /><div className="card-back deck-card"><span>UNO</span></div>
              <small>DRAW PILE</small>
            </div>
            <div className="table-center">
              <div className="turn-label"><span className={game.turn === "player" ? "turn-dot you" : "turn-dot"} />{game.turn === "player" ? "YOUR TURN" : "BOT'S TURN"}</div>
              <div key={game.lastMove} className="top-card-wrap">
                <Card card={game.top} />
              </div>
              <div className="active-colour"><span style={{ background: COLOR_HEX[game.activeColor] }} /> {game.activeColor.toUpperCase()} ACTIVE</div>
            </div>
            <div className="arena-stat"><span>CARDS LEFT</span><strong>{game.deck.length}</strong><small>IN THE DECK</small></div>
          </div>

          <div className="message-bar"><span className="message-spark">✦</span>{game.message}<span className="message-spark">✦</span></div>

          <div className="player-row">
            <div className="player-tag"><div className="player-avatar">L</div><div><strong>LAMBO BRO</strong><small>{isPlayerTurn ? "YOUR MOVE" : "HOLD TIGHT"}</small></div></div>
            <div className="player-hand">
              {game.player.map((card, i) => <Card key={card.id} card={card} index={i} disabled={!isPlayerTurn || !canPlay(card)} onClick={() => play(i, "player")} />)}
            </div>
          </div>
        </section>

        <div className="controls-row">
          <button className="draw-button" onClick={drawPlayer} disabled={!isPlayerTurn || !game.deck.length}><span>＋</span> DRAW A CARD</button>
          <div className="rule-hint">MATCH <b>COLOUR</b> OR <b>NUMBER</b> TO PLAY</div>
          <button className="restart-button" onClick={newRound}>↻ NEW ROUND</button>
        </div>

        {game.winner && <div className="result-overlay"><div className="result-card"><div className="trophy">🏆</div><span>ROUND COMPLETE</span><h2>{game.winner === "player" ? "ARENA CHAMPION!" : "BOT WINS THIS TIME"}</h2><p>{game.winner === "player" ? "That was a clean victory, Lambo Bro." : "Run it back. The arena is waiting."}</p><button onClick={newRound}>PLAY AGAIN <b>→</b></button></div></div>}
        {toast && <div className="toast">{toast}</div>}
      </main>
      <footer className="footer-line"><span>LB</span> BUILT FOR THE BOLD <i /> LAMBO BRO © 2026</footer>
    </div>
  );
}
