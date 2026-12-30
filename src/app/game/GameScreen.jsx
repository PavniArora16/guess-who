"use client";
import { useEffect, useRef, useState } from "react";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bungee&family=Nunito:wght@500;700;900&display=swap');
.wt{font-family:Nunito,sans-serif;background:radial-gradient(circle at 50% -10%,#5b3fd1,#1b1446 55%,#100c2e)}
.wt-d{font-family:Bungee,Impact,sans-serif}
.wt-bulbs{height:12px;background:radial-gradient(circle,#ffd23f 4px,transparent 5px) 0 0/28px 12px;animation:blink 1s steps(2) infinite}
.wt-btn{box-shadow:0 5px 0 rgba(0,0,0,.35);transition:transform .1s,box-shadow .1s}
.wt-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.35)}
.wt-flip{transform-style:preserve-3d;transition:transform .45s}
.wt-face{backface-visibility:hidden;-webkit-backface-visibility:hidden}
.wt button:focus-visible{outline:3px solid #2ee6c9;outline-offset:3px}
@keyframes blink{50%{opacity:.45}}
@keyframes fall{to{transform:translateY(110vh) rotate(720deg)}}
@media(prefers-reduced-motion:reduce){.wt *{animation:none!important;transition:none!important}}
`;

/* All audio is synthesized, so there are no files to host. */
function useAudio() {
  const ctx = useRef(null);
  const loop = useRef(null);
  const [on, setOn] = useState(false);

  const tone = (freq, delay = 0, dur = 0.15, vol = 0.08, type = "triangle") => {
    const c = ctx.current;
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur);
  };

  const bar = () => {
    const bass = [110, 110, 131, 147, 98, 98, 123, 147];
    const lead = [440, 0, 523, 659, 0, 587, 523, 0];
    bass.forEach((f, i) => {
      tone(f, i * 0.25, 0.22, 0.06);
      if (lead[i]) tone(lead[i], i * 0.25, 0.12, 0.02, "square");
    });
  };

  const stop = () => clearInterval(loop.current);
  const toggle = () => {
    if (on) {
      stop();
      ctx.current?.close();
      ctx.current = null;
    } else {
      ctx.current = new (window.AudioContext || window.webkitAudioContext)();
      bar();
      loop.current = setInterval(bar, 2000);
    }
    setOn(!on);
  };
  useEffect(() => () => { stop(); ctx.current?.close(); }, []);

  const play = (notes) => notes.forEach((f, i) => tone(f, i * 0.09, 0.2, 0.12));
  return { on, toggle, play };
}

function Card({ c, out, picked, onClick }) {
  return (
    <button onClick={onClick} aria-pressed={picked || out}
      className={`relative aspect-[3/4] rounded-2xl transition hover:-translate-y-1 ${picked ? "ring-4 ring-[#2ee6c9] -translate-y-2" : ""}`}
      style={{ perspective: 800 }}>
      <div className="wt-flip absolute inset-0" style={{ transform: out ? "rotateY(180deg)" : "none" }}>
        <div className="wt-face absolute inset-0 flex flex-col overflow-hidden rounded-2xl border-4 border-[#ffd23f] bg-white">
          <img src={c.image} alt={c.name} className="min-h-0 w-full flex-1 object-cover object-top" />
          <span className="px-1 py-2 text-sm font-black text-[#1b1446]">{c.name}</span>
        </div>
        <div className="wt-face absolute inset-0 grid place-content-center rounded-2xl border-4 border-white/20 bg-[#2b2168]"
          style={{ transform: "rotateY(180deg)" }}>
          <span className="wt-d text-5xl text-white/30">?</span>
          <span className="mt-2 px-1 text-xs text-white/50">{c.name}</span>
        </div>
      </div>
    </button>
  );
}

const panel = "rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur";
const primary = "wt-btn wt-d rounded-2xl bg-[#ffd23f] px-6 py-4 text-[#1b1446] disabled:opacity-40";

export default function GameScreen(p) {
  const { opponentName, celebrities, eliminated, gameState, gameStarted, submitted, pendingQuestion } = p;
  const audio = useAudio();
  const [confirming, setConfirming] = useState(false);
  const finished = gameState?.status === "finished";
  const won = finished && gameState.winner_id === p.userId;
  const left = celebrities.length - eliminated.length;
  const last = p.questions[p.questions.length - 1];

  useEffect(() => { if (gameStarted && p.isMyTurn && !finished) audio.play([523, 784]); }, [p.isMyTurn, gameStarted]);
  useEffect(() => { if (last?.answer) audio.play(last.answer === "Yes" ? [659, 988] : [330, 220]); }, [last?.answer]);
  useEffect(() => { if (finished) audio.play(won ? [523, 659, 784, 1047] : [392, 330, 262, 196]); }, [finished]);

  const status = !submitted ? `Pick a celebrity for ${opponentName}`
    : !gameStarted ? `Waiting for ${opponentName} (${p.selectionCount}/2 ready)`
    : finished ? "Game over"
    : p.canAnswer && pendingQuestion ? "Answer the question!"
    : pendingQuestion ? `${opponentName} is thinking…`
    : p.isMyTurn ? "Your turn. Ask away!" : `${opponentName}’s turn`;

  return (
    <main className="wt min-h-screen p-4 text-white md:p-8">
      <style>{CSS}</style>
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="wt-d text-3xl text-[#ffd23f] drop-shadow-[0_4px_0_#ff4f8b] md:text-5xl">WHO’S THAT?</h1>
          <div className="flex items-center gap-2">
            <button onClick={() => navigator.clipboard?.writeText(p.roomCode)} title="Copy room code"
              className="rounded-full bg-white/10 px-4 py-2 font-black">Room {p.roomCode} ⧉</button>
            <button onClick={audio.toggle} aria-pressed={audio.on}
              className="rounded-full bg-white/10 px-4 py-2 font-black">{audio.on ? "🔊 Sound on" : "🔇 Sound off"}</button>
          </div>
        </header>
        <div className="wt-bulbs my-4" />

        <div role="status" className={`wt-d rounded-2xl p-4 text-center text-lg ${p.isMyTurn && gameStarted && !finished ? "bg-[#ff4f8b]" : "bg-white/10"}`}>
          {status}
        </div>
        {p.error && <p role="alert" className="mt-3 rounded-xl bg-red-600 p-3 font-bold">{p.error}</p>}

        {submitted && (
          <p className="mt-4 text-center">
            🔒 Your secret for {opponentName}: <b className="text-[#2ee6c9]">{p.selectedName}</b>
          </p>
        )}

        {!submitted && (
          <>
            <div className="mt-6 grid grid-cols-3 gap-3 md:grid-cols-6">
              {celebrities.map((c) => (
                <Card key={c.id} c={c} picked={p.selectedCelebrity === c.id}
                  onClick={() => { audio.play([440]); p.setSelectedCelebrity(c.id); }} />
              ))}
            </div>
            <div className="sticky bottom-3 mt-6 text-center">
              <button onClick={p.confirmSelection} disabled={p.loading || p.selectedCelebrity === null} className={primary}>
                {p.loading ? "Locking in…" : p.selectedName ? `Lock in ${p.selectedName}` : "Select a celebrity"}
              </button>
            </div>
          </>
        )}

        {finished && (
          <section className={`${panel} mt-6 text-center`}>
            <h2 className="wt-d text-4xl text-[#ffd23f]">{won ? "You won! 🏆" : `${opponentName} wins!`}</h2>
            <button onClick={p.playAgain} disabled={p.loading} className={`${primary} mt-5`}>
              {p.loading ? "Starting…" : "Play again"}
            </button>
          </section>
        )}
        {won && Array.from({ length: 40 }, (_, i) => (
          <i key={i} aria-hidden className="pointer-events-none fixed -top-4 h-3 w-2"
            style={{ left: `${(i * 37) % 100}%`, background: ["#ffd23f", "#ff4f8b", "#2ee6c9"][i % 3],
              animation: `fall ${2 + (i % 5) * 0.4}s ${(i % 9) * 0.15}s linear forwards` }} />
        ))}

        {gameStarted && (
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <section>
              <div className="flex items-center justify-between">
                <h2 className="wt-d text-xl">Your board</h2>
                <b className="text-[#2ee6c9]">{left} still in play</b>
              </div>
              <div className="my-3 h-3 rounded-full bg-white/10">
                <div className="h-full rounded-full bg-[#2ee6c9] transition-all"
                  style={{ width: `${(eliminated.length / (celebrities.length - 1)) * 100}%` }} />
              </div>
              <div className="grid grid-cols-3 gap-3 md:grid-cols-4">
                {celebrities.map((c) => (
                  <Card key={c.id} c={c} out={eliminated.includes(c.id)}
                    onClick={() => { audio.play([220]); p.toggleCelebrity(c.id); }} />
                ))}
              </div>
              {gameState?.status === "playing" && (
                <button onClick={() => setConfirming(true)} className={`${primary} mt-5 w-full`}
                  disabled={!p.isMyTurn || !!pendingQuestion || left !== 1 || p.guessLoading}>
                  {p.guessLoading ? "Guessing…" : left === 1 ? "Make final guess" : "Narrow it to one to guess"}
                </button>
              )}
            </section>

            <aside className={panel}>
              {!gameState ? <p>Loading questions…</p> : !finished && pendingQuestion ? (
                <div className="rounded-2xl bg-white p-4 text-[#1b1446]">
                  <p className="text-sm font-bold">{p.canAnswer ? `${opponentName} asks` : "You asked"}</p>
                  <p className="text-xl font-black">{pendingQuestion.question_text}</p>
                  {p.canAnswer && (
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {[["Yes", "bg-[#2ee6c9]"], ["No", "bg-[#ff4f8b]"]].map(([a, bg]) => (
                        <button key={a} onClick={() => p.answerQuestion(pendingQuestion.id, a)} disabled={p.questionLoading}
                          className={`wt-btn wt-d rounded-2xl py-4 ${bg}`}>{a}</button>
                      ))}
                    </div>
                  )}
                </div>
              ) : !finished && p.isMyTurn ? (
                <>
                  {p.questionCategories.map((cat) => (
                    <details key={cat.category} className="mb-2 rounded-xl bg-white/10 p-3">
                      <summary className="cursor-pointer font-black">{cat.category}</summary>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {cat.questions.map((q) => (
                          <button key={q} onClick={() => p.askQuestion(q)} disabled={p.questionLoading}
                            className="rounded-full bg-white px-3 py-2 text-left text-sm font-bold text-[#1b1446]">{q}</button>
                        ))}
                      </div>
                    </details>
                  ))}
                  <textarea value={p.customQuestion} onChange={(e) => p.setCustomQuestion(e.target.value)}
                    maxLength={250} rows={2} placeholder="Or type your own yes/no question" aria-label="Your question"
                    className="mt-2 w-full rounded-xl p-3 text-white" />
                  <button onClick={() => p.askQuestion(p.customQuestion)} className={`${primary} mt-2 w-full`}
                    disabled={p.questionLoading || !p.customQuestion.trim()}>
                    {p.questionLoading ? "Asking…" : "Ask"}
                  </button>
                </>
              ) : null}

              <h3 className="wt-d mt-5">Clue log</h3>
              <ul className="mt-2 max-h-80 space-y-2 overflow-y-auto">
                {p.questions.length === 0 && <li className="text-white/60">No clues yet.</li>}
                {[...p.questions].reverse().map((q) => (
                  <li key={q.id} className="flex justify-between gap-3 rounded-xl bg-white/10 p-3">
                    <span>
                      <small className="block text-white/60">{q.asked_by === p.userId ? "You" : opponentName}</small>
                      {q.question_text}
                    </span>
                    <b className={q.answer === "No" ? "text-[#ff8bb3]" : "text-[#2ee6c9]"}>{q.answer ?? "…"}</b>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        )}
      </div>

      {confirming && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-20 grid place-items-center bg-black/70 p-4">
          <div className="max-w-sm rounded-3xl bg-[#2b2168] p-6 text-center">
            <h2 className="wt-d text-2xl text-[#ffd23f]">One shot only</h2>
            <p className="my-3">Guess <b>{celebrities.find((c) => !eliminated.includes(c.id))?.name}</b>? If you’re wrong, {opponentName} wins.</p>
            <button autoFocus onClick={() => setConfirming(false)} className="mr-4 font-bold underline">Keep playing</button>
            <button onClick={() => { setConfirming(false); p.submitFinalGuess(); }} className={primary}>Guess</button>
          </div>
        </div>
      )}
    </main>
  );
}
