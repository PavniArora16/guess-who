"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";
import GameScreen from "./GameScreen";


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
  status: "waiting" | "playing" | "finished";
  winner_id: string | null;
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
  const [guessLoading, setGuessLoading] = useState(false);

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

    if (data === 0) {
          setSelectedCelebrity(null);
          setSubmitted(false);
          setEliminated([]);
          setGameState(null);
          setCustomQuestion("");
        }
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

      if (error) {
        setError("Game state error: " + error.message);
        return;
      }

      if (data) {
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

  const submitFinalGuess = async () => {
  const remainingCelebrities = celebrities.filter(
    (celebrity) => !eliminated.includes(celebrity.id)
  );

  if (remainingCelebrities.length !== 1) return;

  setGuessLoading(true);
  setError("");

  const { error } = await supabase.rpc("submit_final_guess", {
    input_code: roomCode,
    input_celebrity_id: remainingCelebrities[0].id,
  });

  setGuessLoading(false);

  if (error) {
    setError(error.message);
  }
};

const playAgain = async () => {
  setLoading(true);
  setError("");

  const { error } = await supabase.rpc("rematch_game", {
    input_code: roomCode,
  });

  setLoading(false);

  if (error) {
    setError(error.message);
    return;
  }

  setSelectedCelebrity(null);
  setSubmitted(false);
  setSelectionCount(0);
  setEliminated([]);
  setGameState(null);
  setCustomQuestion("");
};

  const selectedName = celebrities.find(
    (celebrity) => celebrity.id === selectedCelebrity
  )?.name;

  

  const questions = gameState?.questions ?? [];

  const pendingQuestion =
    questions.find((question) => question.answer === null) ?? null;

  const isMyTurn = gameState?.current_turn_player_id === userId;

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
  <GameScreen
    {...{
      roomCode, submitted, opponentName, selectedName, selectedCelebrity,
      setSelectedCelebrity, celebrities, confirmSelection, loading, gameStarted,
      selectionCount, gameState, pendingQuestion, canAnswer, answerQuestion,
      questionLoading, isMyTurn, questionCategories, askQuestion, customQuestion,
      setCustomQuestion, questions, userId, playAgain, eliminated,
      toggleCelebrity, submitFinalGuess, guessLoading, error,
    }}
  />
);
}