# MealMate 🍽️

Tell us your kitchen. We'll tell you dinner.

A family-friendly meal planner. Enter your zip, people count, budget, cuisine, allergies, equipment, and what's already in the fridge — MealMate suggests 3 real recipes with a shopping list and shows the closest stores.

Built by Brycen · a WeirdbutGood joint.

## Features

- Zip → nearby supermarkets/delis (OpenStreetMap, no API key)
- Family size, budget range, time, skill, cuisine
- Equipment picker (stove/oven/microwave/air fryer/grill/toaster)
- Allergies + dislikes (strict avoid)
- "What's already in my kitchen" → recipes work it in
- Shopping list per recipe
- Price estimate per recipe
- 🦊 **Weirdbutgood mode** — wildcard creative recipe

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Env vars (Vercel)

- `OPENAI_API_KEY` — OpenAI key for recipe generation. Without it, MealMate falls back to demo recipes (still works).

## Deploy

1. Push this folder to a GitHub repo
2. Import on vercel.com → add `OPENAI_API_KEY` in Project Settings → Environment Variables
3. Deploy

## Stack

- Next.js 14 (App Router, Edge runtime)
- Tailwind CSS
- OpenAI gpt-4o-mini for recipes (optional)
- OpenStreetMap Nominatim + Overpass for stores (free, no key)
