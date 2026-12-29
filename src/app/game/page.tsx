
"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

const celebrities = [
  { id: 1, name: "Taylor Swift", image: "celebrities/Taylor_Swift.png" },
  { id: 2, name: "Shah Rukh Khan", image: "celebrities/Shah_Rukh_Khan.png" },
  { id: 3, name: "Zendaya", image: "celebrities/Zendaya.png" },
  { id: 4, name: "Virat Kohli", image: "celebrities/Virat_Kohli.png" },
  { id: 5, name: "Ariana Grande", image: "celebrities/Ariana_Grande.png" },
  { id: 6, name: "Ryan Reynolds", image: "celebrities/Ryan_Reynolds.png" },
  { id: 7, name: "Deepika Padukone", image: "celebrities/Deepika_Padukone.png" },
  { id: 8, name: "Chris Hemsworth", image: "celebrities/Chris_Hemsworth.png" },
  { id: 9, name: "Rihanna", image: "celebrities/Rihanna.png" },
  { id: 10, name: "Ranbir Kapoor", image: "celebrities/Ranbir_Kapoor.png" },
  { id: 11, name: "Jensen Huang", image: "celebrities/Jensen_Huang.png" },
  { id: 12, name: "Cristiano Ronaldo", image: "celebrities/Cristiano_Ronaldo.png" },
];

export default function Game() {
  const [roomCode, setRoomCode] = useState("");
  const [selectedCelebrity, setSelectedCelebrity] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [selectionCount, setSelectionCount] = useState(0);
  const [opponentName, setOpponentName] = useState("your opponent");
  const [eliminated, setEliminated] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("room");

    if (code) {
      setRoomCode(code.toUpperCase());
    } else {
      setError("Room code is missing.");
      setInitialLoading(false);
    }
  }, []);

  // Restore the player's own selection after refresh.
  useEffect(() => {
    if (!roomCode) return;

    async function loadPlayerData() {
      setInitialLoading(true);
      setError("");

      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError || !userData.user) {
        setError("Please return to the home page and rejoin the room.");
        setInitialLoading(false);
        return;
      }

      const { data: room, error: roomError } = await supabase
        .from("game_rooms")
        .select("player_a_id, player_b_id, player_a_name, player_b_name")
        .eq("room_code", roomCode)
        .single();

      if (roomError || !room) {
        setError("Could not find this room.");
        setInitialLoading(false);
        return;
      }

      const isPlayerA = room.player_a_id === userData.user.id;
      const isPlayerB = room.player_b_id === userData.user.id;

      if (!isPlayerA && !isPlayerB) {
        setError("You are not a player in this room.");
        setInitialLoading(false);
        return;
      }

      setOpponentName(
        isPlayerA
          ? room.player_b_name || "Player B"
          : room.player_a_name || "Player A"
      );

      const { data: savedSelection, error: selectionError } =
        await supabase.rpc("get_my_secret_selection", {
          input_code: roomCode,
        });

      if (selectionError) {
        setError(selectionError.message);
        setInitialLoading(false);
        return;
      }

      if (savedSelection !== null) {
        setSelectedCelebrity(savedSelection);
        setSubmitted(true);
      }

      setInitialLoading(false);
    }

    loadPlayerData();
  }, [roomCode]);

  // Check whether both players have selected.
  useEffect(() => {
    if (!roomCode || !submitted) return;

    async function checkSelections() {
      const { data, error } = await supabase.rpc(
        "get_selection_count",
        { input_code: roomCode }
      );

      if (!error) {
        setSelectionCount(data);
      }
    }

    checkSelections();

    const interval = setInterval(checkSelections, 3000);

    return () => clearInterval(interval);
  }, [roomCode, submitted]);

  async function confirmSelection() {
    if (selectedCelebrity === null) {
      setError("Please select a celebrity first.");
      return;
    }

    setLoading(true);
    setError("");

    const { data, error } = await supabase.rpc(
      "submit_secret_celebrity",
      {
        input_code: roomCode,
        input_celebrity_id: selectedCelebrity,
      }
    );

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setSelectionCount(data);
    setSubmitted(true);
  }

  function toggleCelebrity(id: number) {
    setEliminated((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  const selectedName = celebrities.find(
    (celebrity) => celebrity.id === selectedCelebrity
  )?.name;

  if (initialLoading) {
    return (
      <main className="min-h-screen bg-[#f8f5ef] p-8">
        <h1 className="text-3xl font-black">WHO'S THAT?</h1>
        <p className="mt-6">Loading your game...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] p-8 text-[#252525]">
      <h1 className="text-3xl font-black">WHO'S THAT?</h1>

      <p className="mt-3 text-sm text-gray-500">
        ROOM: {roomCode}
      </p>

      {!submitted ? (
        <>
          <h2 className="mt-8 text-2xl font-bold">
            Choose a celebrity for {opponentName}
          </h2>

          <p className="mt-2 text-gray-600">
            Your opponent will have to guess your selection.
            Keep it secret!
          </p>

          <p className="mt-3 font-bold text-[#e56b52]">
            {selectedName
              ? `You are choosing: ${selectedName}`
              : "Select one celebrity"}
          </p>
        </>
      ) : (
        <>
          <div className="mt-8 rounded-xl bg-white p-6 shadow-md">
            <p className="text-sm font-semibold text-gray-500">
              YOUR SECRET SELECTION
            </p>

            <h2 className="mt-2 text-2xl font-black text-[#e56b52]">
              {selectedName}
            </h2>

            <p className="mt-2 text-gray-600">
              You chose {selectedName} for {opponentName}.
            </p>

            <p className="mt-4 font-bold">
              <span className="text-[#e56b52]">Locked!</span>
              {" "}You cannot change this selection.
            </p>
          </div>

          <p className="mt-6 text-gray-600">
            Waiting for {opponentName} to choose...
          </p>

          <p className="mt-2 font-bold text-[#e56b52]">
            {selectionCount}/2 players have selected.
          </p>

          {selectionCount === 2 && (
            <div className="mt-5 rounded-xl bg-white p-5 shadow">
              <h3 className="text-xl font-bold">
                Both players are ready! 🎉
              </h3>
              <p className="mt-2 text-gray-600">
                Secret selections are complete.
              </p>
            </div>
          )}
        </>
      )}

      {!submitted && (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-6">
            {celebrities.map((celebrity) => (
              <button
                key={celebrity.id}
                onClick={() => setSelectedCelebrity(celebrity.id)}
                className={`overflow-hidden rounded-xl bg-white shadow-md transition ${
                  selectedCelebrity === celebrity.id
                    ? "ring-4 ring-[#e56b52]"
                    : "hover:-translate-y-1"
                }`}
              >
                <img
                  src={celebrity.image}
                  alt={celebrity.name}
                  className="h-full w-full object-cover object-center"
                />

                <p className="p-3 font-bold">{celebrity.name}</p>
              </button>
            ))}
          </div>

          <button
            onClick={confirmSelection}
            disabled={loading || selectedCelebrity === null}
            className="mt-8 rounded-xl bg-[#e56b52] px-8 py-4 font-bold text-white disabled:opacity-50"
          >
            {loading ? "SAVING..." : "CONFIRM MY CELEBRITY"}
          </button>
        </>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}
    </main>
  );
}
