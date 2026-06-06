"use client";
// PATH: src/components/Navbar.jsx — REPLACE entire file

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import {
  LayoutDashboard, Users, FolderKanban, Briefcase,
  MessageSquare, Bell, Bot, Globe,
  Sun, Moon, LogOut, User, Settings,
  ChevronDown, Menu, X, Search,
} from "lucide-react";

function getInitials(name) {
  if (!name || typeof name !== "string") return "U";
  return name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2) || "U";
}

const NAV_LINKS = [
  { href: "/",              label: "Feed",      icon: LayoutDashboard },
  { href: "/network",       label: "Network",   icon: Users },
  { href: "/projects",      label: "Projects",  icon: FolderKanban },
  { href: "/opportunities", label: "Jobs",      icon: Briefcase },
  { href: "/messaging",     label: "Messages",  icon: MessageSquare, badge: "messages" },
  { href: "/notifications", label: "Alerts",    icon: Bell,          badge: "notifications" },
  { href: "/communities",   label: "Community", icon: Globe },
];

export function Navbar() {
  const { user, logout }        = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const pathname                = usePathname();
  const router                  = useRouter();

  const [profile,     setProfile]     = useState(null);
  const [badges,      setBadges]      = useState({ messages: 0, notifications: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchRes,   setSearchRes]   = useState([]);
  const [showSearch,  setShowSearch]  = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [scrolled,    setScrolled]    = useState(false);

  const profileRef = useRef(null);
  const searchRef  = useRef(null);

  const isActive = (href) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 4);
    window.addEventListener("scroll", fn, { passive: true });
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setShowProfile(false);
    setShowSearch(false);
  }, [pathname]);

  // Fetch own profile
  useEffect(() => {
    if (!user?.uid) return;
    fetch(`/api/users/${user.uid}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => d && setProfile(d))
      .catch(() => {});
  }, [user?.uid]);

  // Debounced live search
  useEffect(() => {
    if (searchQuery.trim().length < 2) { setSearchRes([]); setShowSearch(false); return; }
    const t = setTimeout(() => {
      fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}&limit=5`)
        .then(r => r.ok ? r.json() : [])
        .then(d => { setSearchRes(Array.isArray(d) ? d : []); setShowSearch(true); })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // Click outside
  useEffect(() => {
    const fn = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setShowProfile(false);
      if (searchRef.current  && !searchRef.current.contains(e.target))  setShowSearch(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const handleLogout = async () => { await logout(); router.push("/"); };
  const displayName  = profile?.name || user?.displayName || "Developer";

  if (!user) return null;

  return (
    <header className={`sticky top-0 z-50 w-full transition-shadow duration-150
                        bg-[var(--ds-surface-1)] border-b border-[var(--ds-border-subtle)]
                        ${scrolled ? "shadow-sm" : ""}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-3 h-14">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0 group">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
              style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)" }}>
              DS
            </div>
            <span className="hidden sm:block font-bold text-base text-[var(--ds-text-primary)] group-hover:text-[var(--ds-brand)] transition-colors">
              Dev<span className="text-[var(--ds-brand)]">Sync</span>
            </span>
          </Link>

          {/* ── Search bar — icon INSIDE input via padding, not absolute position ── */}
          <div className="flex-1 max-w-sm relative" ref={searchRef}>
            {/* We use a wrapper div with the icon overlaid, and give input pl-9 */}
            <div className="relative">
              <Search
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                style={{ color: "var(--ds-text-tertiary, #94a3b8)", zIndex: 1 }}
              />
              <input
  type="text"
  value={searchQuery}
  onChange={e => setSearchQuery(e.target.value)}
  onFocus={e => {
    if (searchRes.length > 0) setShowSearch(true);
    e.target.style.borderColor = "#7c3aed";
    e.target.style.background  = "var(--ds-surface-1, #fff)";
  }}
  onBlur={e => {
    e.target.style.borderColor = "transparent";
    e.target.style.background  = "var(--ds-surface-3, #f1f5f9)";
  }}
  placeholder="Search developers…"
  className="w-full h-9 pl-9 pr-8 text-sm rounded-xl outline-none transition-all duration-150
             bg-[var(--ds-surface-3)] text-[var(--ds-text-primary)]"
  style={{ border: "1.5px solid transparent" }}
/>
              {searchQuery && (
                <button
                  onClick={() => { setSearchQuery(""); setShowSearch(false); }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-primary)]">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Search dropdown */}
            {showSearch && searchRes.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 rounded-xl shadow-xl overflow-hidden z-50
                              bg-[var(--ds-surface-1)] border border-[var(--ds-border-subtle)]">
                {searchRes.map(u => (
                  <Link key={u.firebaseUid} href={`/profile/${u.firebaseUid}`}
                    onClick={() => { setShowSearch(false); setSearchQuery(""); }}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--ds-surface-2)] transition-colors">
                    {u.profilePicture
                      ? <img src={u.profilePicture} className="w-8 h-8 rounded-full object-cover flex-shrink-0" alt="" />
                      : <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0
                                        bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]">
                          {getInitials(u.name)}
                        </div>
                    }
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--ds-text-primary)] truncate">{u.name}</p>
                      <p className="text-xs text-[var(--ds-text-tertiary)] truncate">{u.headline}</p>
                    </div>
                  </Link>
                ))}
                <Link href={`/search?q=${encodeURIComponent(searchQuery)}`}
                  onClick={() => setShowSearch(false)}
                  className="block px-4 py-2 text-xs font-medium text-[var(--ds-brand)]
                             border-t border-[var(--ds-border-subtle)] hover:bg-[var(--ds-brand-muted)] transition-colors">
                  See all results for "{searchQuery}" →
                </Link>
              </div>
            )}
          </div>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map(({ href, label, icon: Icon, badge }) => {
              const count  = badge ? badges[badge] || 0 : 0;
              const active = isActive(href);
              return (
                <Link key={href} href={href}
                  className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl
                              text-xs font-medium transition-all duration-100
                              ${active
                                ? "text-[var(--ds-brand)] bg-[var(--ds-brand-muted)]"
                                : "text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-surface-3)]"}`}>
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-3.5 px-0.5
                                       rounded-full text-[8px] font-bold
                                       bg-[var(--ds-brand)] text-white
                                       flex items-center justify-center">
                        {count > 9 ? "9+" : count}
                      </span>
                    )}
                  </div>
                  <span className="hidden xl:block leading-none">{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: theme + profile */}
          <div className="flex items-center gap-1 ml-auto">
            <button onClick={toggleTheme}
              className="p-2 rounded-xl text-[var(--ds-text-tertiary)]
                         hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-surface-3)] transition-colors">
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile dropdown */}
            <div className="relative" ref={profileRef}>
              <button onClick={() => setShowProfile(!showProfile)}
                className="flex items-center gap-1.5 px-1.5 py-1 rounded-xl
                           hover:bg-[var(--ds-surface-3)] transition-colors">
                {profile?.profilePicture ? (
                  <img src={profile.profilePicture} alt={displayName}
                    className="w-8 h-8 rounded-full object-cover border-2 border-[var(--ds-border-subtle)]" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]
                                  flex items-center justify-center text-xs font-bold
                                  border-2 border-[var(--ds-border-subtle)]">
                    {getInitials(displayName)}
                  </div>
                )}
                <ChevronDown className={`w-3.5 h-3.5 hidden sm:block text-[var(--ds-text-tertiary)]
                                         transition-transform duration-150 ${showProfile ? "rotate-180" : ""}`} />
              </button>

              {showProfile && (
                <div className="absolute right-0 top-full mt-1.5 w-64 rounded-2xl shadow-2xl overflow-hidden z-50
                                bg-[var(--ds-surface-1)] border border-[var(--ds-border-subtle)]">
                  {/* User info */}
                  <div className="p-4 border-b border-[var(--ds-border-subtle)]">
                    <div className="flex items-center gap-3">
                      {profile?.profilePicture ? (
                        <img src={profile.profilePicture} className="w-12 h-12 rounded-2xl object-cover flex-shrink-0" alt="" />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]
                                        flex items-center justify-center text-lg font-bold flex-shrink-0">
                          {getInitials(displayName)}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-[var(--ds-text-primary)] truncate">{displayName}</p>
                        <p className="text-xs text-[var(--ds-text-tertiary)] truncate mt-0.5">
                          {profile?.headline || user?.email || "Developer"}
                        </p>
                      </div>
                    </div>
                    <Link href={`/profile/${user?.uid}`} onClick={() => setShowProfile(false)}
                      className="mt-3 block w-full text-center text-sm font-medium py-1.5 rounded-lg
                                 border border-[var(--ds-border-strong)] text-[var(--ds-text-primary)]
                                 hover:border-[var(--ds-brand)] hover:text-[var(--ds-brand)] transition-colors">
                      View profile
                    </Link>
                  </div>

                  <div className="py-1">
                      {[
  { href: `/profile/${user?.uid}`, label: "My Profile", Icon: User },
  { href: "/profile/settings", label: "Settings", Icon: Settings },
].map(({ href, label, Icon }) => (
                      <Link key={href} href={href} onClick={() => setShowProfile(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm
                                   text-[var(--ds-text-secondary)]
                                   hover:bg-[var(--ds-surface-2)] hover:text-[var(--ds-text-primary)] transition-colors">
                        <Icon className="w-4 h-4" /> {label}
                      </Link>
                    ))}
                  </div>

                  <div className="border-t border-[var(--ds-border-subtle)]">
                    <button onClick={handleLogout}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-sm
                                 text-[var(--ds-danger)] hover:bg-red-50 dark:hover:bg-red-950 transition-colors">
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile hamburger */}
            <button onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl text-[var(--ds-text-secondary)]
                         hover:bg-[var(--ds-surface-3)] transition-colors">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[var(--ds-border-subtle)] bg-[var(--ds-surface-1)]">
          <div className="grid grid-cols-4 gap-1 p-3">
            {NAV_LINKS.map(({ href, label, icon: Icon, badge }) => {
              const count  = badge ? badges[badge] || 0 : 0;
              const active = isActive(href);
              return (
                <Link key={href} href={href}
                  className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl
                              text-[10px] font-medium transition-all
                              ${active
                                ? "text-[var(--ds-brand)] bg-[var(--ds-brand-muted)]"
                                : "text-[var(--ds-text-secondary)]"}`}>
                  <div className="relative">
                    <Icon className="w-5 h-5" />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full
                                       text-[8px] font-bold bg-[var(--ds-brand)] text-white
                                       flex items-center justify-center">
                        {count}
                      </span>
                    )}
                  </div>
                  {label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}