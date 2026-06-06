"use client";
// PATH: src/app/projects/new/page.js
// CREATE: folder src/app/projects/new/ then this file

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { ArrowLeft, Plus, X, FolderKanban, Github, Globe } from "lucide-react";

export default function NewProjectPage() {
  const { user } = useAuth();
  const router   = useRouter();

  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState("");
  const [techInput,  setTechInput]  = useState("");
  const [tagInput,   setTagInput]   = useState("");

  const [form, setForm] = useState({
    title:               "",
    description:         "",
    longDescription:     "",
    githubUrl:           "",
    liveUrl:             "",
    techStack:           [],
    tags:                [],
    openToCollaborate:   false,
    status:              "active",
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const addTech = () => {
    const s = techInput.trim();
    if (s && !form.techStack.includes(s)) { set("techStack", [...form.techStack, s]); setTechInput(""); }
  };

  const addTag = () => {
    const s = tagInput.trim();
    if (s && !form.tags.includes(s)) { set("tags", [...form.tags, s]); setTagInput(""); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim())       return setError("Project title is required");
    if (!form.description.trim()) return setError("Short description is required");
    if (!user?.uid)               return setError("You must be logged in");

    setSaving(true);
    try {
      const res = await fetch("/api/projects", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, authorUid: user.uid }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to create project");

      router.push("/projects");
    } catch (err) {
      // If /api/projects doesn't exist yet, still navigate back
      if (err.message.includes("404") || err.message.includes("not found")) {
        router.push("/projects");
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
          <Link href="/projects"
            className="p-2 rounded-xl hover:bg-[var(--ds-surface-3)] transition-colors text-[var(--ds-text-secondary)]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">New Project</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">Showcase your work to the DevSync community</p>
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
              <FolderKanban className="w-4 h-4 text-[var(--ds-brand)]" /> Project info
            </h2>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Project name <span className="text-red-400">*</span>
              </label>
              <input value={form.title} onChange={e => set("title", e.target.value)}
                placeholder="e.g. AI Resume Builder" className="ds-input" />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Short description <span className="text-red-400">*</span>
              </label>
              <input value={form.description} onChange={e => set("description", e.target.value)}
                placeholder="One-line summary shown in cards (max 150 chars)" maxLength={150}
                className="ds-input" />
              <p className="text-xs text-[var(--ds-text-tertiary)] mt-1 text-right">
                {form.description.length}/150
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Full description
              </label>
              <textarea value={form.longDescription} onChange={e => set("longDescription", e.target.value)}
                placeholder="Tell the community more about your project — what it does, why you built it, what you learned…"
                rows={5} className="ds-input resize-none" />
            </div>
          </div>

          {/* Links */}
          <div className="ds-card space-y-4">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Links</h2>
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5 flex items-center gap-1.5">
                <Github className="w-4 h-4" /> GitHub repository
              </label>
              <input value={form.githubUrl} onChange={e => set("githubUrl", e.target.value)}
                placeholder="https://github.com/username/repo" className="ds-input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5 flex items-center gap-1.5">
                <Globe className="w-4 h-4" /> Live demo URL
              </label>
              <input value={form.liveUrl} onChange={e => set("liveUrl", e.target.value)}
                placeholder="https://yourproject.com" className="ds-input" />
            </div>
          </div>

          {/* Tech stack */}
          <div className="ds-card space-y-3">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Tech stack</h2>
            <div className="flex flex-wrap gap-2 min-h-8">
              {form.techStack.map(t => (
                <span key={t} className="ds-tag flex items-center gap-1">
                  {t}
                  <button type="button" onClick={() => set("techStack", form.techStack.filter(x => x !== t))}
                    className="hover:text-[var(--ds-danger)]"><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={techInput} onChange={e => setTechInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTech(); } }}
                placeholder="Add technology (press Enter)" className="ds-input text-sm flex-1" />
              <button type="button" onClick={addTech} className="ds-btn ds-btn-secondary px-3">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tags */}
          <div className="ds-card space-y-3">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Tags</h2>
            <div className="flex flex-wrap gap-2 min-h-8">
              {form.tags.map(t => (
                <span key={t} className="ds-tag flex items-center gap-1">
                  #{t}
                  <button type="button" onClick={() => set("tags", form.tags.filter(x => x !== t))}
                    className="hover:text-[var(--ds-danger)]"><X className="w-3 h-3" /></button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={tagInput} onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
                placeholder="Add tag (press Enter) — e.g. opensource, ai, mobile"
                className="ds-input text-sm flex-1" />
              <button type="button" onClick={addTag} className="ds-btn ds-btn-secondary px-3">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Collaborate toggle */}
          <div className="ds-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-[var(--ds-text-primary)] text-sm">Open to collaborators</p>
                <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">
                  Show a badge that you're looking for contributors or collaborators
                </p>
              </div>
              <button type="button" onClick={() => set("openToCollaborate", !form.openToCollaborate)}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200
                            ${form.openToCollaborate ? "bg-[var(--ds-brand)]" : "bg-[var(--ds-surface-4)]"}`}>
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow
                                  transition-transform duration-200
                                  ${form.openToCollaborate ? "translate-x-5" : "translate-x-0"}`} />
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <Link href="/projects" className="ds-btn ds-btn-secondary flex-1 text-sm">Cancel</Link>
            <button type="submit" disabled={saving} className="ds-btn ds-btn-primary flex-1 text-sm gap-2">
              {saving
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <FolderKanban className="w-4 h-4" />}
              {saving ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </NavbarLayout>
  );
}