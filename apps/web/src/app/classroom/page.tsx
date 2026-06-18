"use client";

import Link from "next/link";

export default function ClassroomPage() {
  return (
    <div className="w-screen h-screen relative bg-background text-on-background overflow-hidden font-sans">
      {/* Background Effect */}
      <div className="absolute inset-0 w-full h-full z-0 pointer-events-none bg-[radial-gradient(circle_at_center,rgba(53,53,52,0.4)_0%,var(--color-background)_100%)]"></div>

      {/* Predicted TopNavBar */}
      <nav className="absolute top-0 left-0 right-0 z-50 flex justify-between items-center px-lg py-sm mx-margin-mobile md:mx-margin-desktop bg-surface/80 backdrop-blur-xl border border-white/10 shadow-[0px_20px_40px_rgba(0,0,0,0.4)] rounded-full mt-4 max-w-7xl lg:mx-auto">
        <Link href="/" className="font-geist text-[28px] font-bold tracking-tighter text-primary">
          Docendo
        </Link>
        <div className="hidden md:flex gap-lg items-center">
          <Link className="font-sans text-base text-on-surface-variant font-medium hover:text-primary transition-all duration-300" href="/dashboard">
            Connect
          </Link>
          <Link className="font-sans text-base text-on-surface-variant font-medium hover:text-primary transition-all duration-300" href="#">
            Library
          </Link>
          <Link className="font-sans text-base text-on-surface-variant font-medium hover:text-primary transition-all duration-300" href="#">
            Synthesize
          </Link>
        </div>
        <div className="flex items-center gap-md">
          <Link href="/login" className="font-sans text-base text-primary font-bold hover:scale-105 active:scale-95 transition-all duration-300">
            Sign Out
          </Link>
        </div>
      </nav>

      {/* Session Info Header */}
      <header className="absolute top-28 left-0 w-full z-40 px-margin-desktop flex justify-between items-start pointer-events-none">
        <div className="flex flex-col gap-xs pointer-events-auto">
          <div className="flex items-center gap-sm">
            <span className="font-geist text-[14px] font-medium text-primary uppercase tracking-widest">Live Session</span>
          </div>
          <h1 className="font-geist text-[40px] font-bold text-on-surface tracking-tight leading-tight mt-2">
            The Ethics of Artificial Sentience
          </h1>
          <div className="mt-3 flex items-center gap-sm">
            <span className="px-3 py-1 bg-primary text-on-primary font-geist text-xs font-bold rounded-full tracking-wider uppercase shadow-sm">
              Learning Objective
            </span>
            <span className="font-sans text-base text-secondary">Evaluating Emergent Consciousness</span>
          </div>
        </div>
        <div className="flex items-center gap-md pointer-events-auto mt-2">
          <div className="glass-panel px-md py-sm rounded-full flex items-center gap-sm">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-error"></span>
            </span>
            <span className="font-mono text-sm text-on-surface">00:42:15</span>
          </div>
          <button className="glass-panel h-10 px-md rounded-full font-geist text-[14px] font-medium text-primary hover:bg-surface-container transition-colors">
            End Dialogue
          </button>
        </div>
      </header>

      {/* Central Interactive Area */}
      <main className="absolute inset-0 w-full h-full flex items-center justify-center overflow-hidden z-10 pt-16">
        <svg className="absolute inset-0 w-full h-full pointer-events-none" id="neural-canvas">
          <path className="neural-path active" d="M 50vw 55vh Q 30vw 35vh 25vw 30vh" id="path-socrates"></path>
          <path className="neural-path" d="M 50vw 55vh Q 70vw 35vh 75vw 30vh" id="path-hypatia"></path>
          <path className="neural-path" d="M 50vw 55vh Q 80vw 65vh 85vw 60vh" id="path-turing"></path>
          <path className="neural-path" d="M 50vw 55vh Q 20vw 65vh 15vw 60vh" id="path-kant"></path>
          <path className="neural-path active" d="M 50vw 55vh Q 50vw 80vh 50vw 85vh" id="path-ada"></path>
        </svg>

        {/* Perfectly Centered Orb */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] flex items-center justify-center mt-8">
          <div className="docendo-orb-base"></div>
          <div className="absolute w-[400px] h-[400px] rounded-full border border-primary/10 flex items-center justify-center">
            <div className="w-[300px] h-[300px] rounded-full border border-primary/20 flex items-center justify-center">
              <div className="w-[200px] h-[200px] rounded-full border border-outline-variant/30"></div>
            </div>
          </div>
        </div>

        {/* AI Classmate Avatars */}
        <div className="absolute avatar-node flex flex-col items-center gap-sm cursor-pointer hover:scale-105 transition-transform" style={{ top: "30%", left: "25%", transform: "translate(-50%, -50%)" }}>
          <div className="w-16 h-16 rounded-full glass-panel flex items-center justify-center relative shadow-[0_0_20px_rgba(255,255,255,0.1)]">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center"></div>
            <div className="absolute -inset-2 rounded-full border border-primary animate-ping opacity-30"></div>
          </div>
          <span className="font-geist text-xs font-semibold text-on-surface bg-surface-container/80 px-3 py-1 rounded-full backdrop-blur-md border border-outline-variant/30">Socrates</span>
        </div>

        <div className="absolute avatar-node flex flex-col items-center gap-sm cursor-pointer hover:scale-105 transition-transform" style={{ top: "30%", left: "75%", transform: "translate(-50%, -50%)" }}>
          <div className="w-16 h-16 rounded-full glass-panel flex items-center justify-center opacity-70">
            <div className="w-8 h-8 rounded-full bg-secondary/20"></div>
          </div>
          <span className="font-geist text-xs font-semibold text-on-surface-variant bg-surface-container/80 px-3 py-1 rounded-full backdrop-blur-md border border-outline-variant/30">Hypatia</span>
        </div>

        <div className="absolute avatar-node flex flex-col items-center gap-sm cursor-pointer hover:scale-105 transition-transform" style={{ top: "60%", left: "85%", transform: "translate(-50%, -50%)" }}>
          <div className="w-16 h-16 rounded-full glass-panel flex items-center justify-center opacity-70">
            <div className="w-8 h-8 rounded-full bg-tertiary/20"></div>
          </div>
          <span className="font-geist text-xs font-semibold text-on-surface-variant bg-surface-container/80 px-3 py-1 rounded-full backdrop-blur-md border border-outline-variant/30">Dr. Turing</span>
        </div>

        <div className="absolute avatar-node flex flex-col items-center gap-sm cursor-pointer hover:scale-105 transition-transform" style={{ top: "85%", left: "50%", transform: "translate(-50%, -50%)" }}>
          <div className="w-20 h-20 rounded-full bg-surface-container-high border-2 border-primary flex items-center justify-center relative shadow-[0_0_30px_rgba(255,255,255,0.15)]">
            <div className="w-10 h-10 rounded-full bg-primary/20"></div>
            <div className="absolute -top-4 left-1/2 w-[2px] h-4 bg-gradient-to-t from-primary to-transparent transform -translate-x-1/2"></div>
          </div>
          <span className="font-geist text-xs font-semibold text-primary font-bold tracking-widest uppercase">Synthesis</span>
        </div>
      </main>

      {/* Symmetrical Sidebars */}
      {/* Left: Reflection Panel */}
      <aside className="absolute left-gutter top-[55%] -translate-y-1/2 w-80 max-h-[60vh] glass-panel rounded-2xl flex flex-col overflow-hidden z-30 shadow-lg">
        <div className="p-md border-b border-outline-variant/20 flex items-center gap-sm bg-surface-container-high/50">
          <h2 className="font-geist text-xs font-bold text-on-surface tracking-widest uppercase">Reflection</h2>
        </div>
        <div className="p-md flex-1 overflow-y-auto flex flex-col gap-md">
          <div className="space-y-sm">
            <p className="font-sans text-[15px] text-on-surface-variant leading-relaxed">
              Socrates posits that consciousness requires internal qualitative experience (qualia), while Turing argues behavioral equivalence is sufficient.
            </p>
            <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-outline-variant/40 to-transparent my-xs"></div>
            <p className="font-sans text-[15px] text-on-surface-variant leading-relaxed">
              You seem to lean towards functionalism. How does this align with the concept of a 'philosophical zombie'?
            </p>
          </div>
          <button className="w-full py-3 bg-surface-container-highest border border-outline-variant/50 rounded-xl font-geist text-xs font-semibold text-primary hover:bg-surface-bright transition-colors flex items-center justify-center gap-sm mt-auto tracking-widest uppercase shadow-sm">
            Reflect Now
          </button>
        </div>
      </aside>

      {/* Right: Cognitive Panel */}
      <aside className="absolute right-gutter top-[55%] -translate-y-1/2 w-80 max-h-[60vh] glass-panel rounded-2xl flex flex-col z-30 shadow-lg">
        <div className="p-md border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-high/50">
          <div className="flex items-center gap-sm">
            <h2 className="font-geist text-xs font-bold text-on-surface tracking-widest uppercase">Cognitive State</h2>
          </div>
        </div>
        <div className="p-md flex flex-col gap-lg">
          <div>
            <h3 className="font-geist text-xs font-semibold text-on-surface-variant mb-sm tracking-wide uppercase">Concept Mastery</h3>
            <div className="relative h-24 w-full bg-surface-container-lowest/60 rounded-xl border border-outline-variant/20 p-sm overflow-hidden">
              <div className="absolute top-1/2 left-1/4 w-3 h-3 rounded-full bg-primary shadow-[0_0_10px_theme('colors.primary')] transform -translate-y-1/2"></div>
              <div className="absolute top-1/3 left-1/2 w-2 h-2 rounded-full bg-secondary shadow-[0_0_5px_theme('colors.secondary')]"></div>
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                <line opacity="0.6" stroke="var(--color-primary)" strokeWidth="1.5" x1="25%" x2="50%" y1="50%" y2="33%"></line>
              </svg>
            </div>
          </div>
          <div>
            <div className="flex justify-between items-center mb-sm">
              <h3 className="font-geist text-xs font-semibold text-on-surface-variant tracking-wide uppercase">Clarity</h3>
              <span className="font-mono text-[12px] text-secondary">78%</span>
            </div>
            <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-outline-variant to-primary w-[78%]"></div>
            </div>
          </div>
        </div>
      </aside>

      {/* Thought Stream */}
      <div className="absolute bottom-24 left-0 w-full h-32 thought-stream-container flex items-center z-20 pointer-events-none overflow-hidden">
        <div className="absolute thought-fragment flex flex-col gap-xs glass-panel px-md py-sm rounded-2xl max-w-sm pointer-events-auto border border-outline-variant/20 shadow-md" style={{ animationDelay: "0s" }}>
          <div className="flex items-center gap-xs">
            <span className="w-2 h-2 rounded-full bg-primary"></span>
            <span className="font-geist text-[11px] font-semibold text-primary tracking-widest uppercase">Socrates</span>
          </div>
          <p className="font-sans text-[14px] text-on-surface leading-snug">"If a machine feels pain, does it suffer? Or is it merely registering a state change?"</p>
        </div>
        <div className="absolute thought-fragment flex flex-col gap-xs glass-panel px-md py-sm rounded-2xl max-w-sm pointer-events-auto border-secondary/50 shadow-md" style={{ animationDelay: "-25s" }}>
          <div className="flex items-center gap-xs">
            <span className="w-2 h-2 rounded-full bg-secondary shadow-[0_0_5px_theme('colors.secondary')]"></span>
            <span className="font-geist text-[11px] font-semibold text-secondary tracking-widest uppercase">You</span>
          </div>
          <p className="font-sans text-[14px] text-on-surface leading-snug">"But suffering implies a subjective experience. Data processing alone doesn't create a 'self'."</p>
        </div>
      </div>
    </div>
  );
}
