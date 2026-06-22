"use client";

import Link from "next/link";

export default function TheVisionPage() {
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

      {/* Main Vision Canvas */}
      <main className="flex-grow pt-[140px] pb-xl px-margin-mobile md:px-margin-desktop max-w-4xl mx-auto w-full relative">
        {/* Background Atmospheric Glow */}
        <div className="fixed top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[140px] pointer-events-none -z-10 mix-blend-screen"></div>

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
              The Vision of Docendo
            </h1>
            <p className="font-sans text-xl text-primary font-semibold tracking-wide uppercase">
              Flipping the Classroom. Ending Passive Learning.
            </p>
          </header>

          <hr className="border-outline-variant/30" />

          {/* Section 1: The Crisis */}
          <section className="space-y-md">
            <h2 className="font-geist text-3xl font-semibold text-on-surface">
              The Crisis of Passivity
            </h2>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              With the rise of generative AI, the traditional ways we evaluate learning are collapsing. 
              Students can easily generate essays, answer sheets, and pass exams without a single moment of active cognitive effort. 
              In response, institutions have built high-surveillance proctoring suites—creating an arms race of AI detectors and bypass software.
            </p>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              At Docendo, we believe the solution isn't more surveillance. The solution is <strong>changing the relationship</strong>. 
              Passive consumption of facts must give way to verifiable, active explanation.
            </p>
          </section>

          {/* Section 2: Socratic Peer Dynamics */}
          <section className="glass-panel rounded-2xl p-lg ambient-glow space-y-md border border-outline-variant/20 relative">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
            <h2 className="font-geist text-3xl font-semibold text-on-surface">
              The Socratic Peer Dynamic
            </h2>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              Instead of placing an all-knowing "AI Teacher" in front of a student, Docendo flips the script. 
              You are the teacher. Your classmates are AI agents with distinct personalities, mastery levels, and emotional dynamics:
            </p>
            <div className="grid md:grid-cols-3 gap-md pt-sm">
              <div className="bg-surface-container/50 p-md rounded-xl space-y-xs">
                <span className="text-primary font-bold">Soren the Skeptic</span>
                <p className="text-sm text-on-surface-variant">
                  Demands logical clarity, questions assumptions, and flags contradictions in your explanations.
                </p>
              </div>
              <div className="bg-surface-container/50 p-md rounded-xl space-y-xs">
                <span className="text-secondary font-bold">Maya the Curiosa</span>
                <p className="text-sm text-on-surface-variant">
                  Eager to learn, easily confused, and relies on you to break down complex formulas into simple analogies.
                </p>
              </div>
              <div className="bg-surface-container/50 p-md rounded-xl space-y-xs">
                <span className="text-tertiary font-bold">Leo the Pragmatist</span>
                <p className="text-sm text-on-surface-variant">
                  Always looking for the real-world applications and asks "Why does this matter?"
                </p>
              </div>
            </div>
          </section>

          {/* Section 3: Feynman Method */}
          <section className="space-y-md">
            <h2 className="font-geist text-3xl font-semibold text-on-surface">
              The Feynman Technique at Scale
            </h2>
            <p className="font-sans text-lg text-on-surface-variant leading-relaxed">
              Richard Feynman famously stated that to truly master a concept, you must explain it to a child. 
              By explaining your knowledge to AI classmates who dynamically push back, you expose gaps in your own understanding. 
              The AI classmates learn from your explanations, and their comprehension meters ($C_i$) rise in response to your clarity.
            </p>
          </section>

          {/* CTA Footer Section */}
          <section className="text-center py-lg bg-surface-container/30 rounded-2xl border border-outline-variant/10 space-y-md">
            <h3 className="font-geist text-2xl font-bold text-on-surface">
              Step into the Living Classroom
            </h3>
            <p className="text-sm text-on-surface-variant max-w-md mx-auto">
              Test your mastery against Soren. Explain, defend, and solidify your knowledge.
            </p>
            <Link
              aria-label="Start Learning"
              className="px-lg py-sm rounded-full font-geist text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity inline-flex items-center gap-xs"
              href="/classroom"
            >
              Start Learning
            </Link>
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
              className="text-primary font-semibold"
              href="/the-vision"
            >
              The Vision
            </Link>
            <Link
              className="text-on-surface-variant hover:text-on-surface transition-colors"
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
