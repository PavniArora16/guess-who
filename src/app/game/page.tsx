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

const questionCategories = [
  {
    category: "Nationality",
    questions: [
      "Is your celebrity Indian?",
      "Is your celebrity American?",
      "Is your celebrity from another country?",
    ],
  },
  {
    category: "Profession",
    questions: [
      "Is your celebrity an actor?",
      "Is your celebrity a singer?",
      "Is your celebrity an athlete?",
      "Is your celebrity an entrepreneur?",
    ],
  },
  {
    category: "Fame & Achievements",
    questions: [
      "Is your celebrity known internationally?",
      "Has your celebrity won a major award?",
      "Is your celebrity primarily known for entertainment?",
    ],
  },
];

type GameQuestion = {
  id: string;
  asked_by: string;
  question_text: string;
  answer: string | null;
  turn_number: number;
};

type GameState = {
  current_turn_player_id: string | null;
  questions: GameQuestion[];
};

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

  const [userId, setUserId] = useState("");
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [customQuestion, setCustomQuestion] = useState("");
  const [questionLoading, setQuestionLoading] = useState(false);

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

      setUserId(userData.user.id);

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
        setSelectionCount(data ?? 0);
      }
    }

    checkSelections();

    const interval = setInterval(checkSelections, 3000);

    return () => clearInterval(interval);
  }, [roomCode, submitted]);


  const gameStarted = selectionCount === 2;
  // Load and refresh the question history and current turn.
  useEffect(() => {
    if (!roomCode || !gameStarted) return;

    async function loadGameState() {
      const { data, error } = await supabase.rpc("get_game_state", {
        input_code: roomCode,
      });

      if (!error && data) {
        setGameState(data as GameState);
      }
    }

    loadGameState();

    const interval = setInterval(loadGameState, 2000);

    return () => clearInterval(interval);
  }, [roomCode, gameStarted]);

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

  async function askQuestion(question: string) {
    if (!question.trim()) return;

    setQuestionLoading(true);
    setError("");

    const { error } = await supabase.rpc("ask_game_question", {
      input_code: roomCode,
      input_question: question.trim(),
    });

    setQuestionLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    setCustomQuestion("");
  }

  async function answerQuestion(
    questionId: string,
    answer: "Yes" | "No"
  ) {
    setQuestionLoading(true);
    setError("");

    const { error } = await supabase.rpc("answer_game_question", {
      input_code: roomCode,
      input_question_id: questionId,
      input_answer: answer,
    });

    setQuestionLoading(false);

    if (error) {
      setError(error.message);
    }
  }

  const selectedName = celebrities.find(
    (celebrity) => celebrity.id === selectedCelebrity
  )?.name;

  

  const questions = gameState?.questions ?? [];

  const pendingQuestion =
    questions.find((question) => question.answer === null) ?? null;

  const isMyTurn =
    gameState?.current_turn_player_id === userId;

  const canAnswer =
    pendingQuestion !== null &&
    pendingQuestion.asked_by !== userId;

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

          {!gameStarted ? (
            <>
              <p className="mt-6 text-gray-600">
                Waiting for {opponentName} to choose...
              </p>

              <p className="mt-2 font-bold text-[#e56b52]">
                {selectionCount}/2 players have selected.
              </p>
            </>
          ) : (
            <div className="mt-6 rounded-xl bg-white p-5 shadow">
              <h2 className="text-2xl font-black">
                Both players are ready! 🎉
              </h2>

              <p className="mt-2 text-gray-600">
                Guess the celebrity your opponent selected for you!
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
                  className="h-40 w-full object-cover object-center"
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

      {gameStarted && (
        <>
          {/* QUESTIONS SECTION */}
          <section className="mt-8 rounded-xl bg-white p-6 shadow-md">
            <h2 className="text-2xl font-black">
              Questions & Answers
            </h2>

            {!gameState ? (
              <p className="mt-4 text-gray-500">
                Loading questions...
              </p>
            ) : (
              <>
                <div className="mt-4 rounded-lg bg-[#f8f5ef] p-4">
                  {pendingQuestion ? (
                    <>
                      <p className="font-bold text-[#e56b52]">
                        {canAnswer
                          ? `${opponentName} asked you:`
                          : "Waiting for your opponent to answer:"}
                      </p>

                      <p className="mt-2 text-lg font-semibold">
                        {pendingQuestion.question_text}
                      </p>

                      {canAnswer && (
                        <div className="mt-4 flex gap-3">
                          <button
                            onClick={() =>
                              answerQuestion(pendingQuestion.id, "Yes")
                            }
                            disabled={questionLoading}
                            className="rounded-lg bg-green-600 px-6 py-3 font-bold text-white disabled:opacity-50"
                          >
                            YES
                          </button>

                          <button
                            onClick={() =>
                              answerQuestion(pendingQuestion.id, "No")
                            }
                            disabled={questionLoading}
                            className="rounded-lg bg-red-500 px-6 py-3 font-bold text-white disabled:opacity-50"
                          >
                            NO
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="font-bold text-[#e56b52]">
                      {isMyTurn
                        ? "It's your turn to ask a question!"
                        : `Waiting for ${opponentName} to ask a question...`}
                    </p>
                  )}
                </div>

                {isMyTurn && !pendingQuestion && (
                  <div className="mt-6">
                    <h3 className="text-lg font-bold">
                      Choose a question
                    </h3>

                    {questionCategories.map((category) => (
                      <div key={category.category} className="mt-5">
                        <h4 className="mb-2 font-bold text-[#e56b52]">
                          {category.category}
                        </h4>

                        <div className="flex flex-wrap gap-2">
                          {category.questions.map((question) => (
                            <button
                              key={question}
                              onClick={() => askQuestion(question)}
                              disabled={questionLoading}
                              className="rounded-lg border border-gray-300 px-3 py-2 text-left text-sm transition hover:border-[#e56b52] hover:bg-[#fff5f1] disabled:opacity-50"
                            >
                              {question}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}

                    <div className="mt-6">
                      <h3 className="font-bold">
                        Or ask your own question
                      </h3>

                      <textarea
                        value={customQuestion}
                        onChange={(e) => setCustomQuestion(e.target.value)}
                        placeholder="Type your question here..."
                        maxLength={250}
                        className="mt-2 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-[#e56b52]"
                        rows={3}
                      />

                      <button
                        onClick={() => askQuestion(customQuestion)}
                        disabled={
                          questionLoading || !customQuestion.trim()
                        }
                        className="mt-3 rounded-lg bg-[#e56b52] px-6 py-3 font-bold text-white disabled:opacity-50"
                      >
                        {questionLoading ? "SENDING..." : "ASK QUESTION"}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* QUESTION HISTORY */}
            <div className="mt-8 border-t border-gray-200 pt-5">
              <h3 className="text-lg font-bold">
                Question History
              </h3>

              {questions.length === 0 ? (
                <p className="mt-3 text-sm text-gray-500">
                  No questions asked yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {questions.map((question) => (
                    <div
                      key={question.id}
                      className="rounded-lg bg-[#f8f5ef] p-4"
                    >
                      <p className="text-xs font-semibold text-gray-500">
                        QUESTION {question.turn_number}
                        {" · "}
                        {question.asked_by === userId
                          ? "YOU ASKED"
                          : `${opponentName.toUpperCase()} ASKED`}
                      </p>

                      <p className="mt-2 font-semibold">
                        {question.question_text}
                      </p>

                      <p className="mt-2 font-bold text-[#e56b52]">
                        {question.answer ?? "Awaiting answer..."}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* GUESS WHO BOARD */}
          <h2 className="mt-8 text-2xl font-bold">
            Your Guess Who Board
          </h2>

          <p className="mt-2 text-gray-600">
            Click on a celebrity to eliminate them. Click again to bring them back.
          </p>

          <p className="mt-3 font-bold text-[#e56b52]">
            {eliminated.length} eliminated · {12 - eliminated.length} remaining
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-6">
            {celebrities.map((celebrity) => {
              const isEliminated = eliminated.includes(celebrity.id);

              return (
                <button
                  key={celebrity.id}
                  onClick={() => toggleCelebrity(celebrity.id)}
                  className={`overflow-hidden rounded-xl bg-white shadow-md transition ${
                    isEliminated
                      ? "opacity-30 grayscale"
                      : "hover:-translate-y-1"
                  }`}
                >
                  <img
                    src={celebrity.image}
                    alt={celebrity.name}
                    className="h-40 w-full object-cover object-center"
                  />

                  <p className="p-3 font-bold">
                    {celebrity.name}
                  </p>
                </button>
              );
            })}
          </div>
        </>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}
    </main>
  );
}