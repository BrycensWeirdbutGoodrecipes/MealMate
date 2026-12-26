import { NextRequest, NextResponse } from "next/server";

export const runtime = "edge";

export async function GET(req: NextRequest) {
  const zip = req.nextUrl.searchParams.get("zip");
  if (!zip) return NextResponse.json({ stores: [] });

  try {
    const geoRes = await fetch(
      `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(zip)}&country=us&format=json&limit=1`,
      { headers: { "User-Agent": "MealMate/0.1" } },
    );
    const geo = await geoRes.json();
    if (!geo?.length) return NextResponse.json({ stores: [] });
    const { lat, lon } = geo[0];

    const query = `
[out:json][timeout:15];
(
  node["shop"~"supermarket|convenience|greengrocer|deli|butcher|bakery"](around:3000,${lat},${lon});
);
out body 25;`;

    const osmRes = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      body: query,
    });
    const osm = await osmRes.json();
    const stores = (osm.elements || [])
      .filter((el: any) => el.tags?.name)
      .map((el: any) => ({
        name: el.tags.name,
        type: el.tags.shop || "store",
        distance_km: haversine(+lat, +lon, el.lat, el.lon),
        lat: el.lat, lon: el.lon,
      }))
      .sort((a: any, b: any) => a.distance_km - b.distance_km)
      .slice(0, 10);

    return NextResponse.json({ stores });
  } catch {
    return NextResponse.json({ stores: [] });
  }
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371, toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
