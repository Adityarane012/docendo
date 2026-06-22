"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const emailInput = (e.target as HTMLFormElement).elements.namedItem("email") as HTMLInputElement;
    if (emailInput && emailInput.value) {
      localStorage.setItem("docendo_user_email", emailInput.value);
    }
    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden font-sans">
      {/* Subtle Ambient Glow */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/20 rounded-full blur-[120px] pointer-events-none"></div>

      <main className="relative z-10 w-full max-w-md px-margin-mobile md:px-0">
        {/* Brand Header */}
        <div className="text-center mb-md">
          <Link
            href="/"
            className="font-geist text-5xl font-bold text-primary tracking-tighter hover:opacity-80 transition-opacity block"
          >
            Docendo
          </Link>
        </div>

        {/* Glassmorphic Card */}
        <div className="bg-surface-container-low/60 backdrop-blur-xl border border-outline-variant/30 rounded-xl p-md md:p-lg shadow-lg">
          <h2 className="font-geist text-3xl font-semibold md:text-4xl text-on-surface mb-xs text-center">
            Welcome back
          </h2>
          <p className="text-base text-on-surface-variant text-center mb-lg">
            Sign in to continue to The Living Classroom.
          </p>

          <form className="space-y-md" onSubmit={handleSignIn}>
            {/* Email Input */}
            <div>
              <label
                className="block font-geist text-sm font-medium text-on-surface-variant mb-xs"
                htmlFor="email"
              >
                Email address
              </label>
              <input
                className="w-full bg-surface-container border-b border-outline-variant text-on-surface font-sans text-base px-sm py-sm focus:border-primary focus:ring-0 transition-colors duration-300 ease-in-out bg-transparent placeholder-on-surface-variant/50 outline-none"
                id="email"
                name="email"
                placeholder="name@example.com"
                required
                type="email"
              />
            </div>

            {/* Password Input */}
            <div>
              <div className="flex justify-between items-center mb-xs">
                <label
                  className="block font-geist text-sm font-medium text-on-surface-variant"
                  htmlFor="password"
                >
                  Password
                </label>
                <Link
                  className="font-geist text-xs font-semibold text-primary hover:opacity-80 transition-opacity duration-200"
                  href="#"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                className="w-full bg-surface-container border-b border-outline-variant text-on-surface font-sans text-base px-sm py-sm focus:border-primary focus:ring-0 transition-colors duration-300 ease-in-out bg-transparent outline-none"
                id="password"
                name="password"
                placeholder="••••••••"
                required
                type="password"
              />
            </div>

            {/* Primary Action */}
            <div className="pt-sm">
              <button
                className="w-full bg-primary text-primary-foreground font-geist text-sm font-semibold rounded-full py-sm hover:opacity-90 transition-opacity duration-300 ease-in-out shadow-sm flex justify-center items-center gap-xs"
                type="submit"
              >
                Sign In
              </button>
            </div>
          </form>

          {/* Divider */}
          <div className="my-md flex items-center">
            <div className="flex-grow border-t border-outline-variant/50"></div>
            <span className="mx-sm font-geist text-xs font-semibold text-on-surface-variant uppercase">
              or
            </span>
            <div className="flex-grow border-t border-outline-variant/50"></div>
          </div>

          {/* Secondary Action */}
          <button className="w-full bg-transparent border border-outline-variant text-on-surface font-geist text-sm font-semibold rounded-full py-sm hover:bg-surface-container-high transition-colors duration-300 ease-in-out flex justify-center items-center gap-sm">
            <svg className="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"></path>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
            </svg>
            Continue with Google
          </button>

          {/* Sign Up Link */}
          <p className="mt-md text-center font-sans text-base text-on-surface-variant">
            Don't have an account?{" "}
            <Link
              className="text-primary hover:opacity-80 transition-opacity duration-200"
              href="#"
            >
              Sign up
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
