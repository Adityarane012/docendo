import Link from "next/link";

export default function DashboardPage() {
  return (
    <div className="flex flex-col min-h-screen font-sans">
      {/* TopNavBar */}
      <header className="bg-surface/60 backdrop-blur-xl font-geist text-sm font-semibold fixed top-0 w-full border-b border-outline-variant/20 shadow-sm z-50 transition-all duration-300 ease-in-out">
        <div className="flex justify-between items-center px-margin-desktop py-md max-w-[1440px] mx-auto">
          <Link href="/" className="font-geist text-3xl font-bold tracking-tighter text-primary">
            Docendo
          </Link>
          <nav className="hidden md:flex gap-lg items-center">
            <Link className="text-primary border-b-2 border-primary pb-1 duration-300 ease-in-out" href="/dashboard">
              Classroom
            </Link>
            <Link className="text-on-surface-variant hover:text-primary transition-colors duration-300 ease-in-out" href="/classroom">
              Dialogue
            </Link>
            <Link className="text-on-surface-variant hover:text-primary transition-colors duration-300 ease-in-out" href="#">
              AI Classmates
            </Link>
            <Link className="text-on-surface-variant hover:text-primary transition-colors duration-300 ease-in-out" href="#">
              Evolving Space
            </Link>
          </nav>
          <div className="flex items-center gap-md">
            <Link
              href="/classroom"
              className="bg-primary text-on-primary px-lg py-sm rounded-full font-geist text-sm hover:opacity-80 transition-opacity shadow-[0_0_15px_rgba(192,193,255,0.3)] flex items-center justify-center"
            >
              Join Dialogue
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-grow pt-[120px] pb-xl px-margin-mobile md:px-margin-desktop max-w-[1440px] mx-auto w-full relative">
        {/* Subtle Voice Orb Background Element */}
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[120px] pointer-events-none -z-10 mix-blend-screen"></div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter">
          {/* Welcome & Create Action (Left Column) */}
          <div className="col-span-1 md:col-span-8 flex flex-col gap-xl">
            <section>
              <h1 className="font-geist text-5xl font-bold text-on-surface mb-sm">Welcome back.</h1>
              <p className="font-sans text-lg text-on-surface-variant max-w-2xl">
                The living classroom is ready. Continue exploring complex systems or begin a new inquiry.
              </p>
            </section>

            {/* Create Classroom Action */}
            <section>
              <Link
                href="/classroom"
                className="glass-card ambient-glow-hover w-full rounded-xl p-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-md group transition-all duration-300 cursor-pointer text-left border hover:border-primary/40"
              >
                <div className="flex items-center gap-md">
                  <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-300 shadow-[0_0_20px_rgba(192,193,255,0.1)]">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="font-geist text-2xl md:text-3xl font-semibold text-on-surface group-hover:text-primary transition-colors">
                      Create Classroom
                    </h2>
                    <p className="font-sans text-base text-on-surface-variant mt-xs">
                      Start a new focused dialogue session.
                    </p>
                  </div>
                </div>
                <svg className="w-8 h-8 text-primary opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all duration-300" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </section>

            {/* Continue Learning */}
            <section>
              <h3 className="font-geist text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-md">
                Continue Learning
              </h3>
              <div className="glass-card rounded-xl p-0 overflow-hidden group hover:border-outline-variant transition-colors duration-300 relative">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none"></div>
                <div className="flex flex-col sm:flex-row h-full">
                  <div className="sm:w-1/3 h-48 sm:h-auto relative bg-surface-container-high">
                    {/* Placeholder image */}
                    <div className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest/80 to-transparent"></div>
                  </div>
                  <div className="sm:w-2/3 p-lg flex flex-col justify-center relative z-10">
                    <span className="font-geist text-xs font-semibold text-secondary mb-base">Active Concept</span>
                    <h4 className="font-geist text-2xl md:text-3xl font-semibold text-on-surface mb-sm leading-tight">
                      Quantum Entanglement & Information Theory
                    </h4>
                    <p className="font-sans text-base text-on-surface-variant mb-md line-clamp-2">
                      Exploring the paradoxes of non-locality and how quantum states transfer information across vast distances instantly.
                    </p>
                    <div className="flex items-center justify-between mt-auto">
                      <div className="flex items-center gap-sm">
                        <div className="w-8 h-1 bg-surface-container-high rounded-full overflow-hidden">
                          <div className="w-[75%] h-full bg-primary rounded-full"></div>
                        </div>
                        <span className="font-geist text-xs font-semibold text-on-surface-variant">75% Mastery</span>
                      </div>
                      <Link
                        href="/classroom"
                        className="text-primary hover:text-primary-fixed transition-colors flex items-center gap-xs font-geist text-sm font-semibold"
                      >
                        Resume
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column (Recent & Progress) */}
          <div className="col-span-1 md:col-span-4 flex flex-col gap-xl mt-xl md:mt-0">
            {/* Progress Analytics */}
            <section>
              <h3 className="font-geist text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-md">
                Cognitive Progress
              </h3>
              <div className="glass-card rounded-xl p-lg ambient-glow flex flex-col items-center justify-center min-h-[240px]">
                <div className="relative w-32 h-32 flex items-center justify-center">
                  <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" fill="none" r="45" stroke="rgba(42, 42, 44, 0.5)" strokeWidth="2"></circle>
                    <circle
                      className="transition-all duration-1000 ease-out"
                      cx="50"
                      cy="50"
                      fill="none"
                      r="45"
                      stroke="#c0c1ff"
                      strokeDasharray="283"
                      strokeDashoffset="85"
                      strokeLinecap="round"
                      strokeWidth="2"
                    ></circle>
                  </svg>
                  <div className="text-center">
                    <div className="font-geist text-3xl font-bold text-on-surface gradient-text">70%</div>
                    <div className="font-geist text-xs font-semibold text-on-surface-variant">Retention</div>
                  </div>
                </div>
                <p className="font-sans text-base text-center text-on-surface-variant mt-md">
                  Your conceptual grasp is solidifying. Ready for synthesis.
                </p>
              </div>
            </section>

            {/* Recent Dialogues */}
            <section>
              <h3 className="font-geist text-xs font-semibold text-on-surface-variant uppercase tracking-wider mb-md">
                Recent Dialogues
              </h3>
              <div className="flex flex-col gap-sm">
                {[1, 2, 3].map((item) => (
                  <Link
                    key={item}
                    href="/classroom"
                    className="glass-card rounded-lg p-md hover:bg-surface-container-low transition-colors cursor-pointer group flex items-center justify-between"
                  >
                    <div>
                      <h4 className="font-geist text-sm font-semibold text-on-surface mb-xs group-hover:text-primary transition-colors">
                        Ethics in AGI Systems
                      </h4>
                      <div className="font-geist text-xs font-semibold text-on-surface-variant flex items-center gap-xs">
                        Oct 24
                      </div>
                    </div>
                    <svg className="w-5 h-5 text-outline-variant group-hover:text-primary transition-colors" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-lowest font-sans text-base w-full py-xl mt-auto">
        <div className="flex flex-col md:flex-row justify-between items-center px-margin-desktop gap-md max-w-[1440px] mx-auto">
          <div className="font-geist text-2xl font-bold text-on-surface">Docendo</div>
          <div className="text-on-surface-variant text-sm">© 2026 Docendo. The Living Classroom.</div>
          <nav className="flex gap-md">
            <Link className="text-on-surface-variant hover:text-tertiary transition-colors duration-200" href="#">
              The Vision
            </Link>
            <Link className="text-on-surface-variant hover:text-tertiary transition-colors duration-200" href="#">
              Research
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
