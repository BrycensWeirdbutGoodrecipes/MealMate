"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MEAL_MOODS, CUISINES, ALLERGENS, COMMON_DISLIKES, PROTEINS, APPLIANCES,
  SKILL, TIMES, DAYS, BUDGET_MIN, BUDGET_MAX, BUDGET_STEP,
} from "./lib/options";

type Recipe = {
  title: string; blurb: string; time_min: number; servings: number;
  est_cost_usd: number; restaurant_cost_usd: number;
  ingredients: string[]; steps: string[]; needs_from_store: string[];
  vibe_color?: "warm" | "cool" | "spicy" | "sweet";
};
type Store = { name: string; type: string; distance_km: number };

type Prefs = {
  zip: string; people: number; cookingDays: boolean[]; budget: number;
  moods: string[]; cuisines: string[]; skill: string; time: string;
  allergens: string[]; dislikesTiles: string[]; dislikesCustom: string;
  likes: string[]; appliances: string[]; haveAtHome: string; weirdMode: boolean;
};

const EMPTY: Prefs = {
  zip: "", people: 4, cookingDays: [false,false,false,false,false,true,false],
  budget: 50, moods: ["family"], cuisines: ["any"], skill: "easy", time: "30",
  allergens: ["none"], dislikesTiles: [], dislikesCustom: "",
  likes: ["chicken"], appliances: ["stove","oven"], haveAtHome: "", weirdMode: false,
};

const STEPS = ["Household", "Days & Budget", "Meal Mood", "Cuisines", "Skill & Time", "Allergens", "Dislikes", "Likes", "Appliances", "Kitchen & Store"] as const;

export default function Home() {
  const [tab, setTab] = useState<"plan" | "choices" | "results" | "shop" | "about">("plan");
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [totalSaved, setTotalSaved] = useState(0);
  const [cooksCount, setCooksCount] = useState(0);

  useEffect(() => {
    const t = Number(localStorage.getItem("mealmate.totalSaved") || "0");
    const c = Number(localStorage.getItem("mealmate.cooksCount") || "0");
    const p = localStorage.getItem("mealmate.prefs");
    setTotalSaved(t); setCooksCount(c);
    if (p) try { setPrefs(JSON.parse(p)); } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem("mealmate.prefs", JSON.stringify(prefs));
  }, [prefs]);

  const update = <K extends keyof Prefs>(k: K, v: Prefs[K]) =>
    setPrefs((p) => ({ ...p, [k]: v }));
  const toggle = <K extends keyof Prefs>(k: K, value: string) =>
    setPrefs((p) => {
      const list = p[k] as unknown as string[];
      const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
      return { ...p, [k]: next as any };
    });

  const markCooked = (r: Recipe) => {
    const saved = Math.max(0, r.restaurant_cost_usd - r.est_cost_usd);
    const nt = totalSaved + saved, nc = cooksCount + 1;
    setTotalSaved(nt); setCooksCount(nc);
    localStorage.setItem("mealmate.totalSaved", String(nt));
    localStorage.setItem("mealmate.cooksCount", String(nc));
  };

  const findDinner = async () => {
    setLoading(true); setRecipes([]); setStores([]);
    try {
      const [rRes, sRes] = await Promise.all([
        fetch("/api/recipes", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(prefs),
        }),
        prefs.zip ? fetch(`/api/stores?zip=${encodeURIComponent(prefs.zip)}`) : Promise.resolve(null),
      ]);
      const rJson = await rRes.json();
      setRecipes(rJson.recipes || []);
      if (sRes) { const sJson = await sRes.json(); setStores(sJson.stores || []); }
      setTab("results");
    } finally { setLoading(false); }
  };

  const shoppingList = useMemo(() => {
    const items = new Set<string>();
    recipes.forEach((r) => r.needs_from_store.forEach((x) => items.add(x)));
    return Array.from(items);
  }, [recipes]);

  return (
    <div className="min-h-screen pb-28 bg-cream">
      <TopBar totalSaved={totalSaved} cooksCount={cooksCount} />

      {tab === "plan" && (
        <PlanTab
          prefs={prefs}
          onStart={() => { setStep(0); setTab("choices"); }}
          recipes={recipes}
          loading={loading}
          goResults={() => setTab("results")}
        />
      )}

      {tab === "choices" && (
        <ChoicesWizard
          step={step} setStep={setStep}
          prefs={prefs} update={update} toggle={toggle}
          onDone={findDinner} loading={loading}
        />
      )}

      {tab === "results" && (
        <ResultsTab
          recipes={recipes} stores={stores} onCook={markCooked}
          onBack={() => setTab("choices")}
        />
      )}

      {tab === "shop" && <ShopTab items={shoppingList} stores={stores} />}

      {tab === "about" && <AboutTab />}

      <BottomNav tab={tab} setTab={setTab} />
    </div>
  );
}

function TopBar({ totalSaved, cooksCount }: { totalSaved: number; cooksCount: number }) {
  return (
    <header className="bg-tomato text-white px-5 pt-6 pb-10 rounded-b-[2rem] shadow-md">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-4xl font-bold">MealMate</h1>
          <p className="opacity-90 text-sm mt-0.5">tell us your kitchen, we'll tell you dinner</p>
        </div>
        <div className="text-5xl">🍳</div>
      </div>
      {cooksCount > 0 && (
        <div className="mt-5 bg-white/20 backdrop-blur rounded-2xl p-3 flex justify-between items-center">
          <div>
            <div className="text-xs uppercase tracking-wider opacity-90 font-bold">You've saved</div>
            <div className="text-3xl font-bold">${totalSaved.toFixed(2)}</div>
          </div>
          <div className="text-right">
            <div className="text-xs opacity-90">meals cooked</div>
            <div className="text-2xl font-bold">{cooksCount}</div>
          </div>
        </div>
      )}
    </header>
  );
}

function PlanTab({ prefs, onStart, recipes, loading, goResults }:
  { prefs: Prefs; onStart: () => void; recipes: Recipe[]; loading: boolean; goResults: () => void }) {
  return (
    <main className="p-5 space-y-5">
      <section className="bg-white rounded-3xl p-6 shadow-sm">
        <h2 className="text-2xl font-bold mb-2">What's cooking?</h2>
        <p className="text-ink/70 mb-5">Tell MealMate about your kitchen and we'll build tonight's menu.</p>
        <button onClick={onStart}
          className="w-full bg-tomato text-white font-bold py-4 rounded-2xl text-lg shadow-md hover:bg-tomato/90 active:scale-98">
          Plan my meals →
        </button>
        {recipes.length > 0 && !loading && (
          <button onClick={goResults}
            className="w-full mt-3 bg-olive text-white font-bold py-3 rounded-2xl">
            See your {recipes.length} recipe{recipes.length === 1 ? "" : "s"} 🍽️
          </button>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3">
        <StatCard title="Cooking for" value={`${prefs.people}`} emoji="👨‍👩‍👧‍👦" />
        <StatCard title="Budget" value={`$${prefs.budget}`} emoji="💰" />
        <StatCard title="Picked" value={`${prefs.moods.length} mood${prefs.moods.length === 1 ? "" : "s"}`} emoji="😋" />
        <StatCard title="Avoiding" value={`${prefs.allergens.filter(a => a !== "none").length + prefs.dislikesTiles.length}`} emoji="🚫" />
      </section>

      <section className="bg-butter/30 border-2 border-butter rounded-3xl p-5">
        <h3 className="text-xl font-bold mb-1">🦊 Weirdbutgood</h3>
        <p className="text-sm text-ink/80 mb-3">Toggle the wildcard mode — one surprise creative recipe every batch.</p>
        <p className="text-sm font-bold">
          Status: <span className={prefs.weirdMode ? "text-olive" : "text-ink/60"}>
            {prefs.weirdMode ? "ON — bring the heat" : "off — turn it on in Choices"}
          </span>
        </p>
      </section>
    </main>
  );
}

function StatCard({ title, value, emoji }: { title: string; value: string; emoji: string }) {
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm">
      <div className="text-2xl">{emoji}</div>
      <div className="text-xs text-ink/60 mt-1 font-semibold uppercase">{title}</div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}

function ChoicesWizard({ step, setStep, prefs, update, toggle, onDone, loading }:
  {
    step: number; setStep: (n: number) => void; prefs: Prefs;
    update: <K extends keyof Prefs>(k: K, v: Prefs[K]) => void;
    toggle: <K extends keyof Prefs>(k: K, value: string) => void;
    onDone: () => void; loading: boolean;
  }) {
  const last = step === STEPS.length - 1;

  return (
    <main className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}
          className="text-ink/60 font-bold disabled:opacity-30">← back</button>
        <div className="text-sm text-ink/60 font-bold">Step {step + 1} of {STEPS.length}</div>
        <div className="w-14" />
      </div>
      <div className="h-2 bg-ink/10 rounded-full mb-5 overflow-hidden">
        <div className="h-full bg-olive transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
      </div>

      <h2 className="text-3xl font-bold mb-5">{STEPS[step]}</h2>

      <div className="bg-white rounded-3xl p-5 shadow-sm">
        {step === 0 && <StepHousehold prefs={prefs} update={update} />}
        {step === 1 && <StepDaysBudget prefs={prefs} update={update} />}
        {step === 2 && <StepTiles opts={MEAL_MOODS} selected={prefs.moods} onToggle={(k) => toggle("moods", k)} max={3} caption="Pick up to 3" />}
        {step === 3 && <StepTiles opts={CUISINES} selected={prefs.cuisines} onToggle={(k) => toggle("cuisines", k)} caption="Pick as many as you want" />}
        {step === 4 && <StepSkillTime prefs={prefs} update={update} />}
        {step === 5 && <StepTiles opts={ALLERGENS} selected={prefs.allergens} onToggle={(k) => toggle("allergens", k)} caption="Pick anything to avoid" />}
        {step === 6 && <StepDislikes prefs={prefs} update={update} toggle={toggle} />}
        {step === 7 && <StepTiles opts={PROTEINS} selected={prefs.likes} onToggle={(k) => toggle("likes", k)} caption="Lean toward these proteins" />}
        {step === 8 && <StepTiles opts={APPLIANCES} selected={prefs.appliances} onToggle={(k) => toggle("appliances", k)} caption="Pick everything you can use" />}
        {step === 9 && <StepKitchenStore prefs={prefs} update={update} />}
      </div>

      <div className="mt-6">
        {!last ? (
          <button onClick={() => setStep(step + 1)}
            className="w-full bg-tomato text-white font-bold py-4 rounded-2xl text-lg shadow-md">
            Next →
          </button>
        ) : (
          <button onClick={onDone} disabled={loading}
            className="w-full bg-olive text-white font-bold py-5 rounded-2xl text-xl shadow-md disabled:opacity-60">
            {loading ? "Cooking up ideas…" : "Find me dinner 🍳"}
          </button>
        )}
      </div>
    </main>
  );
}

function StepHousehold({ prefs, update }: { prefs: Prefs; update: any }) {
  return (
    <div className="space-y-5">
      <div>
        <Label>How many are you cooking for?</Label>
        <div className="flex items-center justify-center gap-5 mt-2">
          <button onClick={() => update("people", Math.max(1, prefs.people - 1))}
            className="w-14 h-14 bg-tomato text-white rounded-full text-3xl font-bold shadow-md">−</button>
          <div className="text-center">
            <div className="text-6xl font-bold text-tomato">{prefs.people}</div>
            <div className="text-sm text-ink/60">people</div>
          </div>
          <button onClick={() => update("people", Math.min(20, prefs.people + 1))}
            className="w-14 h-14 bg-tomato text-white rounded-full text-3xl font-bold shadow-md">+</button>
        </div>
      </div>
    </div>
  );
}

function StepDaysBudget({ prefs, update }: { prefs: Prefs; update: any }) {
  return (
    <div className="space-y-6">
      <div>
        <Label>Which days are you cooking?</Label>
        <div className="flex justify-between gap-1 mt-3">
          {DAYS.map((d, i) => (
            <button key={i} onClick={() => {
              const next = [...prefs.cookingDays]; next[i] = !next[i]; update("cookingDays", next);
            }}
              className={`w-11 h-11 rounded-full font-bold border-2 transition ${
                prefs.cookingDays[i] ? "bg-olive text-white border-olive" : "bg-white text-ink/50 border-ink/15"
              }`}>{d}</button>
          ))}
        </div>
      </div>
      <div>
        <Label>Budget</Label>
        <div className="text-center my-3">
          <span className="text-5xl font-bold text-tomato">${prefs.budget}</span>
          <span className="text-ink/60 ml-2 text-sm font-semibold">
            {prefs.cookingDays.filter(Boolean).length > 0
              ? `for ${prefs.cookingDays.filter(Boolean).length} day${prefs.cookingDays.filter(Boolean).length === 1 ? "" : "s"}`
              : "total"}
          </span>
        </div>
        <input type="range" min={BUDGET_MIN} max={BUDGET_MAX} step={BUDGET_STEP}
          value={prefs.budget} onChange={(e) => update("budget", +e.target.value)}
          className="w-full accent-tomato h-2" />
        <div className="flex justify-between text-xs text-ink/50 mt-1 font-semibold">
          <span>${BUDGET_MIN}</span><span>${BUDGET_MAX}</span>
        </div>
      </div>
    </div>
  );
}

function StepSkillTime({ prefs, update }: { prefs: Prefs; update: any }) {
  return (
    <div className="space-y-5">
      <div>
        <Label>Skill level</Label>
        <div className="grid grid-cols-2 gap-3 mt-3">
          {SKILL.map((s) => (
            <button key={s.key} onClick={() => update("skill", s.key)}
              className={`tile ${prefs.skill === s.key ? "active" : ""}`}>
              <span className="emoji">{s.emoji}</span>{s.label}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Label>Max time to cook</Label>
        <div className="grid grid-cols-2 gap-3 mt-3">
          {TIMES.map((t) => (
            <button key={t.key} onClick={() => update("time", t.key)}
              className={`tile ${prefs.time === t.key ? "active" : ""}`}>
              <span className="emoji">{t.emoji}</span>{t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StepTiles({ opts, selected, onToggle, caption, max }:
  { opts: { key: string; label: string; emoji: string }[]; selected: string[]; onToggle: (k: string) => void; caption: string; max?: number }) {
  return (
    <div>
      <p className="text-sm text-ink/60 mb-3 font-semibold">{caption}{max ? ` (max ${max})` : ""}</p>
      <div className="grid grid-cols-2 gap-3">
        {opts.map((o) => {
          const active = selected.includes(o.key);
          const disabled = !active && max != null && selected.length >= max;
          return (
            <button key={o.key} onClick={() => !disabled && onToggle(o.key)}
              disabled={disabled}
              className={`tile ${active ? "active" : ""} ${disabled ? "opacity-40" : ""}`}>
              <span className="emoji">{o.emoji}</span>{o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepDislikes({ prefs, update, toggle }: { prefs: Prefs; update: any; toggle: any }) {
  return (
    <div className="space-y-5">
      <p className="text-sm text-ink/60 font-semibold">Tap common dislikes, or add your own below.</p>
      <div className="grid grid-cols-2 gap-3">
        {COMMON_DISLIKES.map((o) => (
          <button key={o.key} onClick={() => toggle("dislikesTiles", o.key)}
            className={`tile ${prefs.dislikesTiles.includes(o.key) ? "active" : ""}`}>
            <span className="emoji">{o.emoji}</span>{o.label}
          </button>
        ))}
      </div>
      <div>
        <Label>Anything else to skip?</Label>
        <input value={prefs.dislikesCustom} onChange={(e) => update("dislikesCustom", e.target.value)}
          placeholder="pickles, raisins, broccoli"
          className="w-full mt-2 px-4 py-3 border-2 border-ink/15 rounded-xl text-base" />
      </div>
    </div>
  );
}

function StepKitchenStore({ prefs, update }: { prefs: Prefs; update: any }) {
  return (
    <div className="space-y-5">
      <div>
        <Label>What's already in your kitchen? (optional — we'll work it in)</Label>
        <textarea value={prefs.haveAtHome} onChange={(e) => update("haveAtHome", e.target.value)}
          placeholder="chicken, 2 eggs, half an onion, soy sauce, rice"
          className="w-full mt-2 px-4 py-3 border-2 border-ink/15 rounded-xl text-base min-h-[100px]" />
      </div>
      <div>
        <Label>Zip code (to find nearby stores)</Label>
        <input value={prefs.zip} onChange={(e) => update("zip", e.target.value)}
          placeholder="10013" inputMode="numeric" maxLength={10}
          className="w-full mt-2 px-4 py-3 border-2 border-ink/15 rounded-xl text-base" />
      </div>
      <label className="flex items-center gap-3 bg-butter/30 p-4 rounded-2xl cursor-pointer border-2 border-butter">
        <input type="checkbox" checked={prefs.weirdMode} onChange={(e) => update("weirdMode", e.target.checked)}
          className="w-6 h-6 accent-tomato" />
        <span><strong>Weirdbutgood mode 🦊</strong> — add a wildcard surprise recipe</span>
      </label>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="font-bold text-ink text-base mb-1">{children}</div>;
}

function ResultsTab({ recipes, stores, onCook, onBack }:
  { recipes: Recipe[]; stores: Store[]; onCook: (r: Recipe) => void; onBack: () => void }) {
  if (!recipes.length) {
    return (
      <main className="p-5 text-center">
        <p className="text-ink/60 mt-10">No recipes yet. Tap Plan Meals to start.</p>
      </main>
    );
  }
  return (
    <main className="p-5 space-y-5">
      <button onClick={onBack} className="text-ink/60 font-bold">← tweak choices</button>
      <h2 className="text-3xl font-bold">Your menu</h2>
      {stores.length > 0 && (
        <div className="bg-sky/20 border-2 border-sky rounded-2xl p-4">
          <div className="font-bold mb-2">📍 Closest stores</div>
          <ul className="text-sm space-y-1">
            {stores.slice(0, 5).map((s, i) => (
              <li key={i} className="flex justify-between">
                <span>{s.name} <span className="text-ink/60">— {s.type}</span></span>
                <span className="text-ink/60">{s.distance_km.toFixed(1)} km</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {recipes.map((r, i) => <RecipeCard key={i} r={r} onCook={() => onCook(r)} />)}
    </main>
  );
}

function RecipeCard({ r, onCook }: { r: Recipe; onCook: () => void }) {
  const [cooked, setCooked] = useState(false);
  const saved = Math.max(0, r.restaurant_cost_usd - r.est_cost_usd);
  const VIBE: Record<string, string> = {
    warm: "bg-[#FFE8D1] border-tomato",
    cool: "bg-[#E8F3DD] border-olive",
    spicy: "bg-[#FFD4CF] border-tomato",
    sweet: "bg-[#FFF0E8] border-butter",
  };
  const vibe = VIBE[r.vibe_color || "warm"];
  return (
    <article className={`rounded-3xl p-5 border-4 shadow-md ${vibe} relative`}>
      <div className="absolute -top-3 -right-3 bg-olive text-white text-sm font-bold px-3 py-1.5 rounded-full shadow">
        save ${saved.toFixed(2)}
      </div>
      <h3 className="text-2xl font-bold mb-1 pr-20">{r.title}</h3>
      <p className="text-ink/80 italic mb-3 text-sm">{r.blurb}</p>
      <div className="flex flex-wrap gap-2 mb-4 text-xs">
        <span className="bg-white/70 px-2.5 py-1 rounded-full font-bold">⏱ {r.time_min} min</span>
        <span className="bg-white/70 px-2.5 py-1 rounded-full font-bold">🍽 {r.servings}</span>
        <span className="bg-white/70 px-2.5 py-1 rounded-full font-bold">🏠 ${r.est_cost_usd.toFixed(2)}</span>
        <span className="bg-white/70 px-2.5 py-1 rounded-full font-bold line-through text-ink/50">
          takeout ${r.restaurant_cost_usd.toFixed(2)}
        </span>
      </div>
      <h4 className="font-bold text-sm uppercase mt-2 mb-1">Ingredients</h4>
      <ul className="list-disc pl-5 text-sm space-y-0.5">
        {r.ingredients.map((x, i) => <li key={i}>{x}</li>)}
      </ul>
      {r.needs_from_store.length > 0 && (
        <>
          <h4 className="font-bold text-sm uppercase mt-3 mb-1 text-olive">🛒 Shopping list</h4>
          <ul className="list-disc pl-5 text-sm space-y-0.5 text-olive font-semibold">
            {r.needs_from_store.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </>
      )}
      <h4 className="font-bold text-sm uppercase mt-3 mb-1">Steps</h4>
      <ol className="list-decimal pl-5 text-sm space-y-1">
        {r.steps.map((x, i) => <li key={i}>{x}</li>)}
      </ol>
      <button onClick={() => { if (!cooked) { onCook(); setCooked(true); } }}
        disabled={cooked}
        className={`mt-5 w-full font-bold py-3 rounded-xl ${
          cooked ? "bg-olive text-white" : "bg-ink text-white hover:bg-ink/90"
        }`}>
        {cooked ? `✓ Cooked — saved $${saved.toFixed(2)}` : `I cooked this → save $${saved.toFixed(2)}`}
      </button>
    </article>
  );
}

function ShopTab({ items, stores }: { items: string[]; stores: Store[] }) {
  if (!items.length) {
    return <main className="p-5 text-center text-ink/60 mt-10">No shopping list yet — plan some meals first.</main>;
  }
  return (
    <main className="p-5 space-y-5">
      <h2 className="text-3xl font-bold">Shopping list 🛒</h2>
      {stores[0] && (
        <div className="bg-olive/20 border-2 border-olive rounded-2xl p-4 text-sm">
          <div className="font-bold">Closest spot: {stores[0].name}</div>
          <div className="text-ink/60">{stores[0].type} · {stores[0].distance_km.toFixed(1)} km away</div>
        </div>
      )}
      <ul className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
        {items.map((x, i) => (
          <li key={i} className="flex items-center gap-3 border-b border-ink/5 pb-2 last:border-0">
            <input type="checkbox" className="w-5 h-5 accent-olive" />
            <span>{x}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}

function AboutTab() {
  return (
    <main className="p-5 space-y-4">
      <h2 className="text-3xl font-bold">About MealMate</h2>
      <p>
        MealMate helps families figure out dinner without the "I don't know, what do you want?" loop.
        You tell it your kitchen, it gives you real recipes, a shopping list, and the nearest stores.
      </p>
      <div className="bg-butter/30 border-2 border-butter rounded-2xl p-4">
        <div className="font-bold mb-1">🦊 Built by Brycen</div>
        <div className="text-sm">A WeirdbutGood joint. 11 years old, cooking since forever.</div>
      </div>
      <div>
        <h3 className="text-xl font-bold mt-4 mb-2">How to use it</h3>
        <ol className="list-decimal pl-5 space-y-1 text-sm">
          <li>Tap "Plan my meals" on the home tab</li>
          <li>Walk through the choices — household, budget, moods, allergens, etc</li>
          <li>Hit "Find me dinner"</li>
          <li>Get recipes with shopping lists + nearest stores</li>
          <li>Tap "I cooked this" after making it — watch your savings grow</li>
        </ol>
      </div>
    </main>
  );
}

function BottomNav({ tab, setTab }: { tab: string; setTab: (t: any) => void }) {
  const items = [
    { k: "plan", label: "Plan", emoji: "🏠" },
    { k: "choices", label: "Choices", emoji: "🎯" },
    { k: "results", label: "Menu", emoji: "🍽️" },
    { k: "shop", label: "Shop", emoji: "🛒" },
    { k: "about", label: "About", emoji: "🦊" },
  ];
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-ink/10 pb-safe">
      <div className="flex justify-around items-center py-2 max-w-xl mx-auto">
        {items.map((it) => (
          <button key={it.k} onClick={() => setTab(it.k)}
            className={`flex flex-col items-center justify-center py-1.5 px-2 min-w-[55px] rounded-xl ${
              tab === it.k ? "text-tomato" : "text-ink/50"
            }`}>
            <span className="text-xl">{it.emoji}</span>
            <span className={`text-[11px] font-bold mt-0.5 ${tab === it.k ? "text-tomato" : ""}`}>
              {it.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
