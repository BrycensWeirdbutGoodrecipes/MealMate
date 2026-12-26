"use client";

import { useState } from "react";

type Recipe = {
  title: string;
  blurb: string;
  time_min: number;
  servings: number;
  est_cost_usd: number;
  ingredients: string[];
  steps: string[];
  needs_from_store: string[];
};

type Store = { name: string; type: string; distance_km: number; lat: number; lon: number };

const EQUIPMENT = ["Stove", "Oven", "Microwave", "Air Fryer", "Grill", "Toaster"];
const BUDGETS = ["$5-10", "$10-20", "$20-35", "$35-50", "$50+"];
const SKILL = ["Kid-friendly", "Easy", "Medium", "Chef mode"];
const TIMES = ["15 min", "30 min", "60 min", "90+ min"];
const CUISINES = ["Any", "Italian", "Mexican", "American", "Asian", "Mediterranean", "Comfort", "Weirdbutgood 🦊"];

export default function Home() {
  const [zip, setZip] = useState("");
  const [people, setPeople] = useState(4);
  const [budget, setBudget] = useState(BUDGETS[1]);
  const [cuisine, setCuisine] = useState(CUISINES[0]);
  const [skill, setSkill] = useState(SKILL[1]);
  const [time, setTime] = useState(TIMES[1]);
  const [equipment, setEquipment] = useState<string[]>(["Stove", "Oven"]);
  const [allergies, setAllergies] = useState("");
  const [dislikes, setDislikes] = useState("");
  const [haveAtHome, setHaveAtHome] = useState("");
  const [weirdMode, setWeirdMode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [error, setError] = useState<string | null>(null);

  const toggleGear = (g: string) =>
    setEquipment((e) => (e.includes(g) ? e.filter((x) => x !== g) : [...e, g]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRecipes([]);
    setStores([]);
    try {
      const [rRes, sRes] = await Promise.all([
        fetch("/api/recipes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            people, budget, cuisine, skill, time, equipment,
            allergies, dislikes, haveAtHome, weirdMode,
          }),
        }),
        zip ? fetch(`/api/stores?zip=${encodeURIComponent(zip)}`) : Promise.resolve(null),
      ]);
      if (!rRes.ok) throw new Error("Recipe fetch failed");
      const rJson = await rRes.json();
      setRecipes(rJson.recipes || []);
      if (sRes) {
        const sJson = await sRes.json();
        setStores(sJson.stores || []);
      }
    } catch (err: any) {
      setError(err.message || "Something broke");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <header className="text-center mb-10">
        <h1 className="text-5xl font-bold text-tomato mb-2">MealMate</h1>
        <p className="text-ink/70 text-lg">
          Tell us your kitchen. We'll tell you dinner.
        </p>
      </header>

      <form onSubmit={submit} className="bg-white rounded-2xl shadow p-6 space-y-6 border-2 border-ink/10">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Zip code (for nearby stores)">
            <input value={zip} onChange={(e) => setZip(e.target.value)} placeholder="10013"
              className="input" inputMode="numeric" maxLength={10} />
          </Field>
          <Field label="How many people?">
            <input type="number" min={1} max={20} value={people}
              onChange={(e) => setPeople(parseInt(e.target.value) || 1)} className="input" />
          </Field>
          <Field label="Budget">
            <select value={budget} onChange={(e) => setBudget(e.target.value)} className="input">
              {BUDGETS.map((b) => <option key={b}>{b}</option>)}
            </select>
          </Field>
          <Field label="Cuisine">
            <select value={cuisine} onChange={(e) => setCuisine(e.target.value)} className="input">
              {CUISINES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Skill level">
            <select value={skill} onChange={(e) => setSkill(e.target.value)} className="input">
              {SKILL.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Time to cook">
            <select value={time} onChange={(e) => setTime(e.target.value)} className="input">
              {TIMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
        </div>

        <Field label="What you can cook on (tap to toggle)">
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT.map((g) => (
              <button type="button" key={g} onClick={() => toggleGear(g)}
                className={`px-3 py-1.5 rounded-full border-2 text-sm ${
                  equipment.includes(g)
                    ? "bg-olive text-white border-olive"
                    : "bg-white text-ink/70 border-ink/20"
                }`}>
                {g}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Allergies (comma-separated)">
          <input value={allergies} onChange={(e) => setAllergies(e.target.value)}
            placeholder="peanuts, dairy, gluten" className="input" />
        </Field>
        <Field label="Dislikes (comma-separated)">
          <input value={dislikes} onChange={(e) => setDislikes(e.target.value)}
            placeholder="mushrooms, olives" className="input" />
        </Field>
        <Field label="What's already in your kitchen? (optional — we'll work it in)">
          <textarea value={haveAtHome} onChange={(e) => setHaveAtHome(e.target.value)}
            placeholder="chicken, rice, 2 eggs, half an onion, soy sauce"
            className="input min-h-[80px]" />
        </Field>

        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={weirdMode} onChange={(e) => setWeirdMode(e.target.checked)}
            className="w-5 h-5" />
          <span>Weirdbutgood mode <span className="text-xl">🦊</span> — give me one wildcard recipe</span>
        </label>

        {error && <div className="text-tomato font-medium">{error}</div>}

        <button type="submit" disabled={loading}
          className="w-full bg-tomato text-white font-bold py-4 rounded-xl text-lg hover:bg-tomato/90 disabled:opacity-50">
          {loading ? "Cooking up ideas…" : "Find me dinner"}
        </button>
      </form>

      {stores.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-bold mb-3">Nearby stores</h2>
          <ul className="space-y-2">
            {stores.map((s, i) => (
              <li key={i} className="bg-white rounded-lg p-3 border border-ink/10 flex justify-between">
                <span><strong>{s.name}</strong> <span className="text-ink/60 text-sm">— {s.type}</span></span>
                <span className="text-ink/60 text-sm">{s.distance_km.toFixed(1)} km</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recipes.length > 0 && (
        <section className="mt-10 space-y-6">
          <h2 className="text-2xl font-bold">Your recipes</h2>
          {recipes.map((r, i) => <RecipeCard key={i} r={r} />)}
        </section>
      )}

      <footer className="mt-16 text-center text-ink/50 text-sm">
        Built by Brycen · a WeirdbutGood joint
      </footer>

      <style jsx>{`
        .input {
          width: 100%;
          padding: 0.65rem 0.9rem;
          border: 2px solid rgba(31, 27, 22, 0.15);
          border-radius: 0.6rem;
          background: white;
          font-size: 1rem;
        }
        .input:focus { outline: none; border-color: #E85D4C; }
      `}</style>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-ink/80 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function RecipeCard({ r }: { r: Recipe }) {
  return (
    <article className="bg-white rounded-2xl p-6 shadow border-2 border-ink/10">
      <div className="flex justify-between items-start mb-2">
        <h3 className="text-2xl font-bold">{r.title}</h3>
        <span className="text-tomato font-bold">${r.est_cost_usd.toFixed(2)}</span>
      </div>
      <p className="text-ink/70 mb-3">{r.blurb}</p>
      <div className="text-sm text-ink/60 mb-4">
        {r.time_min} min · serves {r.servings}
      </div>
      <h4 className="font-bold mt-4 mb-1">Ingredients</h4>
      <ul className="list-disc pl-5 text-sm space-y-1">
        {r.ingredients.map((x, i) => <li key={i}>{x}</li>)}
      </ul>
      {r.needs_from_store.length > 0 && (
        <>
          <h4 className="font-bold mt-4 mb-1">Shopping list</h4>
          <ul className="list-disc pl-5 text-sm space-y-1 text-olive">
            {r.needs_from_store.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </>
      )}
      <h4 className="font-bold mt-4 mb-1">Steps</h4>
      <ol className="list-decimal pl-5 text-sm space-y-1">
        {r.steps.map((x, i) => <li key={i}>{x}</li>)}
      </ol>
    </article>
  );
}
