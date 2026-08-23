export default function Navbar() {
  const links = [
    { label: "Product", href: "#top" },
    { label: "Features", href: "#features" },
    { label: "Fairness", href: "#fairness" },
    { label: "AI Screening", href: "#ai-screening" },
    { label: "Analytics", href: "#analytics" },
    { label: "Security", href: "#security" },
    { label: "Pricing", href: "#pricing" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-surface/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-accent2 text-white shadow-glow">
            AI
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">IntelliHire</p>
            <h1 className="text-xl font-semibold">Resume Intelligence</h1>
          </div>
        </div>
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a key={link.label} href={link.href} className="text-sm text-slate-300 transition hover:text-white">
              {link.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a href="/dashboard" className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white transition hover:bg-white/10">
            Dashboard
          </a>
          <a href="/login" className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-black transition hover:bg-violet-500">
            Get Started
          </a>
        </div>
      </div>
    </header>
  );
}
