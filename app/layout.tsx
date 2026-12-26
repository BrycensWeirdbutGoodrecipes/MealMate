import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MealMate — what should we eat tonight?",
  description:
    "Plug in your zip, budget, people, and what's in the kitchen. MealMate finds real recipes, a shopping list, and the closest stores.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
