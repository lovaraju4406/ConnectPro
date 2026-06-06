"use client";
// PATH: src/app/page.js — REPLACE entire file

import { useAuth } from "@/context/AuthContext";
import { PostFeed } from "@/components/PostFeed";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import { Header } from "@/components/Header";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight, Users, MessageSquare, Briefcase,
  Zap, Globe, Bot, FolderKanban, TrendingUp,
  UserPlus, MapPin,
} from "lucide-react";

// ── Animated counter ───────────────────────────────────────────────────────────
function AnimatedCounter({ end, suffix = "" }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      let start = 0;
      const step = end / 60;
      const timer = setInterval(() => {
        start += step;
        if (start >= end) { setCount(end); clearInterval(timer); }
        else setCount(Math.floor(start));
      }, 16);
    }, { threshold: 0.3 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end]);
  return <span ref={ref}>{count.toLocaleString()}{suffix}</span>;
}

// ── Who to follow widget ───────────────────────────────────────────────────────
function WhoToFollow({ currentUserId }) {
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    if (!currentUserId) return;
    fetch(`/api/connections/${currentUserId}/suggestions?limit=3`)
      .then(r => r.ok ? r.json() : [])
      .then(d => {
        const arr = Array.isArray(d) ? d : Array.isArray(d?.suggestions) ? d.suggestions : [];
        setSuggestions(arr.slice(0, 3));
      })
      .catch(() => {});
  }, [currentUserId]);

  if (suggestions.length === 0) return null;

  return (
    <div className="ds-card">
      <h3 className="text-sm font-semibold text-[var(--ds-text-primary)] mb-3 flex items-center gap-2">
        <UserPlus className="w-4 h-4 text-[var(--ds-brand)]" /> People you may know
      </h3>
      <div className="space-y-3">
        {suggestions.map(item => {
          const person = item.user || item;
          return (
            <div key={person.firebaseUid} className="flex items-center gap-2.5">
              {person.profilePicture ? (
                <img src={person.profilePicture} className="w-9 h-9 rounded-full object-cover flex-shrink-0" alt="" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[var(--ds-brand-muted)] flex items-center justify-center
                                text-[var(--ds-brand)] text-xs font-semibold flex-shrink-0">
                  {(person.name || "?").split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <Link href={`/profile/${person.firebaseUid}`}
                  className="text-xs font-medium text-[var(--ds-text-primary)] hover:text-[var(--ds-brand)] truncate block">
                  {person.name}
                </Link>
                <p className="text-[10px] text-[var(--ds-text-tertiary)] truncate">
                  {person.headline || "Developer"}
                </p>
              </div>
              <Link href={`/profile/${person.firebaseUid}`}
                className="text-xs text-[var(--ds-brand)] font-medium hover:underline flex-shrink-0">
                View
              </Link>
            </div>
          );
        })}
      </div>
      <Link href="/network" className="block text-center text-xs text-[var(--ds-brand)] font-medium mt-3 hover:underline">
        See all suggestions →
      </Link>
    </div>
  );
}

// ── Right panel ────────────────────────────────────────────────────────────────
function FeedRightPanel({ userId }) {
  return (
    <div className="space-y-4">
      {/* Trending */}
      <div className="ds-card">
        <h3 className="text-sm font-semibold text-[var(--ds-text-primary)] mb-3 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[var(--ds-brand)]" /> Trending in Tech
        </h3>
        <div className="space-y-3">
          {[
            { tag:"#ReactJS",    count:"1,270" },
            { tag:"#OpenAI",     count:"1,036" },
            { tag:"#WebDev",     count:"802" },
            { tag:"#TypeScript", count:"568" },
            { tag:"#DevOps",     count:"334" },
          ].map(({ tag, count }) => (
            <div key={tag} className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[var(--ds-brand)]">{tag}</p>
                <p className="text-xs text-[var(--ds-text-tertiary)]">{count} developers</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Who to follow */}
      <WhoToFollow currentUserId={userId} />

      {/* Quick links */}
      <div className="ds-card">
        <h3 className="text-sm font-semibold text-[var(--ds-text-primary)] mb-3">Quick Links</h3>
        <div className="space-y-1">
          {[
            { href:"/projects",      label:"Explore Projects",   icon:FolderKanban },
            { href:"/opportunities", label:"Browse Jobs",        icon:Briefcase },
            { href:"/communities",   label:"Join Communities",   icon:Globe },
            { href:"/analytics",     label:"View Analytics",     icon:TrendingUp },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href}
              className="flex items-center gap-2 px-2 py-2 rounded-lg text-sm
                         text-[var(--ds-text-secondary)] hover:text-[var(--ds-brand)]
                         hover:bg-[var(--ds-surface-2)] transition-colors">
              <Icon className="w-4 h-4" />{label}
            </Link>
          ))}
        </div>
      </div>

      {/* Footer links */}
      <div className="px-1">
        <p className="text-[10px] text-[var(--ds-text-tertiary)] leading-relaxed">
          <Link href="/about" className="hover:underline">About</Link> ·{" "}
          <Link href="/privacy" className="hover:underline">Privacy</Link> ·{" "}
          <Link href="/terms" className="hover:underline">Terms</Link>
        </p>
        <p className="text-[10px] text-[var(--ds-text-tertiary)] mt-1">DevSync © 2025</p>
      </div>
    </div>
  );
}

// ── Left profile panel (logged in) ─────────────────────────────────────────────
function ProfilePanel({ userId }) {
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    if (!userId) return;
    fetch(`/api/users/${userId}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setProfile(d))
      .catch(() => {});
  }, [userId]);

  if (!profile) return null;

  const initials = profile.name?.split(" ").map(w => w[0]).join("").slice(0,2).toUpperCase() || "U";

  return (
    <div className="ds-card text-center">
      {/* Cover */}
      <div className="h-14 rounded-xl mb-0 -mx-5 -mt-5 ds-gradient" />
      {/* Avatar */}
      <div className="flex justify-center -mt-7 mb-2">
        {profile.profilePicture ? (
          <img src={profile.profilePicture} alt={profile.name}
            className="w-14 h-14 rounded-full object-cover border-3 border-[var(--ds-surface-1)]"
            style={{ border: "3px solid var(--ds-surface-1)" }} />
        ) : (
          <div className="w-14 h-14 rounded-full bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]
                          flex items-center justify-center text-lg font-bold"
            style={{ border: "3px solid var(--ds-surface-1)" }}>
            {initials}
          </div>
        )}
      </div>
      <Link href={`/profile/${userId}`}>
        <p className="font-semibold text-[var(--ds-text-primary)] text-sm hover:text-[var(--ds-brand)] transition-colors">
          {profile.name}
        </p>
      </Link>
      <p className="text-xs text-[var(--ds-text-secondary)] mt-0.5 px-2 line-clamp-2">
        {profile.headline || "Developer"}
      </p>
      {profile.location && (
        <p className="text-xs text-[var(--ds-text-tertiary)] flex items-center justify-center gap-1 mt-1">
          <MapPin className="w-3 h-3" />{profile.location}
        </p>
      )}

      <div className="border-t border-[var(--ds-border-subtle)] mt-3 pt-3 grid grid-cols-2 gap-2 text-center">
        <div>
          <p className="text-sm font-semibold text-[var(--ds-text-primary)]">
            {profile.followers?.length || 0}
          </p>
          <p className="text-[10px] text-[var(--ds-text-tertiary)]">Followers</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--ds-text-primary)]">
            {profile.profileViews || 0}
          </p>
          <p className="text-[10px] text-[var(--ds-text-tertiary)]">Profile views</p>
        </div>
      </div>

      {profile.isOpenToWork && (
        <div className="mt-3 px-2 py-1.5 rounded-lg text-xs font-medium
                        bg-green-50 text-green-700 border border-green-200">
          🟢 Open to work
        </div>
      )}
    </div>
  );
}

// ── Landing page ───────────────────────────────────────────────────────────────
function LandingPage() {
  const features = [
    { icon:Users,         title:"Developer Network",   desc:"Connect with 50,000+ developers. Find collaborators, mentors, and friends in tech." },
    { icon:FolderKanban,  title:"Project Showcase",    desc:"Show off your work. Link GitHub repos, live demos, and attract contributors." },
    { icon:Briefcase,     title:"Opportunities",       desc:"Jobs, internships, and freelance gigs posted directly by developers and startups." },
    { icon:MessageSquare, title:"Real-time Messaging", desc:"Chat with connections instantly with typing indicators and online presence." },
    { icon:Globe,         title:"Communities",         desc:"Join topic-based groups. React, DevOps, AI/ML — find your people." },
    { icon:TrendingUp,    title:"Analytics",           desc:"Track profile views, follower growth, post engagement, and more." },
  ];
  const stats = [
    { end:50000, suffix:"+", label:"Developers" },
    { end:12000, suffix:"+", label:"Projects" },
    { end:3500,  suffix:"+", label:"Job Posts" },
    { end:98,    suffix:"%", label:"Love DevSync" },
  ];

  return (
    <div className="min-h-screen bg-[var(--ds-surface-2)]">
      <Header />

      {/* Hero */}
      <section className="relative overflow-hidden py-24 px-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
            style={{ background:"var(--ds-brand)" }} />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl"
            style={{ background:"var(--ds-cyan)" }} />
        </div>
        <div className="max-w-4xl mx-auto text-center relative">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium mb-6
                           bg-[var(--ds-brand-muted)] text-[var(--ds-brand)] border border-[var(--ds-brand)]/20">
            <Zap className="w-3.5 h-3.5" /> Built for Developers
          </span>
          <h1 className="text-5xl lg:text-7xl font-bold text-[var(--ds-text-primary)] mb-6 leading-tight">
            Where Developers{" "}
            <span className="ds-gradient-text">Connect & Build</span>
          </h1>
          <p className="text-xl text-[var(--ds-text-secondary)] mb-10 max-w-2xl mx-auto leading-relaxed">
            Network with developers, showcase your projects, find collaborators,
            and accelerate your career — all in one platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/register" className="ds-btn ds-btn-primary text-base px-8 py-3 gap-2">
              Get started free <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/auth/login" className="ds-btn ds-btn-secondary text-base px-8 py-3">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 px-4 bg-[var(--ds-surface-1)] border-y border-[var(--ds-border-subtle)]">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map(({ end, suffix, label }) => (
            <div key={label}>
              <div className="text-4xl font-bold ds-gradient-text mb-1">
                <AnimatedCounter end={end} suffix={suffix} />
              </div>
              <div className="text-sm text-[var(--ds-text-secondary)]">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-[var(--ds-text-primary)] mb-4">
              Everything a developer needs
            </h2>
            <p className="text-lg text-[var(--ds-text-secondary)] max-w-2xl mx-auto">
              Built by developers, for developers. Every feature designed around how tech people actually work.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="ds-card hover:border-[var(--ds-brand)]/40 transition-colors group">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-4
                                bg-[var(--ds-brand-muted)] group-hover:bg-[var(--ds-brand)] transition-colors">
                  <Icon className="w-5 h-5 text-[var(--ds-brand)] group-hover:text-white transition-colors" />
                </div>
                <h3 className="font-semibold text-[var(--ds-text-primary)] mb-2">{title}</h3>
                <p className="text-sm text-[var(--ds-text-secondary)] leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-4 bg-[var(--ds-surface-1)] border-t border-[var(--ds-border-subtle)]">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl font-bold text-[var(--ds-text-primary)] mb-4">
            Ready to join the community?
          </h2>
          <p className="text-lg text-[var(--ds-text-secondary)] mb-8">
            Join thousands of developers building, connecting, and growing together.
          </p>
          <Link href="/auth/register" className="ds-btn ds-btn-primary text-base px-10 py-3 gap-2">
            Create your free account <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--ds-border-subtle)] py-8 px-4 bg-[var(--ds-surface-1)]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-white font-bold text-xs"
              style={{ background:"linear-gradient(135deg, #7c3aed, #06b6d4)" }}>DS</div>
            <span className="font-bold text-[var(--ds-text-primary)]">
              Dev<span className="text-[var(--ds-brand)]">Sync</span>
            </span>
          </div>
          <p className="text-xs text-[var(--ds-text-tertiary)]">© 2025 DevSync. All rights reserved.</p>
          <div className="flex gap-4 text-xs text-[var(--ds-text-tertiary)]">
            <Link href="/privacy" className="hover:text-[var(--ds-brand)]">Privacy</Link>
            <Link href="/terms"   className="hover:text-[var(--ds-brand)]">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────
export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[var(--ds-surface-2)]">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg animate-pulse"
          style={{ background:"linear-gradient(135deg, #7c3aed, #06b6d4)" }}>DS</div>
      </div>
    );
  }

  if (!user) return <LandingPage />;

  return (
    <NavbarLayout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left — profile panel */}
        <div className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20">
            <ProfilePanel userId={user.uid} />
          </div>
        </div>

        {/* Center — feed */}
        <div className="lg:col-span-6">
          <PostFeed />
        </div>

        {/* Right — widgets */}
        <div className="hidden lg:block lg:col-span-3">
          <div className="sticky top-20">
            <FeedRightPanel userId={user.uid} />
          </div>
        </div>
      </div>
    </NavbarLayout>
  );
}