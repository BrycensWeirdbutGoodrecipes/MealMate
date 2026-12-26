"use client";

import { useEffect, useState } from "react";

type Recipe = {
  title: string;
  blurb: string;
  time_min: number;
  servings: number;
  est_cost_usd: number;
  restaurant_cost_usd: number;
  ingredients: string[];
  steps: string[];
  needs_from_store: string[];
  vibe_color?: "warm" | "cool" | "spicy" | "sweet";
};

type Store = { name: string; type: string; distance_km: number; lat: number; lon: number };

const EQUIPMENT = ["Stove", "Oven", "Microwave", "Air Fryer", "Grill", "Toaster"];
const BUDGETS = ["$5-10", "$10-20", "$20-35", "$35-50", "$50+"];
const SKILL = ["Kid-friendly", "Easy", "Medium", "Chef mode"];
const TIMES = ["15 min", "30 min", "60 min", "90+ min"];
const CUISINES = ["Any", "Italian", "Mexican", "American", "Asian", "Mediterranean", "Comfort", "Weirdbutgood 🦊"];

const VIBE_BG: Record<string, string> = {
  warm: "bg-[#FFE8D1] border-[#E85D4C]",
  cool: "bg-[#E8F0E4] border-[#5A7A3C]",
  spicy: "bg-[#FFD4CF] border-[#C83E2F]",
  sweet: "bg-[#FFF0E8] border-[#E8A05D]",
};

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
  const [totalSaved, setTotalSaved] = useState(0);
  const [cooksCount, setCooksCount] = useState(0);

  useEffect(() => {
    const t = Number(localStorage.getItem("mealmate.totalSaved") || "0");
    const c = Number(localStorage.getItem("mealmate.cooksCount") || "0");
    setTotalSaved(t); setCooksCount(c);
  }, []);

  const toggleGear = (g: string) =>
    setEquipment((e) => (e.includes(g) ? e.filter((x) => x !== g) : [...e, g]));

  const markCooked = (r: Recipe) => {
    const saved = Math.max(0, r.restaurant_cost_usd - r.est_cost_usd);
    const newTotal = totalSaved + saved;
    const newCount = cooksCount + 1;
    setTotalSaved(newTotal);
    setCooksCount(newCount);
    localStorage.setItem("mealmate.totalSaved", String(newTotal));
    localStorage.setItem("mealmate.cooksCount", String(newCount));
  };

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
      <header className="text-center mb-6">
        <h1 className="text-6xl font-bold text-tomato mb-2">MealMate</h1>
        <p className="text-ink/70 text-lg italic">Tell us your kitchen. We'll tell you dinner.</p>
      </header>

      {cooksCount > 0 && (
        <div className="mb-6 bg-olive/10 border-2 border-olive rounded-2xl p-4 text-center">
          <div className="text-sm text-olive font-bold uppercase tracking-wider">Your savings 💰</div>
          <div className="text-4xl font-bold text-olive mt-1">${totalSaved.toFixed(2)}</div>
          <div className="text-sm text-ink/70 mt-1">
            saved across {cooksCount} meal{cooksCount === 1 ? "" : "s"} cooked at home
          </div>
        </div>
      )}

      <form onSubmit={submit} className="bg-white rounded-2xl shadow-lg p-6 space-y-6 border-2 border-ink/10">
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
                className={`px-3 py-1.5 rounded-full border-2 text-sm font-semibold ${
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

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" checked={weirdMode} onChange={(e) => setWeirdMode(e.target.checked)}
            className="w-5 h-5 accent-tomato" />
          <span>Weirdbutgood mode <span className="text-xl">🦊</span> — give me a wildcard recipe</span>
        </label>

        {error && <div className="text-tomato font-bold">{error}</div>}

        <button type="submit" disabled={loading}
          className="w-full bg-tomato text-white font-bold py-4 rounded-xl text-lg hover:bg-tomato/90 disabled:opacity-50 shadow-md">
          {loading ? "Cooking up ideas…" : "Find me dinner →"}
        </button>
      </form>

      {stores.length > 0 && (
        <section className="mt-10">
          <h2 className="text-3xl font-bold mb-3">Nearby stores</h2>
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
        <section className="mt-10 space-y-8">
          <h2 className="text-3xl font-bold">Your recipes</h2>
          {recipes.map((r, i) => <RecipeCard key={i} r={r} onCook={() => markCooked(r)} />)}
        </section>
      )}

      <footer className="mt-16 text-center text-ink/50 text-sm">
        Built by Brycen · a WeirdbutGood joint 🦊
      </footer>

      <style jsx>{`
        .input {
          width: 100%;
          padding: 0.65rem 0.9rem;
          border: 2px solid rgba(31, 27, 22, 0.15);
          border-radius: 0.6rem;
          background: white;
          font-size: 1rem;
          font-family: inherit;
        }
        .input:focus { outline: none; border-color: #E85D4C; }
      `}</style>
    </main>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-ink/80 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function RecipeCard({ r, onCook }: { r: Recipe; onCook: () => void }) {
  const [cooked, setCooked] = useState(false);
  const saved = Math.max(0, r.restaurant_cost_usd - r.est_cost_usd);
  const vibe = VIBE_BG[r.vibe_color || "warm"];

  return (
    <article className={`rounded-3xl p-6 border-4 shadow-lg ${vibe} relative transform hover:-rotate-1 transition-transform`}>
      <div className="absolute -top-3 -right-3 bg-olive text-white text-sm font-bold px-3 py-1.5 rounded-full shadow-md">
        save ${saved.toFixed(2)}
      </div>

      <h3 className="text-3xl font-bold mb-2 pr-20">{r.title}</h3>
      <p className="text-ink/80 italic mb-4">{r.blurb}</p>

      <div className="flex flex-wrap gap-2 mb-5 text-sm">
        <span className="bg-white/70 px-3 py-1 rounded-full border border-ink/15">
          ⏱ {r.time_min} min
        </span>
        <span className="bg-white/70 px-3 py-1 rounded-full border border-ink/15">
          🍽 serves {r.servings}
        </span>
        <span className="bg-white/70 px-3 py-1 rounded-full border border-ink/15">
          🏠 ${r.est_cost_usd.toFixed(2)}
        </span>
        <span className="bg-white/70 px-3 py-1 rounded-full border border-ink/15 line-through text-ink/50">
          takeout ${r.restaurant_cost_usd.toFixed(2)}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <h4 className="font-bold text-lg mb-2 border-b-2 border-ink/20 pb-1">Ingredients</h4>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {r.ingredients.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
          {r.needs_from_store.length > 0 && (
            <>
              <h4 className="font-bold text-lg mt-4 mb-2 border-b-2 border-ink/20 pb-1">
                Shopping list 🛒
              </h4>
              <ul className="list-disc pl-5 text-sm space-y-1 text-olive font-semibold">
                {r.needs_from_store.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </>
          )}
        </div>
        <div>
          <h4 className="font-bold text-lg mb-2 border-b-2 border-ink/20 pb-1">Steps</h4>
          <ol className="list-decimal pl-5 text-sm space-y-2">
            {r.steps.map((x, i) => <li key={i}>{x}</li>)}
          </ol>
        </div>
      </div>

      <button
        onClick={() => { if (!cooked) { onCook(); setCooked(true); } }}
        disabled={cooked}
        className={`mt-6 w-full font-bold py-3 rounded-xl transition ${
          cooked
            ? "bg-olive text-white cursor-default"
            : "bg-white hover:bg-ink hover:text-white border-2 border-ink/80 text-ink"
        }`}
      >
        {cooked ? `✓ Cooked — saved $${saved.toFixed(2)}` : `I cooked this → save $${saved.toFixed(2)}`}
      </button>
    </article>
  );
}
