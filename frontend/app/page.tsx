"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import DashboardOverview from "../components/DashboardOverview";
import Navbar from "../components/Navbar";

const HeroSection = dynamic(() => import("../components/HeroSection"), { ssr: false });

export default function Home() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  if (!ready) {
    return (
      <main id="top" className="min-h-screen bg-gradient-to-b from-surface via-surface2 to-black">
        <div className="flex min-h-screen items-center justify-center text-white">Loading...</div>
      </main>
    );
  }

  return (
    <main id="top" className="min-h-screen bg-gradient-to-b from-surface via-surface2 to-black">
      <Navbar />
      <section className="px-6 py-8 lg:px-12">
        <HeroSection />
      </section>
      <section className="px-6 py-8 lg:px-12">
        <DashboardOverview />
      </section>
    </main>
  );
}
