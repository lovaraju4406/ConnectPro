"use client";
// PATH: src/app/notifications/page.js — REPLACE existing file

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { Bell, UserPlus, Heart, MessageCircle, Share2, Briefcase, Check, Trash2 } from "lucide-react";

function timeAgo(d) {
  const s = Math.floor((new Date() - new Date(d)) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

const ICON_MAP = {
  connection_request:  { icon:UserPlus,      color:"bg-blue-100 text-blue-600" },
  connection_accepted: { icon:UserPlus,      color:"bg-green-100 text-green-600" },
  post_like:           { icon:Heart,         color:"bg-red-100 text-red-500" },
  post_comment:        { icon:MessageCircle, color:"bg-violet-100 text-violet-600" },
  post_share:          { icon:Share2,        color:"bg-cyan-100 text-cyan-600" },
  job_application:     { icon:Briefcase,     color:"bg-orange-100 text-orange-600" },
  message:             { icon:MessageCircle, color:"bg-indigo-100 text-indigo-600" },
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState("all");

  const toArray = d => Array.isArray(d) ? d : Array.isArray(d?.notifications) ? d.notifications : Array.isArray(d?.data) ? d.data : [];

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      try {
        const url = filter === "unread" ? `/api/notifications/${user.uid}?unreadOnly=true` : `/api/notifications/${user.uid}`;
        const res  = await fetch(url);
        const data = await res.json();
        setNotifications(toArray(data));
      } catch { setNotifications([]); }
      finally { setLoading(false); }
    };
    load();
  }, [user, filter]);

  const markRead = async (id) => {
    await fetch(`/api/notifications/${id}/read`, { method:"PUT" }).catch(()=>{});
    setNotifications(p => p.map(n => n._id===id ? {...n, isRead:true} : n));
  };

  const markAllRead = async () => {
    await fetch(`/api/notifications/${user.uid}/read-all`, { method:"PUT" }).catch(()=>{});
    setNotifications(p => p.map(n => ({...n, isRead:true})));
  };

  const del = async (id) => {
    await fetch(`/api/notifications/${id}?userId=${user.uid}`, { method:"DELETE" }).catch(()=>{});
    setNotifications(p => p.filter(n => n._id !== id));
  };

  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <NavbarLayout>
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Notifications</h1>
            {unread > 0 && <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">{unread} unread</p>}
          </div>
          {unread > 0 && (
            <button onClick={markAllRead} className="ds-btn ds-btn-ghost text-sm gap-1.5 text-[var(--ds-brand)]">
              <Check className="w-4 h-4" /> Mark all read
            </button>
          )}
        </div>

        <div className="flex gap-1 p-1 bg-[var(--ds-surface-3)] rounded-xl mb-6">
          {[["all","All"],["unread","Unread"]].map(([id,label]) => (
            <button key={id} onClick={() => setFilter(id)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${filter===id ? "bg-[var(--ds-surface-1)] text-[var(--ds-brand)] shadow-sm" : "text-[var(--ds-text-secondary)]"}`}>
              {label}
              {id==="unread" && unread>0 && <span className="ml-1.5 text-[10px] bg-[var(--ds-brand)] text-white px-1.5 py-0.5 rounded-full">{unread}</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-2">
            {[...Array(5)].map((_,i) => (
              <div key={i} className="ds-card flex gap-4 animate-pulse">
                <div className="w-12 h-12 rounded-full ds-skeleton flex-shrink-0" />
                <div className="flex-1 space-y-2"><div className="h-3 ds-skeleton rounded w-3/4" /><div className="h-3 ds-skeleton rounded w-1/2" /></div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <div className="ds-card text-center py-16">
            <Bell className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">{filter==="unread" ? "No unread notifications" : "No notifications yet"}</p>
            <p className="text-sm text-[var(--ds-text-tertiary)]">When you get notifications, they'll show up here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const cfg  = ICON_MAP[n.type] || { icon:Bell, color:"bg-[var(--ds-surface-3)] text-[var(--ds-text-tertiary)]" };
              const Icon = cfg.icon;
              return (
                <div key={n._id} className={`ds-card flex gap-4 transition-all ${!n.isRead ? "border-l-4 border-[var(--ds-brand)] bg-[var(--ds-brand-muted)]/20" : ""}`}>
                  <div className="flex-shrink-0">
                    {n.actorAvatar
                      ? <img src={n.actorAvatar} alt="" className="w-11 h-11 rounded-full object-cover" />
                      : <div className={`w-11 h-11 rounded-full flex items-center justify-center ${cfg.color}`}><Icon className="w-5 h-5" /></div>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--ds-text-primary)] leading-snug">
                      {n.actorName && <span className="font-semibold">{n.actorName} </span>}
                      {n.message}
                    </p>
                    <p className="text-xs text-[var(--ds-text-tertiary)] mt-1">{timeAgo(n.createdAt)}</p>
                    {n.actionUrl && <Link href={n.actionUrl} className="text-xs text-[var(--ds-brand)] hover:underline mt-1 inline-block">View →</Link>}
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {!n.isRead && (
                      <button onClick={() => markRead(n._id)} className="p-1.5 rounded-lg text-[var(--ds-brand)] hover:bg-[var(--ds-brand-muted)] transition-colors"><Check className="w-4 h-4" /></button>
                    )}
                    <button onClick={() => del(n._id)} className="p-1.5 rounded-lg text-[var(--ds-text-tertiary)] hover:text-[var(--ds-danger)] hover:bg-red-50 dark:hover:bg-red-950 transition-colors"><Trash2 className="w-4 h-4" /></button>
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