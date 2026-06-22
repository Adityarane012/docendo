"use client";

import Link from "next/link";

export default function ResearchPage() {
  return (
    <div className="flex flex-col min-h-screen font-sans bg-background text-on-background selection:bg-primary-container selection:text-on-primary-container">
      {/* TopNavBar */}
      <nav className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl border-b border-outline-variant/10 shadow-sm transition-all duration-300">
        <div className="flex justify-between items-center px-margin-mobile md:px-margin-desktop py-md max-w-[1440px] mx-auto">
          <Link
            aria-label="Docendo Home"
            className="font-geist text-4xl tracking-tighter text-primary hover:opacity-80 transition-opacity font-bold"
            href="/"
          >
            Docendo
          </Link>
          <div className="hidden md:flex gap-md font-geist text-sm font-semibold">
            <Link
              aria-label="Dashboard"
              className="text-on-surface-variant hover:text-on-surface transition-colors hover:opacity-80"
              href="/dashboard"
            >
              Dashboard
            </Link>
            <Link
              aria-label="How It Works"
              className="text-on-surface-variant hover:text-on-surface transition-colors hover:opacity-80"
              href="/#pedagogy"
            >
              How It Works
            </Link>
          </div>
          <div className="flex items-center gap-sm">
            <Link
              aria-label="Sign In"
              className="hidden md:block px-md py-sm rounded-full font-geist text-sm font-semibold text-on-surface bg-surface-container-highest hover:bg-surface-variant transition-colors"
              href="/login"
            >
              Sign In
            </Link>
            <Link
              aria-label="Join Dialogue"
              className="px-md py-sm rounded-full font-geist text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              href="/classroom"
            >
              Join Dialogue
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Research Canvas */}
      <main className="flex-grow pt-[140px] pb-xl px-margin-mobile md:px-margin-desktop max-w-4xl mx-auto w-full relative">
        {/* Background Atmospheric Glow */}
        <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-secondary/5 rounded-full blur-[140px] pointer-events-none -z-10 mix-blend-screen"></div>

        {/* Back Button */}
        <div className="mb-md">
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-xs text-on-surface-variant hover:text-on-surface transition-colors text-sm font-semibold cursor-pointer group"
          >
            <svg
              className="w-4 h-4 group-hover:-translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Go Back
          </button>
        </div>

        <article className="space-y-xl">
          {/* Header */}
          <header className="space-y-md text-center">
            <h1 className="font-geist text-5xl md:text-7xl font-bold tracking-tighter text-shimmer leading-none">
              Cognitive Research
            </h1>
            <p className="font-sans text-xl text-secondary font-semibold tracking-wide uppercase">
              The Science of Active Socratic Mastery
            </p>
          </header>

          <hr className="border-outline-variant/30" />

          {/* Section 1: The Learning Pyramid */}
          <section className="space-y-md">
            <h2 className="font-geist text-3xl font-semibold text-on-surface">
              The Learning Pyramid
            </h2>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              Research consistently indicates that the way a student interacts with material determines their retention rate. 
              Passive forms of learning (such as lectures or basic reading) result in high cognitive decay, whereas active forms (such as teaching others or immediate practice) cement the concepts long-term.
            </p>
            
            {/* Pyramid Chart Visualization */}
            <div className="bg-surface-container/30 border border-outline-variant/20 rounded-2xl p-lg space-y-md">
              <span className="font-geist text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Average Retention Rates</span>
              <div className="space-y-sm">
                {[
                  { label: "Teaching Others (Docendo)", rate: 90, color: "bg-primary" },
                  { label: "Practice by Doing", rate: 75, color: "bg-secondary" },
                  { label: "Discussion Groups", rate: 50, color: "bg-tertiary" },
                  { label: "Reading", rate: 10, color: "bg-surface-container-highest" },
                  { label: "Lectures", rate: 5, color: "bg-surface-container-high" }
                ].map((item) => (
                  <div key={item.label} className="space-y-xs">
                    <div className="flex justify-between text-sm font-semibold">
                      <span className="text-on-surface">{item.label}</span>
                      <span className="text-secondary">{item.rate}%</span>
                    </div>
                    <div className="h-4 bg-surface-container-lowest rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${item.color} rounded-full`}
                        style={{ width: `${item.rate}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Section 2: Bloom's 2-Sigma */}
          <section className="space-y-md">
            <h2 className="font-geist text-3xl font-semibold text-on-surface">
              Bloom's 2-Sigma Problem
            </h2>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              In 1984, educational psychologist Benjamin Bloom found that students tutored one-on-one using mastery learning techniques performed **two standard deviations (2 sigma)** better than students taught in standard classrooms. 
              Until now, scaling one-on-one mastery tutoring was economically impossible.
            </p>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              Docendo resolves this by leveraging blazingly fast Llama-3 models to provide Socratic feedback loop automation. 
              By simulating classmates who struggle and require explanation, we replicate the mastery learning environment at a zero-cost scale.
            </p>
          </section>

          {/* Section 3: The Parametric Engine */}
          <section className="glass-panel rounded-2xl p-lg ambient-glow border border-outline-variant/20 space-y-md relative">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-secondary/50 to-transparent"></div>
            <h2 className="font-geist text-3xl font-semibold text-on-surface">
              The Parametric Emotion Engine
            </h2>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              To make the AI classmates feel alive, their cognitive and behavioral states are governed by a real-time mathematical router:
            </p>
            
            <div className="overflow-x-auto border border-outline-variant/10 rounded-xl">
              <table className="w-full text-left font-sans text-sm">
                <thead className="bg-surface-container-high text-on-surface uppercase text-xs tracking-wider">
                  <tr>
                    <th className="p-md">Parameter</th>
                    <th className="p-md">How it Updates</th>
                    <th className="p-md">Pedagogical Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/10">
                  <tr>
                    <td className="p-md font-semibold text-primary">Trust ($T_i$)</td>
                    <td className="p-md">Increases with logical accuracy; drops if you give contradictory statements.</td>
                    <td className="p-md">Determines Soren's willingness to accept your statements without challenging you.</td>
                  </tr>
                  <tr>
                    <td className="p-md font-semibold text-secondary">Comprehension ($C_i$)</td>
                    <td className="p-md">Increases when you provide clear analogies and concrete examples.</td>
                    <td className="p-md">Controls Maya's confusion states and prompts her to ask more advanced questions.</td>
                  </tr>
                  <tr>
                    <td className="p-md font-semibold text-tertiary">Patience</td>
                    <td className="p-md">Decays slowly over turn time; recovers on structured responses.</td>
                    <td className="p-md">Triggers Leo to interrupt or ask for real-world summaries if you ramble.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </article>
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-lowest w-full py-xl border-t border-surface-variant">
        <div className="flex flex-col md:flex-row justify-between items-center px-margin-desktop gap-md max-w-[1440px] mx-auto">
          <div className="font-geist text-3xl font-bold text-on-surface tracking-tighter">
            Docendo
          </div>
          <nav className="flex flex-wrap justify-center gap-md font-sans text-sm">
            <Link
              className="text-on-surface-variant hover:text-on-surface transition-colors"
              href="/the-vision"
            >
              The Vision
            </Link>
            <Link
              className="text-secondary font-semibold"
              href="/research"
            >
              Research
            </Link>
            <Link
              className="text-on-surface-variant hover:text-on-surface transition-colors"
              href="/"
            >
              Home
            </Link>
          </nav>
          <div className="font-sans text-sm text-on-surface-variant">
            © 2026 Docendo. The Living Classroom.
          </div>
        </div>
      </footer>
    </div>
  );
}
