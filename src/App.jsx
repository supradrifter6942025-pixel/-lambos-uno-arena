
import React, { useState, useEffect } from "react";

const colors = ["red", "blue", "green", "yellow"];

function makeDeck() {
  let deck = [];

  colors.forEach(color => {
    deck.push({ color, value: "0" });

    for (let n = 1; n <= 9; n++) {
      deck.push({ color, value: String(n) });
      deck.push({ color, value: String(n) });
    }

    ["Skip", "Reverse", "+2"].forEach(value => {
      deck.push({ color, value });
      deck.push({ color, value });
    });
  });

  for (let i = 0; i < 4; i++) {
    deck.push({ color: "wild", value: "Wild" });
    deck.push({ color: "wild", value: "+4" });
  }

  return deck.sort(() => Math.random() - 0.5);
}

function startGame() {
  const deck = makeDeck();
  const player = deck.splice(0, 7);
  const cpu = deck.splice(0, 7);
  const first = deck.shift();

  return {
    deck,
    player,
    cpu,
    top: first,
    turn: "player",
    activeColor: first.color,
    message: "Your turn! Play a card.",
    over: false
  };
}

const cardStyle = (color) => ({
  background: {
    red: "#e53935",
    blue: "#1976d2",
    green: "#2e9d50",
    yellow: "#e8c522",
    wild: "linear-gradient(135deg,#e53935 25%,#1976d2 25% 50%,#2e9d50 50% 75%,#e8c522 75%)"
  }[color],
  color: color === "yellow" ? "#171717" : "white",
  border: "3px solid white",
  borderRadius: 12,
  width: 65,
  height: 95,
  fontSize: 17,
  fontWeight: 900,
  cursor: "pointer",
  boxShadow: "0 4px 10px #0008"
});

export default function App() {
  const [game, setGame] = useState(startGame);

  function playable(card, state) {
    return (
      card.color === "wild" ||
      card.color === state.activeColor ||
      card.value === state.top.value
    );
  }

  function drawCard(state, who) {
    if (!state.deck.length) {
      return state;
    }

    const newDeck = [...state.deck];
    const card = newDeck.shift();

    return {
      ...state,
      deck: newDeck,
      [who]: [...state[who], card]
    };
  }

  function playCard(index, who) {
    setGame(old => {
      if (old.over || old.turn !== who) return old;

      const hand = [...old[who]];
      const card = hand[index];

      if (!playable(card, old)) return old;

      hand.splice(index, 1);

      const next = {
        ...old,
        [who]: hand,
        top: card,
        activeColor: card.color === "wild"
          ? colors[Math.floor(Math.random() * 4)]
          : card.color
      };

      if (hand.length === 0) {
        next.over = true;
        next.message = who === "player"
          ? "🏆 YOU WIN! UNO CHAMPION!"
          : "🤖 CPU WINS! TRY AGAIN!";
        return next;
      }

      let nextTurn = who === "player" ? "cpu" : "player";

      if (card.value === "Skip" || card.value === "Reverse") {
        nextTurn = who;
      }

      if (card.value === "+2" || card.value === "+4") {
        const target = nextTurn;
        const amount = card.value === "+2" ? 2 : 4;

        for (let i = 0; i < amount; i++) {
          const drawn = drawCard(next, target);
          next.deck = drawn.deck;
          next[target] = drawn[target];
        }

        nextTurn = who;
      }

      next.turn = nextTurn;
      next.message = who === "player"
        ? "Nice move! CPU's turn."
        : "CPU played a card! Your turn.";

      return next;
    });
  }

  function drawPlayer() {
    setGame(old => {
      if (old.turn !== "player" || old.over) return old;

      const next = drawCard(old, "player");
      return {
        ...next,
        turn: "cpu",
        message: "You drew a card. CPU's turn."
      };
    });
  }

  useEffect(() => {
    if (game.turn !== "cpu" || game.over) return;

    const timer = setTimeout(() => {
      setGame(old => {
        if (old.turn !== "cpu" || old.over) return old;

        const index = old.cpu.findIndex(card => playable(card, old));

        if (index !== -1) {
          const hand = [...old.cpu];
          const card = hand.splice(index, 1)[0];

          if (hand.length === 0) {
            return {
              ...old,
              cpu: hand,
              top: card,
              over: true,
              message: "🤖 CPU WINS! TRY AGAIN!"
            };
          }

          const next = {
            ...old,
            cpu: hand,
            top: card,
            activeColor: card.color === "wild"
              ? colors[Math.floor(Math.random() * 4)]
              : card.color
          };

          let nextTurn = "player";

          if (card.value === "Skip" || card.value === "Reverse") {
            nextTurn = "cpu";
          }

          if (card.value === "+2" || card.value === "+4") {
            const amount = card.value === "+2" ? 2 : 4;
            for (let i = 0; i < amount; i++) {
              const drawn = drawCard(next, "player");
              next.deck = drawn.deck;
              next.player = drawn.player;
            }
            nextTurn = "cpu";
          }

          return {
            ...next,
            turn: nextTurn,
            message: "CPU played " + card.value + ". Your turn!"
          };
        }

        const next = drawCard(old, "cpu");
        return {
          ...next,
          turn: "player",
          message: "CPU drew a card. Your turn!"
        };
      });
    }, 1100);

    return () => clearTimeout(timer);
  }, [game]);

  return (
    <div style={{
      minHeight: "100vh",
      background: "radial-gradient(circle,#29204b,#090911)",
      color: "white",
      fontFamily: "Arial",
      textAlign: "center",
      padding: 15
    }}>
      <h1 style={{ color: "#ffd700", fontSize: 29 }}>
        🃏 LAMBO'S UNO ARENA
      </h1>

      <p style={{ color: "#aaa" }}>THE ULTIMATE CARD BATTLE</p>

      <div style={{
        background: "#191927",
        padding: 18,
        borderRadius: 18,
        maxWidth: 650,
        margin: "auto"
      }}>
        <h2>🤖 CPU OPPONENT</h2>
        <p>Cards remaining: {game.cpu.length}</p>

        <div style={{ fontSize: 38, margin: 15 }}>🎴 🎴 🎴</div>

        <h3>TABLE</h3>

        <div style={{ display: "flex", justifyContent: "center", gap: 25 }}>
          <div>
            <p>TOP CARD</p>
            <div style={{
              ...cardStyle(game.top.color),
              width: 85,
              height: 120,
              display: "grid",
              placeItems: "center",
              fontSize: 22
            }}>
              {game.top.value}
            </div>
          </div>

          <div>
            <p>ACTIVE COLOUR</p>
            <div style={{
              ...cardStyle(game.activeColor),
              width: 85,
              height: 120
            }} />
          </div>
        </div>

        <h3 style={{ color: "#ffd700" }}>{game.message}</h3>

        <button
          onClick={drawPlayer}
          disabled={game.turn !== "player" || game.over}
          style={{
            padding: 13,
            borderRadius: 10,
            background: "#7044d7",
            color: "white",
            fontWeight: "bold",
            border: 0,
            margin: 10
          }}>
          + DRAW CARD
        </button>

        <p>YOUR HAND ({game.player.length} cards)</p>

        <div style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 8
        }}>
          {game.player.map((card, i) => (
            <button
              key={i}
              onClick={() => playCard(i, "player")}
              disabled={game.turn !== "player" || game.over || !playable(card, game)}
              style={{
                ...cardStyle(card.color),
                opacity: playable(card, game) ? 1 : 0.4,
                transform: "none"
              }}>
              {card.value}
            </button>
          ))}
        </div>

        <button
          onClick={() => setGame(startGame())}
          style={{
            background: "#d52c48",
            color: "white",
            border: 0,
            borderRadius: 12,
            padding: 15,
            margin: 25,
            fontWeight: "bold",
            fontSize: 17
          }}>
          🔄 NEW GAME
        </button>
      </div>

      <p style={{ color: "#888", fontSize: 12 }}>
        LAMBO BRO • UNO ARENA
      </p>
    </div>
  );
}
