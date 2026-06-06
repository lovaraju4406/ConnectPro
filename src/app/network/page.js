"use client";
// PATH: src/app/network/page.js — REPLACE entire file

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import {
  Users, UserPlus, UserCheck, UserX,
  Search, MessageSquare, RefreshCw,
} from "lucide-react";

// ── Direct backend URL — bypasses Next.js proxy conflicts ─────────────────────
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

function getInitials(name) {
  if (!name || typeof name !== "string") return "?";
  return name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2) || "?";
}

function toArray(data) {
  if (Array.isArray(data))              return data;
  if (Array.isArray(data?.connections)) return data.connections;
  if (Array.isArray(data?.requests))    return data.requests;
  if (Array.isArray(data?.suggestions)) return data.suggestions;
  if (Array.isArray(data?.users))       return data.users;
  if (Array.isArray(data?.data))        return data.data;
  return [];
}

export default function NetworkPage() {
  const { user } = useAuth();

  const [activeTab,     setActiveTab]     = useState("suggestions");
  const [connections,   setConnections]   = useState([]);
  const [requests,      setRequests]      = useState([]);
  const [suggestions,   setSuggestions]   = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [searchQuery,   setSearchQuery]   = useState("");
  const [actionLoading, setActionLoading] = useState({});
  const [sentRequests,  setSentRequests]  = useState(new Set());

  useEffect(() => { if (user) fetchData(); }, [user, activeTab]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      if (activeTab === "connections") {
        const res  = await fetch(`${API}/connections/${user.uid}?status=accepted`);
        const data = await res.json();
        setConnections(toArray(data));

      } else if (activeTab === "requests") {
        const res  = await fetch(`${API}/connections/${user.uid}/requests`);
        const data = await res.json();
        setRequests(toArray(data));

      } else {
        // ── Fetch ALL users directly from backend ─────────────────────────────
        // Uses direct backend URL to avoid Next.js route conflicts
        let allUsers = [];

        try {
          // Primary: get all users directly from backend
          const res  = await fetch(`${API}/users`);
          if (res.ok) {
            const data = await res.json();
            allUsers = toArray(data).filter(u => u.firebaseUid !== user.uid);
          }
        } catch (e) {
          console.warn("Primary fetch failed:", e.message);
        }

        // Fallback: use suggestions endpoint
        if (allUsers.length === 0) {
          try {
            const res  = await fetch(`${API}/connections/${user.uid}/suggestions?limit=50`);
            if (res.ok) {
              const data = await res.json();
              allUsers = toArray(data).map(item => item.user || item).filter(u => u?.firebaseUid && u.firebaseUid !== user.uid);
            }
          } catch (e) {
            console.warn("Suggestions fetch failed:", e.message);
          }
        }

        // Further fallback: search with common terms
        if (allUsers.length === 0) {
          try {
            const seen = new Map();
            for (const q of ["a", "e", "o"]) {
              const res  = await fetch(`${API}/users/search?q=${q}&limit=20`);
              if (res.ok) {
                const data = await res.json();
                toArray(data).forEach(u => {
                  if (u.firebaseUid && u.firebaseUid !== user.uid) {
                    seen.set(u.firebaseUid, u);
                  }
                });
              }
            }
            allUsers = Array.from(seen.values());
          } catch (e) {
            console.warn("Search fallback failed:", e.message);
          }
        }

        // Get already-connected UIDs to filter them out
        let connectedUids = new Set();
        try {
          const res  = await fetch(`${API}/connections/${user.uid}?status=accepted`);
          if (res.ok) {
            const data = await res.json();
            toArray(data).forEach(c => {
              const person = c.user || c;
              if (person?.firebaseUid) connectedUids.add(person.firebaseUid);
            });
          }
          // Also exclude pending requests
          const res2 = await fetch(`${API}/connections/${user.uid}?status=pending`);
          if (res2.ok) {
            const data2 = await res2.json();
            toArray(data2).forEach(c => {
              const person = c.user || c;
              if (person?.firebaseUid) connectedUids.add(person.firebaseUid);
            });
          }
        } catch {}

        // Final filtered list
        const finalList = allUsers
          .filter(u => !connectedUids.has(u.firebaseUid))
          .map(u => ({ user: u, commonSkills: 0 }));

        setSuggestions(finalList);
      }
    } catch (err) {
      console.error("Network fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const setAction = (id, state) =>
    setActionLoading(p => ({ ...p, [id]: state }));

  const handleConnect = async (targetUid) => {
    setAction(targetUid, "connecting");
    try {
      const res = await fetch(`${API}/connections/request`, {
  method:  "POST",
  headers: { "Content-Type": "application/json" },
  body:    JSON.stringify({ senderId: user.uid, receiverId: targetUid }),
});
// 201 = new request, 409 = already exists — both mean "request sent"
if (res.ok || res.status === 409) {
  setSentRequests(prev => new Set([...prev, targetUid]));
}
    } catch (e) { console.error(e); }
    finally { setAction(targetUid, null); }
  };

  const handleAccept = async (connectionId) => {
    setAction(connectionId, "accepting");
    try {
      await fetch(`${API}/connections/${connectionId}/accept`, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ userId: user.uid }),
      });
      fetchData();
    } catch (e) { console.error(e); }
    finally { setAction(connectionId, null); }
  };

  const handleReject = async (connectionId) => {
    setAction(connectionId, "rejecting");
    try {
      await fetch(`${API}/connections/${connectionId}/reject`, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ userId: user.uid }),
      });
      fetchData();
    } catch (e) { console.error(e); }
    finally { setAction(connectionId, null); }
  };

  const handleRemove = async (otherUid) => {
    if (!confirm("Remove this connection?")) return;
    setAction(otherUid, "removing");
    try {
      await fetch(`${API}/connections/remove/${user.uid}/${otherUid}`, { method: "DELETE" });
      fetchData();
    } catch (e) { console.error(e); }
    finally { setAction(otherUid, null); }
  };

  const getFiltered = () => {
    let data = activeTab === "connections"
      ? connections
      : activeTab === "requests"
      ? requests
      : suggestions;

    if (!Array.isArray(data)) return [];
    if (!searchQuery.trim()) return data;

    return data.filter(item => {
      const person = item.user || item.sender || item;
      return (
        (person?.name     || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (person?.headline || "").toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  };

  const filtered = getFiltered();

  const tabs = [
    { id: "suggestions", label: "Suggestions", icon: UserPlus,  count: suggestions.length },
    { id: "connections", label: "Connections", icon: UserCheck, count: connections.length },
    { id: "requests",    label: "Requests",    icon: Users,     count: requests.length },
  ];

  return (
    <NavbarLayout>
      <div className="max-w-4xl mx-auto">

        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">My Network</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">
              Discover developers, manage connections and requests
            </p>
          </div>
          <button onClick={fetchData}
            className="ds-btn ds-btn-secondary text-sm gap-1.5">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-1 bg-[var(--ds-surface-3)] rounded-xl mb-5">
          {tabs.map(({ id, label, icon: Icon, count }) => (
            <button key={id} onClick={() => setActiveTab(id)}
              className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5
                          rounded-lg text-sm font-medium transition-all
                          ${activeTab === id
                            ? "bg-[var(--ds-surface-1)] text-[var(--ds-brand)] shadow-sm"
                            : "text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]"}`}>
              <Icon className="w-4 h-4" />
              <span className="hidden sm:block">{label}</span>
              {count > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold
                                 bg-[var(--ds-brand)] text-white">
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeTab}…`}
            className="ds-input pl-10"
          />
        </div>

        {/* Loading */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="ds-card animate-pulse flex flex-col items-center gap-3 p-5">
                <div className="w-16 h-16 rounded-2xl ds-skeleton" />
                <div className="h-3 ds-skeleton rounded w-2/3" />
                <div className="h-3 ds-skeleton rounded w-1/2" />
                <div className="h-8 ds-skeleton rounded w-full mt-2" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="ds-card text-center py-16">
            <Users className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">
              {activeTab === "suggestions" ? "No developers found" : `No ${activeTab} yet`}
            </p>
            <p className="text-sm text-[var(--ds-text-tertiary)] mb-4">
              {activeTab === "suggestions"
                ? "Make sure your backend server is running on port 5000"
                : `No ${activeTab} to show`}
            </p>
            <button onClick={fetchData} className="ds-btn ds-btn-primary text-sm gap-1.5">
              <RefreshCw className="w-4 h-4" /> Try again
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(item => {
              const person = item.user || item.sender || item;
              const itemId = item._id || person?.firebaseUid;
              const busy   = actionLoading[itemId] || actionLoading[person?.firebaseUid];
              const sent   = sentRequests.has(person?.firebaseUid);

              return (
                <div key={itemId}
                  className="ds-card flex flex-col items-center text-center p-5
                             hover:border-[var(--ds-brand)]/40 transition-all">

                  <Link href={`/profile/${person?.firebaseUid}`} className="mb-3">
                    {person?.profilePicture ? (
                      <img src={person.profilePicture} alt={person.name}
                        className="w-16 h-16 rounded-2xl object-cover hover:opacity-90 transition-opacity" />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-[var(--ds-brand-muted)]
                                      flex items-center justify-center text-[var(--ds-brand)]
                                      text-xl font-bold hover:opacity-90 transition-opacity">
                        {getInitials(person?.name)}
                      </div>
                    )}
                  </Link>

                  <Link href={`/profile/${person?.firebaseUid}`}
                    className="font-semibold text-sm text-[var(--ds-text-primary)]
                               hover:text-[var(--ds-brand)] transition-colors line-clamp-1">
                    {person?.name || "Developer"}
                  </Link>

                  {person?.headline && (
                    <p className="text-xs text-[var(--ds-text-secondary)] mt-1 line-clamp-2 px-1">
                      {person.headline}
                    </p>
                  )}

                  {person?.location && (
                    <p className="text-xs text-[var(--ds-text-tertiary)] mt-1">
                      📍 {person.location}
                    </p>
                  )}

                  {person?.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1 justify-center mt-2">
                      {person.skills.slice(0, 3).map(s => (
                        <span key={s} className="ds-tag text-[10px] px-2 py-0.5">{s}</span>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 w-full mt-4">
                    {activeTab === "suggestions" && (
                      sent ? (
                        <div className="ds-btn ds-btn-secondary flex-1 text-xs py-2 cursor-default opacity-70">
                          ✓ Request sent
                        </div>
                      ) : (
                        <button onClick={() => handleConnect(person?.firebaseUid)}
                          disabled={!!busy}
                          className="ds-btn ds-btn-primary w-full text-xs py-2 gap-1">
                          {busy === "connecting"
                            ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            : <><UserPlus className="w-3.5 h-3.5" /> Connect</>}
                        </button>
                      )
                    )}

                    {activeTab === "connections" && (
                      <>
                        <Link href={`/messaging?userId=${person?.firebaseUid}`}
                          className="ds-btn ds-btn-secondary flex-1 text-xs py-2 gap-1">
                          <MessageSquare className="w-3.5 h-3.5" /> Message
                        </Link>
                        <button onClick={() => handleRemove(person?.firebaseUid)}
                          disabled={!!busy}
                          className="ds-btn ds-btn-ghost text-xs py-2 px-3
                                     text-[var(--ds-danger)] hover:bg-red-50 dark:hover:bg-red-950">
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    {activeTab === "requests" && (
                      <>
                        <button onClick={() => handleAccept(item._id)} disabled={!!busy}
                          className="ds-btn ds-btn-primary flex-1 text-xs py-2">
                          {busy === "accepting"
                            ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            : "Accept"}
                        </button>
                        <button onClick={() => handleReject(item._id)} disabled={!!busy}
                          className="ds-btn ds-btn-secondary flex-1 text-xs py-2">
                          Decline
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </NavbarLayout>
  );
}