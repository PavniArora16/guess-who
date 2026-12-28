"use client";

import { useState } from "react";

const celebrities = [
  { id: 1, name: "Taylor Swift", image: "separated_caricatures/Taylor_Swift.png" },
  { id: 2, name: "Shah Rukh Khan", image: "separated_caricatures/Shah_Rukh_Khan.png" },
  { id: 3, name: "Zendaya", image: "separated_caricatures/Zendaya.png" },
  { id: 4, name: "Virat Kohli", image: "separated_caricatures/Virat_Kohli.png" },
  { id: 5, name: "Ariana Grande", image: "separated_caricatures/Ariana_Grande.png" },
  { id: 6, name: "Ryan Reynolds", image: "separated_caricatures/Ryan_Reynolds.png" },
  { id: 7, name: "Deepika Padukone", image: "separated_caricatures/Deepika_Padukone.png" },
  { id: 8, name: "Chris Hemsworth", image: "separated_caricatures/Chris_Hemsworth.png" },
  { id: 9, name: "Rihanna", image: "separated_caricatures/Rihanna.png" },
  { id: 10, name: "Ranbir Kapoor", image: "separated_caricatures/Ranbir_Kapoor.png" },
  { id: 11, name: "Jensen Huang", image: "separated_caricatures/Jensen_Huang.png" },
  { id: 12, name: "Cristiano Ronaldo", image: "separated_caricatures/Cristiano_Ronaldo.png" },
];

export default function Game() {
  const [eliminated, setEliminated] = useState<number[]>([]);

  function toggleCelebrity(id: number) {
    setEliminated((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] p-8 text-[#252525]">
      <h1 className="text-3xl font-black">WHO'S THAT?</h1>

      <p className="mt-4 text-gray-600">
        Click a celebrity to eliminate them. Click again to bring them back.
      </p>
      

      <p className="mt-3 font-bold text-[#e56b52]">
        {celebrities.length - eliminated.length} celebrities remaining
      </p>


      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-6">
        {celebrities.map((celebrity) => (
          <button
            key={celebrity.id}
            onClick={() => toggleCelebrity(celebrity.id)}
            className={`overflow-hidden rounded-xl bg-white shadow-md transition ${
              eliminated.includes(celebrity.id)
                ? "opacity-30 grayscale"
                : "hover:-translate-y-1"
            }`}
          >
            <img
              src={celebrity.image}
              alt={celebrity.name}
              className="h-full w-full object-cover object-center "
            />

            <p className="p-3 font-bold">{celebrity.name}</p>
          </button>
        ))}
      </div>
    </main>
  );
}