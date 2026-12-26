import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

type Prefs = {
  zip: string; people: number; cookingDays: boolean[]; budget: number;
  moods: string[]; cuisines: string[]; skill: string; time: string;
  allergens: string[]; dislikesTiles: string[]; dislikesCustom: string;
  likes: string[]; appliances: string[]; haveAtHome: string; weirdMode: boolean;
};

export async function POST(req: NextRequest) {
  const p = (await req.json()) as Prefs;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ recipes: demoRecipes(p) });

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are MealMate, a creative family recipe helper. Recipes are CREATIVE and interesting — never boring. Weirdbutgood mode means go even bolder. Output ONLY valid JSON." },
          { role: "user", content: buildPrompt(p) },
        ],
        temperature: p.weirdMode ? 1.1 : 0.9,
      }),
    });
    if (!res.ok) throw new Error();
    const data = await res.json();
    const parsed = JSON.parse(data.choices?.[0]?.message?.content || "{}");
    return NextResponse.json({ recipes: parsed.recipes || [] });
  } catch {
    return NextResponse.json({ recipes: demoRecipes(p) });
  }
}

function buildPrompt(p: Prefs): string {
  const days = p.cookingDays.filter(Boolean).length || 1;
  const perMeal = Math.floor(p.budget / days);
  return `Give me 3 CREATIVE recipes for a family. Not boring staples — clever twists, interesting flavors.

Family:
- People: ${p.people}
- Cooking days this week: ${days} → budget per meal ≈ $${perMeal}
- Total weekly budget: $${p.budget}
- Meal moods wanted: ${p.moods.join(", ") || "any"}
- Cuisines: ${p.cuisines.join(", ") || "any"}
- Skill: ${p.skill}
- Max time: ${p.time === "any" ? "no limit" : p.time + " min"}
- Equipment: ${p.appliances.join(", ") || "basic"}
- Allergens AVOID: ${p.allergens.filter(a => a !== "none").join(", ") || "none"}
- Dislikes: ${[...p.dislikesTiles, p.dislikesCustom].filter(Boolean).join(", ") || "none"}
- Leans toward: ${p.likes.join(", ") || "any"}
- Already at home: ${p.haveAtHome || "nothing specific"}
- Weirdbutgood wildcard: ${p.weirdMode ? "YES — 3rd recipe should be wildly creative" : "no"}

Return JSON:
{"recipes":[{"title":"","blurb":"one sentence","time_min":0,"servings":0,"est_cost_usd":0,"restaurant_cost_usd":0,"ingredients":["x"],"steps":["y"],"needs_from_store":["z"],"vibe_color":"warm"}]}

restaurant_cost_usd = realistic takeout/delivery price for ${p.people} people. Scale ingredients to ${p.people}. Never include allergens.`;
}

function demoRecipes(p: Prefs) {
  const rc = p.people * 14;
  return [
    {
      title: "Crispy Honey-Soy Chicken Bowls",
      blurb: "Sticky sweet-savory glaze over rice — takeout vibes, half the cost.",
      time_min: 25, servings: p.people, est_cost_usd: 11.0, restaurant_cost_usd: rc,
      ingredients: [
        `${p.people} chicken thighs, cubed`, "1/4 cup soy sauce", "2 tbsp honey",
        "2 cloves garlic, minced", "1 tsp sesame oil", `${p.people} cups cooked rice`,
        "2 green onions, sliced", "sesame seeds",
      ],
      steps: [
        "Cook rice.",
        "Sear chicken in hot oiled pan, 4 min per side until crisp.",
        "Whisk soy, honey, garlic, sesame oil — pour over, toss 1 min to glaze.",
        "Spoon over rice, top with green onion + sesame.",
      ],
      needs_from_store: ["chicken thighs", "soy sauce", "honey", "green onions"],
      vibe_color: "warm",
    },
    {
      title: "Smoky Black Bean Quesadillas",
      blurb: "Crispy-cheesy with lime crema — 20 minutes flat.",
      time_min: 20, servings: p.people, est_cost_usd: 9.0, restaurant_cost_usd: p.people * 11,
      ingredients: [
        `${p.people * 2} large tortillas`, "1 can black beans", "1 tsp smoked paprika",
        "1 tsp cumin", `${p.people} cups shredded cheese`, "1/2 cup sour cream",
        "1 lime", "salt",
      ],
      steps: [
        "Mash beans with paprika, cumin, salt.",
        "Spread beans + cheese on half each tortilla, fold.",
        "Toast in dry pan 2-3 min per side.",
        "Stir lime zest+juice into sour cream. Dip.",
      ],
      needs_from_store: ["tortillas", "black beans", "shredded cheese", "sour cream", "lime"],
      vibe_color: "spicy",
    },
    ...(p.weirdMode ? [{
      title: "🦊 Peanut Butter Honey Grilled Cheese",
      blurb: "Weirdbutgood wildcard — sounds wrong, tastes unreal.",
      time_min: 10, servings: p.people, est_cost_usd: 4.0, restaurant_cost_usd: p.people * 9,
      ingredients: [`${p.people * 2} slices bread`, "peanut butter", "honey", "sharp cheddar", "butter"],
      steps: [
        "Butter outside of bread.",
        "Inside: PB on one slice, honey drizzle, cheddar, top.",
        "Grill medium 3 min each side until gold + melty.",
        "Trust the process.",
      ],
      needs_from_store: ["bread", "peanut butter", "honey", "sharp cheddar"],
      vibe_color: "sweet",
    }] : [{
      title: "Browned Butter Mushroom Pasta",
      blurb: "Nutty butter + crispy mushrooms — restaurant-level, 6 ingredients.",
      time_min: 25, servings: p.people, est_cost_usd: 10.0, restaurant_cost_usd: p.people * 16,
      ingredients: [
        `${p.people * 3} oz pasta`, "8 oz mushrooms, sliced", "4 tbsp butter",
        "3 cloves garlic", "parmesan + salt + pepper", "parsley",
      ],
      steps: [
        "Boil pasta, save 1 cup water, drain.",
        "Melt butter on med-high until foamy and nutty-smelling, 3 min.",
        "Add mushrooms, cook undisturbed 4 min, toss. Garlic last 30 sec.",
        "Toss pasta in with pasta water + parmesan. Parsley on top.",
      ],
      needs_from_store: ["pasta", "mushrooms", "parmesan"],
      vibe_color: "cool",
    }]),
  ];
}
