"use client";
// PATH: src/components/layout/NavbarLayout.jsx
// CREATE: first make folder src/components/layout/ then put this file inside
// This is the wrapper used by ALL authenticated pages

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";

export function NavbarLayout({ children, wide = false }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/auth/login");
  }, [user, loading, router]);

  // Minimal spinner — no heavy components
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen"
        style={{ background: "var(--ds-surface-2, #f8fafc)" }}>
        <div className="w-10 h-10 rounded-xl animate-pulse"
          style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)" }} />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-screen" style={{ background: "var(--ds-surface-2, #f8fafc)" }}>
      <Navbar />
      <main className={`mx-auto px-4 sm:px-6 py-5 pb-20
                        ${wide ? "max-w-7xl" : "max-w-5xl"}`}>
        {children}
      </main>
    </div>
  );
}