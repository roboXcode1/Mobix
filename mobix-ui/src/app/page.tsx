import type { Metadata } from "next";
import { HomeView } from "./homeView";

export const metadata: Metadata = {
  title: { absolute: "Mobix | Electronics for every part of your day" },
  description: "Shop phones, laptops, watches, audio and accessories at Mobix. Order online or find a branch near you.",
};

export default function HomePage() {
  return <HomeView />;
}
