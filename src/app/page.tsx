
"use client";

import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import { useRouter } from "next/navigation";
import LandingScreen from "./LandingScreen";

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
  <LandingScreen
    {...{
      playerName, setPlayerName, createRoom, loading, roomCode, setRoomCode,
      joinRoom, createdCode, playerCount, error,
    }}
  />
);
}
