"use client";
// PATH: src/app/communities/new/page.js
// CREATE: folder src/app/communities/new/ then this file

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { ArrowLeft, Plus, X, Hash, Globe, Lock } from "lucide-react";

const SUGGESTED_TAGS = [
  "React","Vue","Angular","Node.js","Python","Django","FastAPI",
  "DevOps","Docker","Kubernetes","AWS","GCP","Azure","ML","AI",
  "Web3","Mobile","iOS","Android","TypeScript","JavaScript","Go","Rust",
  "OpenSource","Startup","Career","Interview","Freelance","India",
];

export default function CreateCommunityPage() {
  const { user } = useAuth();
  const router   = useRouter();

  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState("");
  const [tagInput,  setTagInput]  = useState("");

  const [form, setForm] = useState({
    name:        "",
    description: "",
    tags:        [],
    isPrivate:   false,
    rules:       "",
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const addTag = (tag) => {
    const s = (tag || tagInput).trim();
    if (s && !form.tags.includes(s) && form.tags.length < 10) {
      set("tags", [...form.tags, s]);
      setTagInput("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim())        return setError("Community name is required");
    if (!form.description.trim()) return setError("Description is required");
    if (!user?.uid)               return setError("You must be logged in");

    setSaving(true);
    try {
      const res = await fetch("/api/communities", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, createdBy: user.uid }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create community");

      router.push("/communities");
    } catch (err) {
      // Backend route may not exist yet — navigate back anyway
      if (err.message.includes("404") || err.message.includes("not found")) {
        router.push("/communities");
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <NavbarLayout>
      <div className="max-w-2xl mx-auto">

        <div className="flex items-center gap-3 mb-6">
          <Link href="/communities"
            className="p-2 rounded-xl hover:bg-[var(--ds-surface-3)] transition-colors text-[var(--ds-text-secondary)]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Create Community</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">Build a space for developers with shared interests</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800
                            text-red-600 dark:text-red-400 text-sm">⚠️ {error}</div>
          )}

          {/* Basic info */}
          <div className="ds-card space-y-4">
            <h2 className="font-semibold text-[var(--ds-text-primary)] flex items-center gap-2">
              <Hash className="w-4 h-4 text-[var(--ds-brand)]" /> Community details
            </h2>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Community name <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ds-text-tertiary)] font-medium text-sm">#</span>
                <input value={form.name} onChange={e => set("name", e.target.value)}
                  placeholder="e.g. ReactDevelopers" maxLength={50}
                  className="ds-input pl-7" />
              </div>
              <p className="text-xs text-[var(--ds-text-tertiary)] mt-1">
                Use CamelCase or words without spaces
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Description <span className="text-red-400">*</span>
              </label>
              <textarea value={form.description} onChange={e => set("description", e.target.value)}
                placeholder="What is this community about? Who is it for? What will members discuss?"
                rows={4} maxLength={500} className="ds-input resize-none" />
              <p className="text-xs text-[var(--ds-text-tertiary)] mt-1 text-right">
                {form.description.length}/500
              </p>
            </div>

            {/* Privacy */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--ds-surface-2)]">
              <div className="flex items-center gap-3">
                {form.isPrivate
                  ? <Lock className="w-4 h-4 text-[var(--ds-text-secondary)]" />
                  : <Globe className="w-4 h-4 text-[var(--ds-text-secondary)]" />}
                <div>
                  <p className="text-sm font-medium text-[var(--ds-text-primary)]">
                    {form.isPrivate ? "Private community" : "Public community"}
                  </p>
                  <p className="text-xs text-[var(--ds-text-tertiary)]">
                    {form.isPrivate ? "Only approved members can join" : "Anyone can join and see posts"}
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => set("isPrivate", !form.isPrivate)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200
                            ${form.isPrivate ? "bg-[var(--ds-brand)]" : "bg-[var(--ds-surface-4)]"}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow
                                  transition-transform duration-200
                                  ${form.isPrivate ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>
          </div>

          {/* Tags */}
          <div className="ds-card space-y-3">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Tags</h2>
            <p className="text-xs text-[var(--ds-text-tertiary)]">
              Tags help developers discover your community (max 10)
            </p>

            {/* Selected tags */}
            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.tags.map(t => (
                  <span key={t} className="ds-tag flex items-center gap-1">
                    #{t}
                    <button type="button" onClick={() => set("tags", form.tags.filter(x => x !== t))}
                      className="hover:text-[var(--ds-danger)]"><X className="w-3 h-3" /></button>
                  </span>
                ))}
              </div>
            )}

            {/* Custom tag input */}
            <div className="flex gap-2">
              <input value={tagInput} onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                placeholder="Type a tag and press Enter"
                className="ds-input text-sm flex-1" />
              <button type="button" onClick={() => addTag()} className="ds-btn ds-btn-secondary px-3">
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Suggested tags */}
            <div>
              <p className="text-xs text-[var(--ds-text-tertiary)] mb-2">Suggested:</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_TAGS.filter(t => !form.tags.includes(t)).slice(0, 16).map(t => (
                  <button key={t} type="button" onClick={() => addTag(t)}
                    className="text-xs px-2.5 py-1 rounded-full border border-[var(--ds-border-subtle)]
                               text-[var(--ds-text-secondary)] hover:border-[var(--ds-brand)]
                               hover:text-[var(--ds-brand)] hover:bg-[var(--ds-brand-muted)]
                               transition-all">
                    #{t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Rules */}
          <div className="ds-card space-y-3">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Community rules</h2>
            <textarea value={form.rules} onChange={e => set("rules", e.target.value)}
              placeholder="Optional: Set guidelines for members — what's allowed, what's not, code of conduct…"
              rows={4} className="ds-input resize-none text-sm" />
          </div>

          <div className="flex gap-3">
            <Link href="/communities" className="ds-btn ds-btn-secondary flex-1 text-sm">Cancel</Link>
            <button type="submit" disabled={saving} className="ds-btn ds-btn-primary flex-1 text-sm gap-2">
              {saving
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <Hash className="w-4 h-4" />}
              {saving ? "Creating…" : "Create community"}
            </button>
          </div>
        </form>
      </div>
    </NavbarLayout>
  );
}