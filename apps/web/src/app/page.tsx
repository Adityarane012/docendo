"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function LandingPage() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll(".fade-in-up").forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="antialiased selection:bg-primary-container selection:text-on-primary-container font-sans">
      {/* TopNavBar */}
      <nav
        aria-label="Main Navigation"
        className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl shadow-sm duration-300 ease-in-out"
      >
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
              aria-label="Classroom"
              className="text-on-surface-variant hover:text-on-surface transition-colors hover:opacity-80"
              href="/dashboard"
            >
              Classroom
            </Link>
            <Link
              aria-label="Dialogue"
              className="text-on-surface-variant hover:text-on-surface transition-colors hover:opacity-80"
              href="/classroom"
            >
              Dialogue
            </Link>
            <Link
              aria-label="AI Classmates"
              className="text-on-surface-variant hover:text-on-surface transition-colors hover:opacity-80"
              href="/classroom"
            >
              AI Classmates
            </Link>
            <Link
              aria-label="Evolving Space"
              className="text-on-surface-variant hover:text-on-surface transition-colors hover:opacity-80"
              href="#pedagogy"
            >
              Evolving Space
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
              className="px-md py-sm rounded-full font-geist text-sm font-semibold bg-gradient-to-r from-primary to-secondary text-surface-container-lowest hover:opacity-90 transition-opacity"
              href="/classroom"
            >
              Join Dialogue
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-[120px]">
        {/* Section 1: The Docendo Hero */}
        <section className="relative min-h-[921px] flex flex-col items-center justify-center px-margin-mobile md:px-margin-desktop text-center overflow-hidden mb-xl">
          {/* Background Atmospheric Glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/5 rounded-full blur-[120px] -z-10"></div>
          {/* Voice Orb Concept */}
          <div className="relative w-64 h-64 md:w-96 md:h-96 mb-xl animate-float">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-primary/20 to-tertiary/20 blur-xl animate-voice-pulse"></div>
            <div className="absolute inset-4 rounded-full bg-surface-container/50 backdrop-blur-3xl flex items-center justify-center ambient-glow">
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary to-secondary opacity-20 blur-md"></div>
              <svg
                aria-hidden="true"
                className="absolute w-16 h-16 text-primary drop-shadow-[0_0_15px_rgba(192,193,255,0.5)]"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 14.2 14.47 16 12 16s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V20c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z" />
              </svg>
            </div>
          </div>

          <div className="max-w-4xl mx-auto z-10 fade-in-up flex flex-col items-center">
            <h1 className="font-geist text-5xl md:text-[88px] font-bold tracking-tighter mb-md text-shimmer leading-[1.1]">
              The classroom is a <br />
              <span className="text-gradient">conversation.</span>
            </h1>
            <p className="font-sans text-lg text-on-surface-variant max-w-2xl mx-auto leading-relaxed mb-lg">
              A fundamentally new way to learn where you don't just consume
              knowledge—you shape it through dialogue. Step into an environment
              that listens, responds, and evolves with your understanding.
            </p>
            <Link
              aria-label="Join Docendo"
              className="px-md py-sm rounded-full font-geist text-sm font-semibold bg-gradient-to-r from-primary to-secondary text-surface-container-lowest hover:opacity-90 transition-opacity inline-flex items-center gap-sm"
              href="/dashboard"
            >
              Join Docendo
              <svg
                aria-hidden="true"
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </Link>
          </div>
        </section>

        {/* Section 2: Learning by Teaching */}
        <section
          className="py-xl px-margin-mobile md:px-margin-desktop relative"
          id="pedagogy"
        >
          <div className="max-w-[1440px] mx-auto grid md:grid-cols-2 gap-xl items-center">
            <div className="order-2 md:order-1 fade-in-up">
              <h2 className="font-geist text-4xl font-semibold text-on-surface mb-md">
                Mastery through Explanation.
              </h2>
              <p className="font-sans text-lg text-on-surface-variant mb-lg">
                The true test of understanding is teaching. Explain concepts to
                an AI that plays the role of a curious student. It asks probing
                questions, identifies logical gaps, and guides you toward
                deeper clarity.
              </p>
              <Link
                aria-label="Explore the pedagogy"
                className="inline-flex items-center gap-sm text-primary font-geist text-sm font-semibold hover:opacity-80 transition-opacity"
                href="#pedagogy"
              >
                <svg
                  aria-hidden="true"
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                  />
                </svg>
                <span>Explore the pedagogy</span>
              </Link>
            </div>

            <div className="order-1 md:order-2 relative fade-in-up">
              <div className="absolute -inset-10 bg-secondary/10 blur-[80px] rounded-full -z-10"></div>
              <div className="glass-panel rounded-2xl p-lg ambient-glow relative overflow-hidden">
                {/* Top Highlight line */}
                <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-secondary/50 to-transparent"></div>
                <div className="flex items-center justify-between mb-lg pb-sm">
                  <div className="flex items-center gap-sm">
                    <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center">
                      <svg
                        aria-hidden="true"
                        className="w-5 h-5 text-secondary"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z" />
                        <path d="M12 6c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm0 10c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" />
                      </svg>
                    </div>
                    <span className="font-geist text-sm font-semibold text-on-surface">
                      Cognitive Sync
                    </span>
                  </div>
                  <span className="font-geist text-xs font-semibold px-sm py-xs bg-surface-container-highest rounded-full text-on-surface-variant">
                    Live Session
                  </span>
                </div>

                {/* Trust Meter Visual */}
                <div className="mb-lg bg-surface-container/50 p-sm rounded-xl">
                  <div className="flex justify-between font-geist text-xs font-semibold text-on-surface-variant mb-xs">
                    <span>Concept Clarity</span>
                    <span className="text-secondary">84%</span>
                  </div>
                  <div className="h-2 bg-surface-container-highest rounded-full overflow-hidden">
                    <div
                      aria-label="Clarity meter at 84%"
                      className="h-full w-[84%] bg-gradient-to-r from-primary to-secondary rounded-full relative"
                      role="progressbar"
                    >
                      <div className="absolute top-0 right-0 w-4 h-full bg-white/50 blur-[2px]"></div>
                    </div>
                  </div>
                </div>

                {/* Dialogue Snippet */}
                <div className="space-y-md">
                  <div className="flex gap-sm">
                    <div className="w-8 h-8 rounded-full bg-primary/20 flex-shrink-0 flex items-center justify-center mt-1">
                      <svg
                        className="w-4 h-4 text-primary"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                      </svg>
                    </div>
                    <div className="bg-surface-container-highest rounded-xl rounded-tl-none p-md font-sans text-sm text-on-surface">
                      "So, entropy isn't just disorder. It's more about the
                      number of possible microstates a system can have."
                    </div>
                  </div>
                  <div className="flex gap-sm flex-row-reverse">
                    <div className="w-8 h-8 rounded-full bg-tertiary/20 flex-shrink-0 flex items-center justify-center mt-1">
                      <svg
                        className="w-4 h-4 text-tertiary"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M21 9h-2V7c0-1.1-.9-2-2-2h-3V3h-2v2h-2V3H8v2H5c-1.1 0-2 .9-2 2v2H1v2h2v4H1v2h2v2c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-2h2v-2h-2v-4h2V9zm-4 10H7V7h10v12z" />
                        <circle cx="9" cy="11.5" r="1.5" />
                        <circle cx="15" cy="11.5" r="1.5" />
                        <path d="M8 15h8v2H8z" />
                      </svg>
                    </div>
                    <div className="bg-surface-container rounded-xl rounded-tr-none p-md font-sans text-sm text-on-surface-variant">
                      "That makes sense. But if it's about microstates, how does
                      that relate to heat transfer in a closed system?"
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        aria-label="Site Footer"
        className="bg-surface-container-lowest w-full py-xl mt-xl border-t border-surface-variant"
      >
        <div className="flex flex-col md:flex-row justify-between items-center px-margin-desktop gap-md max-w-[1440px] mx-auto">
          <div className="font-geist text-3xl font-bold text-on-surface tracking-tighter">
            Docendo
          </div>
          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap justify-center gap-md font-sans text-sm"
          >
            <Link
              aria-label="The Vision"
              className="text-on-surface-variant hover:text-on-surface transition-colors duration-200"
              href="#"
            >
              The Vision
            </Link>
            <Link
              aria-label="Research"
              className="text-on-surface-variant hover:text-on-surface transition-colors duration-200"
              href="#"
            >
              Research
            </Link>
            <Link
              aria-label="Privacy"
              className="text-on-surface-variant hover:text-on-surface transition-colors duration-200"
              href="#"
            >
              Privacy
            </Link>
            <Link
              aria-label="Community Guidelines"
              className="text-on-surface-variant hover:text-on-surface transition-colors duration-200"
              href="#"
            >
              Community Guidelines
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
