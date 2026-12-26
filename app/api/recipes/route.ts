import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

type Body = {
  people: number; budget: string; cuisine: string; skill: string; time: string;
  equipment: string[]; allergies: string; dislikes: string; haveAtHome: string; weirdMode: boolean;
};

export async function POST(req: NextRequest) {
  const b = (await req.json()) as Body;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ recipes: demoRecipes(b) });

  const prompt = buildPrompt(b);

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "You are MealMate, a creative family recipe helper. Default recipes should be CREATIVE and interesting — never boring/common like 'spaghetti and meatballs' or 'basic grilled chicken.' Think clever twists, fun flavor combos, surprising-but-approachable. Weirdbutgood mode means go even bigger. Output ONLY valid JSON matching the requested schema." },
          { role: "user", content: prompt },
        ],
        temperature: b.weirdMode ? 1.1 : 0.9,
      }),
    });
    if (!res.ok) throw new Error("OpenAI failed");
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content);
    return NextResponse.json({ recipes: parsed.recipes || [] });
  } catch {
    return NextResponse.json({ recipes: demoRecipes(b) });
  }
}

function buildPrompt(b: Body): string {
  return `Give me 3 CREATIVE, make-able recipes for a family. Not boring staples — clever twists, interesting flavors, fun combos. Approachable but NOT common/plain.

Family details:
- People: ${b.people}
- Budget per meal: ${b.budget}
- Cuisine preference: ${b.cuisine}
- Skill level: ${b.skill}
- Max time: ${b.time}
- Available equipment: ${b.equipment.join(", ") || "basic kitchen"}
- Allergies (AVOID COMPLETELY): ${b.allergies || "none"}
- Dislikes (avoid if possible): ${b.dislikes || "none"}
- Already in kitchen: ${b.haveAtHome || "nothing specific"}
- Weirdbutgood wildcard mode: ${b.weirdMode ? "YES — make the 3rd recipe wildly creative/weird-but-tasty" : "no — still creative, just more grounded"}

Return JSON with this exact shape:
{
  "recipes": [
    {
      "title": "string — fun descriptive name",
      "blurb": "one short sentence selling the dish",
      "time_min": number,
      "servings": number,
      "est_cost_usd": number,
      "restaurant_cost_usd": number,
      "ingredients": ["string (with amount)"],
      "steps": ["string — clear action"],
      "needs_from_store": ["string — only items NOT already at home"],
      "vibe_color": "warm" | "cool" | "spicy" | "sweet"
    }
  ]
}

For restaurant_cost_usd: estimate what this dish would cost ordering out or buying pre-made for ${b.people} people at a normal restaurant/delivery. Be realistic — a pasta dish for 4 is ~$50-70 delivered, a sandwich meal for 4 is ~$40-60, etc.

Scale ingredients to ${b.people} people. Respect budget. Only use listed equipment. Never include any allergen. Prefer dishes that actually use what's already in the kitchen.`;
}

function demoRecipes(b: Body) {
  const restaurantMultiplier = 14;
  return [
    {
      title: "Crispy Honey-Soy Chicken Bowls",
      blurb: "Sticky sweet-savory glaze over rice — takeout vibes, half the cost.",
      time_min: 25, servings: b.people, est_cost_usd: 11.0,
      restaurant_cost_usd: b.people * restaurantMultiplier,
      ingredients: [
        `${b.people} chicken thighs, cubed`, "1/4 cup soy sauce", "2 tbsp honey",
        "2 cloves garlic, minced", "1 tsp sesame oil", `${b.people} cups cooked rice`,
        "2 green onions, sliced", "sesame seeds (optional)",
      ],
      steps: [
        "Cook rice according to package.",
        "Sear chicken in hot oiled pan, 4 min per side until crisp.",
        "Whisk soy, honey, garlic, sesame oil — pour over chicken, toss 1 min until glazed.",
        "Spoon over rice, top with green onion + sesame seeds.",
      ],
      needs_from_store: ["chicken thighs", "soy sauce", "honey", "green onions"],
      vibe_color: "warm",
    },
    {
      title: "Smoky Black Bean Quesadillas with Lime Crema",
      blurb: "Crispy-cheesy with a tangy lime kick — 20 minutes flat.",
      time_min: 20, servings: b.people, est_cost_usd: 9.0,
      restaurant_cost_usd: b.people * 11,
      ingredients: [
        `${b.people * 2} large tortillas`, "1 can black beans, drained", "1 tsp smoked paprika",
        "1 tsp cumin", `${b.people} cups shredded cheese`, "1/2 cup sour cream",
        "1 lime, zested + juiced", "pinch salt",
      ],
      steps: [
        "Mash black beans with paprika, cumin, salt in a bowl.",
        "Spread beans + cheese on half each tortilla, fold over.",
        "Toast quesadillas in dry pan 2-3 min per side until crispy + cheese melted.",
        "Stir lime juice + zest into sour cream. Serve on the side for dipping.",
      ],
      needs_from_store: ["tortillas", "black beans", "shredded cheese", "sour cream", "lime"],
      vibe_color: "spicy",
    },
    ...(b.weirdMode ? [{
      title: "🦊 Peanut Butter Honey Grilled Cheese",
      blurb: "Weirdbutgood wildcard — sounds wrong, tastes unreal.",
      time_min: 10, servings: b.people, est_cost_usd: 4.0,
      restaurant_cost_usd: b.people * 9,
      ingredients: [
        `${b.people * 2} slices bread`, "peanut butter", "honey",
        "sharp cheddar", "butter for pan",
      ],
      steps: [
        "Butter outside of bread.",
        "Inside: PB on one slice, honey drizzle, cheddar slice, top.",
        "Grill in pan on medium 3 min each side until gold + melty.",
        "Trust the process.",
      ],
      needs_from_store: ["bread", "peanut butter", "honey", "sharp cheddar"],
      vibe_color: "sweet",
    }] : [{
      title: "Browned Butter Garlic Mushroom Pasta",
      blurb: "Nutty butter + crispy mushrooms — restaurant-level with 6 ingredients.",
      time_min: 25, servings: b.people, est_cost_usd: 10.0,
      restaurant_cost_usd: b.people * 16,
      ingredients: [
        `${b.people * 3} oz pasta`, "8 oz mushrooms, sliced", "4 tbsp butter",
        "3 cloves garlic, minced", "parmesan + salt + pepper", "parsley",
      ],
      steps: [
        "Boil pasta, save 1 cup water, drain.",
        "Melt butter in pan on medium-high until foamy and smelling nutty, 3 min.",
        "Add mushrooms, cook undisturbed 4 min, then toss. Add garlic last 30 sec.",
        "Toss pasta in with a splash of pasta water + parmesan. Top with parsley.",
      ],
      needs_from_store: ["pasta", "mushrooms", "parmesan"],
      vibe_color: "cool",
    }]),
  ];
}
