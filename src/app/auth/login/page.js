"use client";
// src/app/auth/login/page.js — REPLACE your existing file
// PATH: src/app/auth/login/page.js
// Keeps all original Firebase auth logic. Only the UI is redesigned.

import { useState, useEffect } from "react";
import { signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, ArrowRight, Zap } from "lucide-react";

// ── Firebase error messages → human readable ─────────────────────────────────
function friendlyError(code) {
  const map = {
    "auth/user-not-found":       "No account found with this email.",
    "auth/wrong-password":       "Incorrect password. Please try again.",
    "auth/invalid-credential":   "Invalid email or password.",
    "auth/too-many-requests":    "Too many attempts. Please try again later.",
    "auth/user-disabled":        "This account has been disabled.",
    "auth/invalid-email":        "Please enter a valid email address.",
    "auth/network-request-failed": "Network error. Check your connection.",
  };
  return map[code] || "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const [email,        setEmail]        = useState("");
  const [password,     setPassword]     = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [googleLoading,setGoogleLoading]= useState(false);
  const [error,        setError]        = useState("");
  const { user } = useAuth();
  const router   = useRouter();

  useEffect(() => { if (user) router.push("/"); }, [user, router]);

  // ── Profile check + redirect ───────────────────────────────────────────────
  const checkAndRedirect = async (firebaseUser) => {
    try {
      const res  = await fetch(`/api/users/${firebaseUser.uid}`);
      if (res.ok) {
        const data = await res.json();
        const complete = !!(data.name && data.headline && data.profilePicture);
        router.push(complete ? "/" : "/profile/complete");
      } else {
        router.push("/profile/complete");
      }
    } catch {
      router.push("/profile/complete");
    } finally {
      setLoading(false);
      setGoogleLoading(false);
    }
  };

  // ── Email/password sign in ─────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await checkAndRedirect(cred.user);
    } catch (err) {
      setError(friendlyError(err.code));
      setLoading(false);
    }
  };

  // ── Google sign in ─────────────────────────────────────────────────────────
  const handleGoogle = async () => {
    setGoogleLoading(true);
    setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const u = result.user;
      await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firebaseUid: u.uid, email: u.email, name: u.displayName || "" }),
      }).catch(() => {});
      await checkAndRedirect(u);
    } catch (err) {
      if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(err.code)) {
        setError("Failed to sign in with Google. Please try again.");
      }
      setGoogleLoading(false);
    }
  };

  if (user) return null;

  return (
    <div className="min-h-screen flex bg-[var(--ds-surface-2)]">

      {/* ── Left panel — branding (hidden on mobile) ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden"
        style={{ background: "linear-gradient(135deg, #4c1d95 0%, #1e1b4b 50%, #0c1445 100%)" }}>
        {/* Glow orbs */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full opacity-20 blur-3xl"
          style={{ background: "var(--ds-brand)" }} />
        <div className="absolute bottom-1/3 right-1/4 w-56 h-56 rounded-full opacity-15 blur-3xl"
          style={{ background: "var(--ds-cyan)" }} />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ background: "linear-gradient(135deg, var(--ds-brand), var(--ds-cyan))" }}>
              DS
            </div>
            <span className="text-white font-bold text-xl">DevSync</span>
          </Link>

          {/* Hero text */}
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium mb-6
                            bg-white/10 text-white/80 border border-white/10">
              <Zap className="w-3 h-3" /> AI-Powered Developer Platform
            </div>
            <h1 className="text-4xl font-bold text-white mb-4 leading-tight">
              Welcome back to<br />
              <span style={{ background: "linear-gradient(135deg, #a78bfa, #22d3ee)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                your dev community
              </span>
            </h1>
            <p className="text-white/60 text-lg leading-relaxed">
              Connect, build, and grow with 50,000+ developers worldwide.
            </p>

            {/* Stats */}
            <div className="flex gap-8 mt-10">
              {[["50K+","Developers"],["12K+","Projects"],["98%","Satisfaction"]].map(([n,l]) => (
                <div key={l}>
                  <div className="text-2xl font-bold text-white">{n}</div>
                  <div className="text-white/50 text-sm">{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Testimonial */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <p className="text-white/80 text-sm italic mb-3">
              "DevSync helped me land my dream job at a top startup. The AI tools and network are incredible."
            </p>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-cyan-400
                              flex items-center justify-center text-white text-xs font-bold">AK</div>
              <div>
                <p className="text-white text-sm font-medium">Arjun Kumar</p>
                <p className="text-white/50 text-xs">Senior Dev @ TechCorp</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Right panel — form ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        {/* Mobile logo */}
        <Link href="/" className="flex items-center gap-2 mb-8 lg:hidden">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm"
            style={{ background: "linear-gradient(135deg, var(--ds-brand), var(--ds-cyan))" }}>
            DS
          </div>
          <span className="font-bold text-xl text-[var(--ds-text-primary)]">
            Dev<span className="text-[var(--ds-brand)]">Sync</span>
          </span>
        </Link>

        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-[var(--ds-text-primary)] mb-1">Sign in</h2>
            <p className="text-[var(--ds-text-secondary)] text-sm">
              Don't have an account?{" "}
              <Link href="/auth/register" className="text-[var(--ds-brand)] font-medium hover:underline">
                Create one free
              </Link>
            </p>
          </div>

          {/* Google button */}
          <button
            onClick={handleGoogle}
            disabled={googleLoading || loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl
                       border-2 border-[var(--ds-border-strong)]
                       bg-[var(--ds-surface-1)]
                       text-[var(--ds-text-primary)] font-medium text-sm
                       hover:border-[var(--ds-brand)] hover:bg-[var(--ds-brand-muted)]
                       transition-all duration-150 mb-6 disabled:opacity-60"
          >
            {googleLoading ? (
              <div className="w-5 h-5 border-2 border-[var(--ds-brand)] border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            {googleLoading ? "Signing in…" : "Continue with Google"}
          </button>

          {/* Divider */}
          <div className="ds-divider mb-6">or sign in with email</div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800
                            text-red-600 dark:text-red-400 text-sm flex items-start gap-2">
              <span className="mt-0.5">⚠️</span> {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="ds-input"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-[var(--ds-text-primary)]">
                  Password
                </label>
                <Link href="/auth/forgot-password"
                  className="text-xs text-[var(--ds-brand)] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="Enter your password"
                  className="ds-input pr-10"
                />
                <button type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-[var(--ds-text-tertiary)]
                             hover:text-[var(--ds-text-primary)] transition-colors">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="ds-btn ds-btn-primary w-full py-3 text-sm gap-2 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="text-center text-xs text-[var(--ds-text-tertiary)] mt-6">
            By continuing you agree to DevSync's{" "}
            <Link href="/terms" className="underline hover:text-[var(--ds-brand)]">Terms</Link>
            {" "}and{" "}
            <Link href="/privacy" className="underline hover:text-[var(--ds-brand)]">Privacy Policy</Link>
          </p>
        </div>
      </div>
    </div>
  );
}