"use client";
// ─────────────────────────────────────────────────────────────────────────────
// src/components/Header.jsx
// ACTION: MODIFY THIS FILE  (replace entire file content)
// PATH: src/components/Header.jsx  (already exists — overwrite it)
// ─────────────────────────────────────────────────────────────────────────────
// Changes from original:
//  - Rebranded: "ConnectPro" → "DevSync", blue → brand violet/cyan
//  - Slimmed down: removed all nav items, notification bell, message count,
//    profile dropdown, search bar — those now live in Sidebar + DashboardLayout
//  - This Header is ONLY used on PUBLIC pages: landing, login, register
//  - Shows "Sign In" + "Get Started" for logged-out visitors
//  - Shows "Go to Feed →" for already-logged-in visitors
//
// Import this in: src/app/page.js, src/app/auth/login/page.js,
//                 src/app/auth/register/page.js
// Do NOT import it in layout.js (it was removed from there in Step 1)
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { ArrowRight, Sun, Moon, Menu, X } from "lucide-react";

export function Header() {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [scrolled,    setScrolled]    = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);

  // Add drop shadow when user scrolls
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`
          sticky top-0 z-50 w-full
          bg-[var(--ds-surface-1)]/90 backdrop-blur-md
          border-b border-[var(--ds-border-subtle)]
          transition-shadow duration-200
          ${scrolled ? "shadow-sm" : ""}
        `}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

          {/* ── Logo ──────────────────────────────────────────────────────── */}
          <Link href="/" className="flex items-center gap-2.5 group flex-shrink-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center
                         text-white font-bold text-sm flex-shrink-0
                         transition-transform group-hover:scale-105"
              style={{
                background: "linear-gradient(135deg, var(--ds-brand), var(--ds-cyan))",
              }}
            >
              DS
            </div>
            <span className="font-bold text-xl text-[var(--ds-text-primary)] group-hover:text-[var(--ds-brand)] transition-colors">
              Dev<span className="text-[var(--ds-brand)]">Sync</span>
            </span>
          </Link>

          {/* ── Desktop nav ───────────────────────────────────────────────── */}
          <nav className="hidden md:flex items-center gap-6">
            <Link
              href="/#features"
              className="text-sm text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] transition-colors"
            >
              Features
            </Link>
            <Link
              href="/#community"
              className="text-sm text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] transition-colors"
            >
              Community
            </Link>
            <Link
              href="/#ai-tools"
              className="text-sm text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] transition-colors"
            >
              AI Tools
            </Link>
          </nav>

          {/* ── Right actions ──────────────────────────────────────────────── */}
          <div className="hidden md:flex items-center gap-3">
            {/* Dark mode toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-[var(--ds-text-tertiary)]
                         hover:text-[var(--ds-text-primary)]
                         hover:bg-[var(--ds-surface-3)]
                         transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {user ? (
              /* Already logged in → send to feed */
              <Link
                href="/feed"
                className="ds-btn ds-btn-primary text-sm gap-1.5"
              >
                Go to Feed
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="ds-btn ds-btn-ghost text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  className="ds-btn ds-btn-primary text-sm"
                >
                  Get started free
                </Link>
              </>
            )}
          </div>

          {/* ── Mobile menu button ─────────────────────────────────────────── */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 rounded-lg text-[var(--ds-text-secondary)]
                       hover:bg-[var(--ds-surface-3)] transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* ── Mobile menu dropdown ──────────────────────────────────────────── */}
      {mobileOpen && (
        <div
          className="md:hidden fixed top-16 left-0 right-0 z-40
                     bg-[var(--ds-surface-1)]
                     border-b border-[var(--ds-border-subtle)]
                     shadow-lg p-4 flex flex-col gap-3
                     animate-[ds-fade-in_0.15s_ease]"
        >
          <Link
            href="/#features"
            onClick={() => setMobileOpen(false)}
            className="text-sm text-[var(--ds-text-secondary)] py-2"
          >
            Features
          </Link>
          <Link
            href="/#community"
            onClick={() => setMobileOpen(false)}
            className="text-sm text-[var(--ds-text-secondary)] py-2"
          >
            Community
          </Link>
          <Link
            href="/#ai-tools"
            onClick={() => setMobileOpen(false)}
            className="text-sm text-[var(--ds-text-secondary)] py-2"
          >
            AI Tools
          </Link>

          <div className="pt-2 border-t border-[var(--ds-border-subtle)] flex flex-col gap-2">
            <button
              onClick={() => { toggleTheme(); setMobileOpen(false); }}
              className="flex items-center gap-2 text-sm text-[var(--ds-text-secondary)] py-2"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {isDark ? "Light mode" : "Dark mode"}
            </button>

            {user ? (
              <Link
                href="/feed"
                onClick={() => setMobileOpen(false)}
                className="ds-btn ds-btn-primary text-sm"
              >
                Go to Feed <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  onClick={() => setMobileOpen(false)}
                  className="ds-btn ds-btn-secondary text-sm"
                >
                  Sign in
                </Link>
                <Link
                  href="/auth/register"
                  onClick={() => setMobileOpen(false)}
                  className="ds-btn ds-btn-primary text-sm"
                >
                  Get started free
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}