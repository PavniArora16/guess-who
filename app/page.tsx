
"use client";

import { useState } from "react";

export default function Home() {
  const [roomCode, setRoomCode] = useState("");

  return (
    <main className="min-h-screen bg-[#f8f5ef] text-[#252525]">
      <nav className="flex items-center justify-between px-8 py-6">
        <h1 className="text-2xl font-black tracking-tight">
          WHO'S THAT?
        </h1>
        <span className="text-sm font-medium">
          THE CELEBRITY GUESSING GAME
        </span>
      </nav>

      <section className="mx-auto flex max-w-3xl flex-col items-center px-6 pt-24 text-center">
        <p className="mb-5 rounded-full bg-white px-5 py-2 text-sm shadow-sm">
          ✨ A little mystery. A lot of guessing.
        </p>

        <h2 className="text-6xl font-black leading-tight">
          Think you know
          <br />
          <span className="text-[#e56b52]">everyone?</span>
        </h2>

        <p className="mt-6 max-w-lg text-lg text-gray-600">
          Pick a celebrity, ask clever questions,
          eliminate the possibilities and guess
          who your opponent is hiding.
        </p>

        <div className="mt-12 flex w-full max-w-md flex-col gap-4">
          <button className="rounded-xl bg-[#e56b52] px-8 py-4 font-bold text-white shadow-lg transition hover:bg-[#cf5842]">
            CREATE A ROOM
          </button>

          <div className="flex gap-2">
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="Enter room code"
              className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-4 outline-none focus:border-[#e56b52]"
            />

            <button className="rounded-xl bg-[#252525] px-6 font-bold text-white">
              JOIN
            </button>
          </div>
        </div>

        <p className="mt-12 text-sm text-gray-500">
          👥 2 PLAYERS · 1 MYSTERY · ENDLESS POSSIBILITIES
        </p>
      </section>
    </main>
  );
}
