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
          { role: "system", content: "You are MealMate, a friendly family recipe helper. Output ONLY valid JSON matching the requested schema." },
          { role: "user", content: prompt },
        ],
        temperature: b.weirdMode ? 1.05 : 0.7,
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
  return `Give me 3 real, make-able recipes for a family.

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
- Weirdbutgood wildcard mode: ${b.weirdMode ? "YES — make the 3rd recipe creative/fun/weird-but-tasty" : "no"}

Return JSON with this exact shape:
{
  "recipes": [
    {
      "title": "string",
      "blurb": "one short sentence",
      "time_min": number,
      "servings": number,
      "est_cost_usd": number,
      "ingredients": ["string (with amount)"],
      "steps": ["string"],
      "needs_from_store": ["string — only items NOT already at home"]
    }
  ]
}

Scale ingredients to ${b.people} people. Respect the budget. Only use equipment listed. Never include any allergen.`;
}

function demoRecipes(b: Body) {
  return [
    {
      title: "One-Pan Garlic Butter Pasta",
      blurb: "Weeknight hero — one pan, 20 min, kids actually eat it.",
      time_min: 20, servings: b.people, est_cost_usd: 8.5,
      ingredients: [
        `${b.people * 2} oz pasta`, "3 cloves garlic", "3 tbsp butter",
        "parmesan to taste", "salt + pepper", "parsley (optional)",
      ],
      steps: [
        "Boil pasta until al dente, save 1 cup pasta water, drain.",
        "In same pan, melt butter, add minced garlic, cook 30 sec.",
        "Toss pasta back in with a splash of pasta water and parmesan.",
        "Top with parsley. Done.",
      ],
      needs_from_store: ["pasta", "parmesan", "garlic"],
    },
    {
      title: "Sheet Pan Chicken + Veggies",
      blurb: "Dump it all on one pan, oven does the rest.",
      time_min: 35, servings: b.people, est_cost_usd: 14.0,
      ingredients: [
        `${b.people} chicken thighs`, "1 head broccoli", "2 bell peppers",
        "olive oil", "garlic powder", "paprika", "salt + pepper",
      ],
      steps: [
        "Preheat oven to 425°F.",
        "Chop veggies, toss everything in oil + seasoning on sheet pan.",
        "Roast 25-30 min until chicken reads 165°F inside.",
        "Serve straight from the pan.",
      ],
      needs_from_store: ["chicken thighs", "broccoli", "bell peppers"],
    },
    ...(b.weirdMode ? [{
      title: "🦊 Peanut Butter Honey Grilled Cheese",
      blurb: "Weirdbutgood wildcard — sounds wrong, tastes unreal.",
      time_min: 10, servings: b.people, est_cost_usd: 4.0,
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
    }] : []),
  ];
}
