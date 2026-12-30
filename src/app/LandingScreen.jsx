"use client";
import { useEffect, useRef, useState } from "react";

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bungee&family=Nunito:wght@500;700;900&display=swap');
.wt{font-family:Nunito,sans-serif;background:radial-gradient(circle at 50% -10%,#5b3fd1,#1b1446 55%,#100c2e)}
.wt-d{font-family:Bungee,Impact,sans-serif}
.wt-bulbs{height:12px;background:radial-gradient(circle,#ffd23f 4px,transparent 5px) 0 0/28px 12px;animation:blink 1s steps(2) infinite}
.wt-btn{box-shadow:0 5px 0 rgba(0,0,0,.35);transition:transform .1s,box-shadow .1s}
.wt-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 1px 0 rgba(0,0,0,.35)}
.wt button:focus-visible{outline:3px solid #2ee6c9;outline-offset:3px}
.wt-card{animation:bob 3s ease-in-out infinite}
@keyframes blink{50%{opacity:.45}}
@keyframes bob{50%{translate:0 -12px}}
@media(prefers-reduced-motion:reduce){.wt *{animation:none!important}}
`;

function useMusic() {
  const ctx = useRef(null);
  const timer = useRef(null);
  const [on, setOn] = useState(false);

  const stop = () => {
    clearInterval(timer.current);
    ctx.current?.close();
    ctx.current = null;
  };

  const bar = () => {
    const c = ctx.current;
    [262, 330, 392, 523, 220, 262, 330, 440].forEach((f, i) => {
      const t = c.currentTime + i * 0.25;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 0.23);
    });
  };

  const toggle = () => {
    if (on) stop();
    else {
      ctx.current = new (window.AudioContext || window.webkitAudioContext)();
      bar();
      timer.current = setInterval(bar, 2000);
    }
    setOn(!on);
  };

  useEffect(() => stop, []);
  return { on, toggle };
}

const field = "w-full min-w-0 rounded-2xl bg-white px-4 py-4 font-bold text-[#1b1446] outline-none focus:ring-4 focus:ring-[#2ee6c9]";

export default function LandingScreen(p) {
  const music = useMusic();
  const [copied, setCopied] = useState(false);
  const named = p.playerName.trim().length > 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(p.createdCode);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="wt min-h-screen overflow-hidden p-4 text-white md:p-8">
      <style>{CSS}</style>
      <div className="flex justify-end">
        <button onClick={music.toggle} aria-pressed={music.on} className="rounded-full bg-white/10 px-4 py-2 font-black">
          {music.on ? "🔊 Music on" : "🔇 Music off"}
        </button>
      </div>

      <section className="mx-auto max-w-md text-center">
        <div aria-hidden className="my-6 flex justify-center gap-3">
          {[-10, 0, 10].map((r, i) => (
            <div key={r} style={{ rotate: `${r}deg` }}>
              <div className="wt-card wt-d grid h-28 w-20 place-content-center rounded-2xl border-4 border-[#ffd23f] bg-[#2b2168] text-5xl"
                style={{ animationDelay: `${i * 0.3}s` }}>?</div>
            </div>
          ))}
        </div>

        <h1 className="wt-d text-5xl text-[#ffd23f] drop-shadow-[0_5px_0_#ff4f8b] md:text-6xl">WHO’S THAT?</h1>
        <p className="mt-5 text-lg text-white/80">Ask clever questions. Flip the suspects. Unmask your friend’s secret celebrity.</p>
        <div className="wt-bulbs my-6" />

        <div className="space-y-4 rounded-3xl border border-white/15 bg-white/10 p-5">
          <input value={p.playerName} onChange={(e) => p.setPlayerName(e.target.value)}
            placeholder="Your player name" aria-label="Your name" maxLength={20} className={field} />

          <button onClick={p.createRoom} disabled={p.loading}
            className="wt-btn wt-d w-full rounded-2xl bg-[#ffd23f] py-4 text-[#1b1446] disabled:opacity-50">
            {p.loading ? "Please wait…" : "Create a room"}
          </button>

          <p className="text-sm text-white/60">or join your friend</p>

          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!p.loading) p.joinRoom(); }}>
            <input value={p.roomCode} onChange={(e) => p.setRoomCode(e.target.value.toUpperCase())}
              placeholder="Room code" aria-label="Room code" maxLength={6} className={`${field} tracking-widest`} />
            <button disabled={p.loading} className="wt-btn wt-d rounded-2xl bg-[#ff4f8b] px-6 disabled:opacity-50">Join</button>
          </form>

          {!named && <p className="text-sm text-white/60">Enter your name to start.</p>}
          {p.error && <p role="alert" className="rounded-xl bg-red-600 p-3 font-bold">{p.error}</p>}
        </div>

        {p.createdCode && (
          <div role="status" className="mt-5 rounded-3xl bg-white p-6 text-[#1b1446]">
            <p className="font-bold">Send this code to your friend</p>
            <p className="wt-d my-2 text-4xl tracking-widest">{p.createdCode}</p>
            <button onClick={copy} className="rounded-full bg-[#1b1446] px-5 py-2 font-bold text-white">
              {copied ? "Copied!" : "Copy code"}
            </button>
            <p className="mt-4 font-black">
              {p.playerCount === 1 ? "Waiting for player 2…" : "Both players are in! 🎉"}
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
