"use client";
// PATH: src/app/analytics/page.js
// CREATE: folder src/app/analytics/ then this file
// Install recharts first: npm install recharts

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart,
} from "recharts";
import {
  Eye, Users, Heart, MessageSquare,
  TrendingUp, TrendingDown, Briefcase, Star,
} from "lucide-react";

// ── Generate mock data (replace with real API calls later) ────────────────────
function generateWeeklyData() {
  const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  return days.map(day => ({
    day,
    views:       Math.floor(Math.random() * 50 + 10),
    connections: Math.floor(Math.random() * 10 + 1),
    likes:       Math.floor(Math.random() * 30 + 5),
  }));
}

function generateMonthlyData() {
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return months.slice(0, new Date().getMonth() + 1).map(month => ({
    month,
    views:       Math.floor(Math.random() * 200 + 50),
    followers:   Math.floor(Math.random() * 50 + 10),
    posts:       Math.floor(Math.random() * 20 + 2),
    engagement:  Math.floor(Math.random() * 100 + 20),
  }));
}

// ── Stat card ──────────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, change, color }) {
  const isPositive = change >= 0;
  return (
    <div className="ds-card flex items-start justify-between gap-4">
      <div>
        <p className="text-sm text-[var(--ds-text-tertiary)] mb-1">{label}</p>
        <p className="text-2xl font-bold text-[var(--ds-text-primary)]">
          {typeof value === "number" ? value.toLocaleString() : value}
        </p>
        <div className={`flex items-center gap-1 mt-1 text-xs font-medium
                        ${isPositive ? "text-[var(--ds-success)]" : "text-[var(--ds-danger)]"}`}>
          {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {Math.abs(change)}% vs last week
        </div>
      </div>
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0`}
        style={{ background: color + "20" }}>
        <Icon className="w-5 h-5" style={{ color }} />
      </div>
    </div>
  );
}

// ── Custom tooltip for charts ──────────────────────────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="ds-card p-3 text-xs shadow-xl">
      <p className="font-semibold text-[var(--ds-text-primary)] mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: <span className="font-medium">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [profile,      setProfile]      = useState(null);
  const [weeklyData,   setWeeklyData]   = useState([]);
  const [monthlyData,  setMonthlyData]  = useState([]);
  const [posts,        setPosts]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [period,       setPeriod]       = useState("weekly");

  useEffect(() => {
    if (!user?.uid) return;
    const load = async () => {
      try {
        // Fetch real profile data
        const [profileRes, postsRes] = await Promise.allSettled([
          fetch(`/api/users/${user.uid}`).then(r => r.ok ? r.json() : null),
          fetch(`/api/posts?userId=${user.uid}`).then(r => r.ok ? r.json() : []),
        ]);

        if (profileRes.status === "fulfilled" && profileRes.value) {
          setProfile(profileRes.value);
        }
        if (postsRes.status === "fulfilled") {
          const data = postsRes.value;
          const arr = Array.isArray(data) ? data : Array.isArray(data?.posts) ? data.posts : [];
          setPosts(arr);
        }
      } catch (e) { console.error(e); }

      // Generate chart data (mock — replace with real analytics API later)
      setWeeklyData(generateWeeklyData());
      setMonthlyData(generateMonthlyData());
      setLoading(false);
    };
    load();
  }, [user?.uid]);

  if (loading) {
    return (
      <NavbarLayout>
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="ds-card animate-pulse h-24 ds-skeleton" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="ds-card animate-pulse h-64 ds-skeleton" />
            ))}
          </div>
        </div>
      </NavbarLayout>
    );
  }

  const totalLikes = posts.reduce((sum, p) => sum + (p.likes?.length || 0), 0);
  const totalComments = posts.reduce((sum, p) => sum + (p.comments?.length || 0), 0);
  const chartData = period === "weekly" ? weeklyData : monthlyData;
  const xKey = period === "weekly" ? "day" : "month";

  return (
    <NavbarLayout wide>
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Analytics</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">
              Your profile and content performance
            </p>
          </div>
          {/* Period toggle */}
          <div className="flex gap-1 p-1 bg-[var(--ds-surface-3)] rounded-xl">
            {[["weekly","Weekly"],["monthly","Monthly"]].map(([id, label]) => (
              <button key={id} onClick={() => setPeriod(id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all
                            ${period === id
                              ? "bg-[var(--ds-surface-1)] text-[var(--ds-brand)] shadow-sm"
                              : "text-[var(--ds-text-secondary)]"}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard
            icon={Eye} label="Profile Views"
            value={profile?.profileViews || 0}
            change={+12} color="#7c3aed"
          />
          <StatCard
            icon={Users} label="Followers"
            value={profile?.followers?.length || 0}
            change={+8} color="#06b6d4"
          />
          <StatCard
            icon={Heart} label="Post Likes"
            value={totalLikes}
            change={+23} color="#ef4444"
          />
          <StatCard
            icon={MessageSquare} label="Comments"
            value={totalComments}
            change={+5} color="#10b981"
          />
        </div>

        {/* Charts row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">

          {/* Profile views chart */}
          <div className="ds-card">
            <h3 className="font-semibold text-[var(--ds-text-primary)] mb-4 flex items-center gap-2">
              <Eye className="w-4 h-4 text-[var(--ds-brand)]" /> Profile Views
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c3aed" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ds-border-subtle)" />
                <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--ds-text-tertiary)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--ds-text-tertiary)" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="views" name="Views" stroke="#7c3aed" strokeWidth={2} fill="url(#viewsGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Engagement chart */}
          <div className="ds-card">
            <h3 className="font-semibold text-[var(--ds-text-primary)] mb-4 flex items-center gap-2">
              <Heart className="w-4 h-4 text-red-500" /> Engagement
            </h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--ds-border-subtle)" />
                <XAxis dataKey={xKey} tick={{ fontSize: 11, fill: "var(--ds-text-tertiary)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "var(--ds-text-tertiary)" }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="likes" name="Likes" fill="#ef444480" radius={[4,4,0,0]} />
                <Bar dataKey="connections" name="Connections" fill="#7c3aed80" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Followers growth */}
        <div className="ds-card mb-4">
          <h3 className="font-semibold text-[var(--ds-text-primary)] mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[var(--ds-success)]" /> Follower Growth
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--ds-border-subtle)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--ds-text-tertiary)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--ds-text-tertiary)" }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="followers" name="Followers" stroke="#10b981" strokeWidth={2.5} dot={{ fill: "#10b981", r: 3 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Top posts */}
        <div className="ds-card">
          <h3 className="font-semibold text-[var(--ds-text-primary)] mb-4 flex items-center gap-2">
            <Star className="w-4 h-4 text-[var(--ds-warning)]" /> Top Posts
          </h3>
          {posts.length === 0 ? (
            <p className="text-sm text-[var(--ds-text-tertiary)] text-center py-8">
              No posts yet. Create your first post to see analytics here.
            </p>
          ) : (
            <div className="space-y-3">
              {posts.slice(0, 5).map((post, i) => (
                <div key={post._id}
                  className="flex items-center gap-4 p-3 rounded-xl bg-[var(--ds-surface-2)]">
                  <span className="text-lg font-bold text-[var(--ds-text-tertiary)] w-6 flex-shrink-0">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--ds-text-primary)] truncate">
                      {post.content?.slice(0, 80) || "No content"}
                    </p>
                    <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">
                      {new Date(post.createdAt).toLocaleDateString("en-US", { month:"short", day:"numeric" })}
                    </p>
                  </div>
                  <div className="flex gap-4 text-xs text-[var(--ds-text-secondary)] flex-shrink-0">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-red-400" />
                      {post.likes?.length || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5 text-[var(--ds-brand)]" />
                      {post.comments?.length || 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </NavbarLayout>
  );
}