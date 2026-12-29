
"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";

export default function Home() {
  const [roomCode, setRoomCode] = useState("");
  const [createdCode, setCreatedCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [playerCount, setPlayerCount] = useState(1);
  const [error, setError] = useState("");
  const [playerName, setPlayerName] = useState("");

  const router = useRouter();

  async function getGuestUserId() {
    const { data: sessionData } =
      await supabase.auth.getSession();

    if (sessionData.session) {
      return sessionData.session.user.id;
    }

    const { data, error } =
      await supabase.auth.signInAnonymously();

    if (error) throw error;

    return data.user.id;
  }

  async function createRoom() {
    setError("");

    if (!playerName.trim()) {
      setError("Please enter your name first.");
      return;
    }

    setLoading(true);
    setCreatedCode("");

    try {
      const userId = await getGuestUserId();

      const characters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      const randomValues = crypto.getRandomValues(
        new Uint8Array(6)
      );

      const code = Array.from(randomValues)
        .map((value) => characters[value % characters.length])
        .join("");

      const { data, error } = await supabase
        .from("game_rooms")
        .insert({
          room_code: code,
          status: "waiting",
          player_count: 1,
          player_a_name: playerName.trim(),
          player_a_id: userId,
        })
        .select("room_code")
        .single();

      if (error) throw error;

      setCreatedCode(data.room_code);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!createdCode) return;

    const channel = supabase
      .channel(`room-${createdCode}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "game_rooms",
          filter: `room_code=eq.${createdCode}`,
        },
        (payload) => {
          setPlayerCount(payload.new.player_count);

          if (payload.new.player_count === 2) {
            router.push(`/game?room=${createdCode}`);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [createdCode, router]);

  async function joinRoom() {
    setError("");

    if (!playerName.trim()) {
      setError("Please enter your name first.");
      return;
    }

    if (roomCode.trim().length !== 6) {
      setError("Please enter a valid 6-character room code.");
      return;
    }

    setLoading(true);

    try {
      await getGuestUserId();

      const { data, error } = await supabase.rpc(
        "join_game_room",
        {
          input_code: roomCode.trim().toUpperCase(),
          input_name: playerName.trim(),
        }
      );

      if (error) throw error;

      if (data === true) {
        router.push(
          `/game?room=${roomCode.trim().toUpperCase()}`
        );
      } else {
        setError("Room not found or already full.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] text-[#252525]">
      <nav className="flex items-center justify-between px-8 py-6">
        <h1 className="text-2xl font-black">WHO'S THAT?</h1>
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
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Enter your name"
            maxLength={20}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-4 outline-none focus:border-[#e56b52]"
          />

          <button
            onClick={createRoom}
            disabled={loading}
            className="rounded-xl bg-[#e56b52] px-8 py-4 font-bold text-white shadow-lg hover:bg-[#cf5842] disabled:opacity-50"
          >
            {loading ? "PLEASE WAIT..." : "CREATE A ROOM"}
          </button>

          <div className="flex gap-2">
            <input
              value={roomCode}
              onChange={(e) =>
                setRoomCode(e.target.value.toUpperCase())
              }
              placeholder="Enter room code"
              maxLength={6}
              className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-4 py-4 outline-none focus:border-[#e56b52]"
            />

            <button
              onClick={joinRoom}
              disabled={loading}
              className="rounded-xl bg-[#252525] px-6 font-bold text-white disabled:opacity-50"
            >
              JOIN
            </button>
          </div>

          {createdCode && (
            <div className="mt-4 rounded-xl bg-white p-6 shadow-md">
              <p className="text-sm text-gray-500">
                YOUR ROOM HAS BEEN CREATED!
              </p>

              <p className="mt-2 text-4xl font-black tracking-widest text-[#e56b52]">
                {createdCode}
              </p>

              <p className="mt-2 text-sm text-gray-500">
                Share this code with your friend.
              </p>

              <p className="mt-4 font-semibold">
                {playerCount === 1
                  ? "Waiting for player 2..."
                  : "Both players have joined! 🎉"}
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}
        </div>

        <p className="mt-12 text-sm text-gray-500">
          👥 2 PLAYERS · 1 MYSTERY · ENDLESS POSSIBILITIES
        </p>
      </section>
    </main>
  );
}
