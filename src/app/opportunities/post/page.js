"use client";
// PATH: src/app/opportunities/post/page.js
// CREATE: folder src/app/opportunities/post/ then this file

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { ArrowLeft, Plus, X, Briefcase } from "lucide-react";

export default function PostJobPage() {
  const { user } = useAuth();
  const router   = useRouter();

  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");
  const [skillInput, setSkillInput] = useState("");
  const [reqInput,   setReqInput]   = useState("");

  const [form, setForm] = useState({
    title:          "",
    company:        "",
    location:       "",
    locationType:   "remote",
    employmentType: "full-time",
    description:    "",
    requirements:   [],
    responsibilities: [],
    skills:         [],
    salary: { min: "", max: "", currency: "USD" },
    experience: { min: "", max: "" },
    deadline: "",
    status: "active",
  });

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !form.skills.includes(s)) {
      set("skills", [...form.skills, s]);
      setSkillInput("");
    }
  };

  const addReq = () => {
    const s = reqInput.trim();
    if (s) {
      set("requirements", [...form.requirements, s]);
      setReqInput("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.title.trim())       return setError("Job title is required");
    if (!form.company.trim())     return setError("Company name is required");
    if (!form.location.trim())    return setError("Location is required");
    if (!form.description.trim()) return setError("Job description is required");
    if (!user?.uid)               return setError("You must be logged in to post a job");

    setSaving(true);
    try {
      const res = await fetch("/api/jobs", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          postedBy: user.uid,
          salary: {
            min:      form.salary.min      ? Number(form.salary.min)      : undefined,
            max:      form.salary.max      ? Number(form.salary.max)      : undefined,
            currency: form.salary.currency,
          },
          experience: {
            min: form.experience.min ? Number(form.experience.min) : undefined,
            max: form.experience.max ? Number(form.experience.max) : undefined,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to post job");

      router.push("/opportunities");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <NavbarLayout>
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link href="/opportunities"
            className="p-2 rounded-xl hover:bg-[var(--ds-surface-3)] transition-colors text-[var(--ds-text-secondary)]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Post a Job</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">
              Reach thousands of developers on DevSync
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950
                            border border-red-200 dark:border-red-800
                            text-red-600 dark:text-red-400 text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Basic info */}
          <div className="ds-card space-y-4">
            <h2 className="font-semibold text-[var(--ds-text-primary)] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[var(--ds-brand)]" /> Job details
            </h2>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Job title <span className="text-red-400">*</span>
              </label>
              <input value={form.title} onChange={e => set("title", e.target.value)}
                placeholder="e.g. Senior React Developer" className="ds-input" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                  Company <span className="text-red-400">*</span>
                </label>
                <input value={form.company} onChange={e => set("company", e.target.value)}
                  placeholder="e.g. Google" className="ds-input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                  Location <span className="text-red-400">*</span>
                </label>
                <input value={form.location} onChange={e => set("location", e.target.value)}
                  placeholder="e.g. Bangalore, India" className="ds-input" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                  Work type
                </label>
                <select value={form.locationType} onChange={e => set("locationType", e.target.value)}
                  className="ds-input">
                  <option value="remote">Remote</option>
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                  Employment type <span className="text-red-400">*</span>
                </label>
                <select value={form.employmentType} onChange={e => set("employmentType", e.target.value)}
                  className="ds-input">
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                  <option value="temporary">Temporary</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Job description <span className="text-red-400">*</span>
              </label>
              <textarea value={form.description} onChange={e => set("description", e.target.value)}
                placeholder="Describe the role, team, and what the person will work on…"
                rows={6} className="ds-input resize-none" />
            </div>
          </div>

          {/* Salary & Experience */}
          <div className="ds-card space-y-4">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Salary & Experience</h2>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">Currency</label>
                <select value={form.salary.currency}
                  onChange={e => set("salary", { ...form.salary, currency: e.target.value })}
                  className="ds-input">
                  <option value="USD">USD</option>
                  <option value="INR">INR</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">Min salary</label>
                <input type="number" value={form.salary.min}
                  onChange={e => set("salary", { ...form.salary, min: e.target.value })}
                  placeholder="e.g. 50000" className="ds-input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">Max salary</label>
                <input type="number" value={form.salary.max}
                  onChange={e => set("salary", { ...form.salary, max: e.target.value })}
                  placeholder="e.g. 80000" className="ds-input" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">Min experience (years)</label>
                <input type="number" value={form.experience.min}
                  onChange={e => set("experience", { ...form.experience, min: e.target.value })}
                  placeholder="e.g. 2" className="ds-input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">Max experience (years)</label>
                <input type="number" value={form.experience.max}
                  onChange={e => set("experience", { ...form.experience, max: e.target.value })}
                  placeholder="e.g. 5" className="ds-input" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">Application deadline</label>
              <input type="date" value={form.deadline}
                onChange={e => set("deadline", e.target.value)}
                className="ds-input" />
            </div>
          </div>

          {/* Skills */}
          <div className="ds-card space-y-3">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Required skills</h2>
            <div className="flex flex-wrap gap-2 min-h-8">
              {form.skills.map(s => (
                <span key={s} className="ds-tag flex items-center gap-1">
                  {s}
                  <button type="button" onClick={() => set("skills", form.skills.filter(x => x !== s))}
                    className="hover:text-[var(--ds-danger)] transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addSkill(); } }}
                placeholder="Add skill (press Enter)" className="ds-input text-sm flex-1" />
              <button type="button" onClick={addSkill} className="ds-btn ds-btn-secondary text-sm px-3">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Requirements */}
          <div className="ds-card space-y-3">
            <h2 className="font-semibold text-[var(--ds-text-primary)]">Requirements</h2>
            <ul className="space-y-2">
              {form.requirements.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-[var(--ds-text-secondary)]">
                  <span className="text-[var(--ds-brand)] mt-0.5">•</span>
                  <span className="flex-1">{r}</span>
                  <button type="button"
                    onClick={() => set("requirements", form.requirements.filter((_, j) => j !== i))}
                    className="text-[var(--ds-text-tertiary)] hover:text-[var(--ds-danger)] flex-shrink-0">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input value={reqInput} onChange={e => setReqInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addReq(); } }}
                placeholder="Add requirement (press Enter)" className="ds-input text-sm flex-1" />
              <button type="button" onClick={addReq} className="ds-btn ds-btn-secondary text-sm px-3">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <Link href="/opportunities" className="ds-btn ds-btn-secondary flex-1 text-sm">
              Cancel
            </Link>
            <button type="submit" disabled={saving}
              className="ds-btn ds-btn-primary flex-1 text-sm gap-2">
              {saving
                ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <Briefcase className="w-4 h-4" />}
              {saving ? "Posting…" : "Post job"}
            </button>
          </div>
        </form>
      </div>
    </NavbarLayout>
  );
}