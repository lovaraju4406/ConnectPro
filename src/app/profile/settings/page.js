"use client";
// PATH: src/app/profile/settings/page.js — REPLACE entire file

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import { useTheme } from "@/context/ThemeContext";
import {
  Save, LogOut, User, Shield, Palette, Moon, Sun,
  Briefcase, Bell, Eye, EyeOff, Camera, Upload,
  Github, Globe, Twitter, Linkedin, MapPin,
  Plus, X, ChevronRight, Check, AlertCircle,
  Lock, Mail, Phone, Languages, DollarSign,
} from "lucide-react";

// ── Pill skill tag input ───────────────────────────────────────────────────────
function TagInput({ tags, onAdd, onRemove, placeholder, maxTags = 50 }) {
  const [input, setInput] = useState("");
  const add = () => {
    const v = input.trim();
    if (v && !tags.includes(v) && tags.length < maxTags) { onAdd(v); setInput(""); }
  };
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2 min-h-8">
        {tags.map(t => (
          <span key={t} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium
                                   bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]
                                   border border-[var(--ds-brand)]/20 group">
            {t}
            <button onClick={() => onRemove(t)} type="button"
              className="opacity-60 hover:opacity-100 transition-opacity">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        {tags.length === 0 && <span className="text-xs text-[var(--ds-text-tertiary)] self-center italic">None added yet</span>}
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder={placeholder} className="ds-input text-sm flex-1" />
        <button onClick={add} type="button" className="ds-btn ds-btn-secondary px-3 text-sm">
          <Plus className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Toggle switch ──────────────────────────────────────────────────────────────
function Toggle({ value, onChange }) {
  return (
    <button onClick={onChange} type="button"
      className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex-shrink-0
                  ${value ? "bg-[var(--ds-brand)]" : "bg-[var(--ds-surface-4, #e2e8f0)]"}`}>
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow
                        transition-transform duration-200
                        ${value ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

// ── Section wrapper ────────────────────────────────────────────────────────────
function Section({ title, desc, icon: Icon, children, id }) {
  return (
    <div id={id} className="ds-card space-y-5">
      <div className="pb-3 border-b border-[var(--ds-border-subtle)]">
        <h2 className="font-semibold text-[var(--ds-text-primary)] flex items-center gap-2">
          <Icon className="w-4 h-4 text-[var(--ds-brand)]" />
          {title}
        </h2>
        {desc && <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

// ── Field ──────────────────────────────────────────────────────────────────────
function Field({ label, hint, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">{label}</label>
      {children}
      {hint && <p className="text-xs text-[var(--ds-text-tertiary)] mt-1">{hint}</p>}
    </div>
  );
}

// ── Sidebar nav tabs ───────────────────────────────────────────────────────────
const SECTIONS = [
  { id: "profile",      label: "Profile",          icon: User },
  { id: "career",       label: "Career & Job Prefs",icon: Briefcase },
  { id: "skills",       label: "Skills & Tech",     icon: ChevronRight },
  { id: "links",        label: "Social Links",       icon: Globe },
  { id: "appearance",   label: "Appearance",         icon: Palette },
  { id: "notifications",label: "Notifications",      icon: Bell },
  { id: "privacy",      label: "Privacy",            icon: Shield },
  { id: "account",      label: "Account",            icon: Lock },
];

export default function SettingsPage() {
  const { user, logout }        = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const router                  = useRouter();
  const fileRef                 = useRef(null);

  const [activeSection, setActiveSection] = useState("profile");
  const [saving,        setSaving]        = useState(false);
  const [saved,         setSaved]         = useState(false);
  const [saveError,     setSaveError]     = useState("");
  const [uploadingImg,  setUploadingImg]  = useState(false);

  const [form, setForm] = useState({
    // Basic profile
    name:           "",
    headline:       "",
    bio:            "",
    location:       "",
    profilePicture: "",
    phone:          "",
    website:        "",
    languages:      [],

    // Career preferences
    isOpenToWork:    false,
    jobTypes:        [],          // full-time, part-time, contract, internship
    preferredRoles:  [],          // e.g. "Frontend Developer"
    preferredLocations: [],
    remotePreference: "hybrid",   // remote, onsite, hybrid, any
    salaryMin:       "",
    salaryCurrency:  "INR",
    experienceYears: "",
    noticePeriod:    "",          // immediate, 15 days, 30 days, etc.
    currentlyEmployed: false,

    // Skills
    skills:          [],
    techStack:       [],

    // Social links
    githubUrl:    "",
    linkedinUrl:  "",
    twitterUrl:   "",
    portfolioUrl: "",

    // Notifications
    notif_connections:   true,
    notif_messages:      true,
    notif_jobAlerts:     true,
    notif_profileViews:  false,
    notif_weeklyDigest:  true,
    notif_emailAlerts:   true,

    // Privacy
    profileVisibility:   "public",   // public, connections, private
    showEmail:           false,
    showPhone:           false,
    showProfileViews:    true,
    allowConnectionReqs: true,
    showOnlineStatus:    true,
  });

  useEffect(() => {
    if (!user) { router.push("/auth/login"); return; }
    fetch(`/api/users/${user.uid}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        if (!d) return;
        setForm(prev => ({
          ...prev,
          name:           d.name            || "",
          headline:       d.headline        || "",
          bio:            d.bio             || "",
          location:       d.location        || "",
          profilePicture: d.profilePicture  || "",
          phone:          d.phone           || "",
          website:        d.website         || "",
          languages:      d.languages       || [],
          isOpenToWork:   d.isOpenToWork    || false,
          jobTypes:       d.jobTypes        || [],
          preferredRoles: d.preferredRoles  || [],
          preferredLocations: d.preferredLocations || [],
          remotePreference: d.remotePreference || "hybrid",
          salaryMin:      d.salaryMin       || "",
          salaryCurrency: d.salaryCurrency  || "INR",
          experienceYears:d.experienceYears || "",
          noticePeriod:   d.noticePeriod    || "",
          currentlyEmployed: d.currentlyEmployed || false,
          skills:         d.skills          || [],
          techStack:      d.techStack       || [],
          githubUrl:      d.githubUrl       || "",
          linkedinUrl:    d.linkedinUrl     || "",
          twitterUrl:     d.twitterUrl      || "",
          portfolioUrl:   d.portfolioUrl    || "",
        }));
      })
      .catch(() => {});
  }, [user]);

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const toggleArray = (key, val) => {
    setForm(p => ({
      ...p,
      [key]: p[key].includes(val) ? p[key].filter(x => x !== val) : [...p[key], val],
    }));
  };

  // ── Profile picture upload ─────────────────────────────────────────────────
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setSaveError("Image must be under 5MB"); return; }
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("profilePicture", file);
      const res  = await fetch("/api/upload/profile-picture", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) set("profilePicture", data.url);
      else setSaveError("Upload failed. Check Cloudinary config.");
    } catch { setSaveError("Upload failed."); }
    finally { setUploadingImg(false); }
  };

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    setSaveError("");
    try {
      const res = await fetch(`/api/users/${user.uid}`, {
        method:  "PUT",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(form),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      } else {
        const d = await res.json();
        setSaveError(d.message || "Failed to save");
      }
    } catch { setSaveError("Network error. Try again."); }
    finally { setSaving(false); }
  };

  if (!user) return null;

  const initials = form.name
    ? form.name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  // ── Pill select group ──────────────────────────────────────────────────────
  const PillGroup = ({ options, selected, onToggle }) => (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <button key={o.value} type="button" onClick={() => onToggle(o.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all
                      ${selected.includes(o.value)
                        ? "bg-[var(--ds-brand)] text-white border-[var(--ds-brand)]"
                        : "border-[var(--ds-border-subtle)] text-[var(--ds-text-secondary)] hover:border-[var(--ds-brand)] hover:text-[var(--ds-brand)]"}`}>
          {selected.includes(o.value) && <Check className="w-3 h-3 inline mr-1" />}
          {o.label}
        </button>
      ))}
    </div>
  );

  return (
    <NavbarLayout>
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Account Settings</h1>
          <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">
            Manage your profile, career preferences, and account
          </p>
        </div>

        <div className="flex gap-6 items-start">

          {/* ── Left sidebar nav ── */}
          <aside className="hidden md:flex flex-col gap-0.5 w-52 flex-shrink-0 sticky top-20">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => {
                setActiveSection(id);
                document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium
                            text-left transition-all
                            ${activeSection === id
                              ? "bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]"
                              : "text-[var(--ds-text-secondary)] hover:bg-[var(--ds-surface-3)] hover:text-[var(--ds-text-primary)]"}`}>
                <Icon className="w-4 h-4 flex-shrink-0" />
                {label}
              </button>
            ))}

            {/* Save button in sidebar */}
            <div className="mt-4 pt-4 border-t border-[var(--ds-border-subtle)]">
              <button onClick={handleSave} disabled={saving}
                className="ds-btn ds-btn-primary w-full text-sm gap-2">
                {saving
                  ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {saved ? "Saved!" : saving ? "Saving…" : "Save all"}
              </button>
              {saveError && (
                <p className="text-xs text-[var(--ds-danger)] mt-2 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {saveError}
                </p>
              )}
            </div>
          </aside>

          {/* ── Main content ── */}
          <div className="flex-1 space-y-6 min-w-0">

            {/* ── 1. Profile ── */}
            <Section id="profile" title="Profile" desc="Your public profile information" icon={User}>

              {/* Avatar */}
              <div className="flex items-center gap-5">
                <div className="relative flex-shrink-0">
                  {form.profilePicture ? (
                    <img src={form.profilePicture} alt={form.name}
                      className="w-20 h-20 rounded-2xl object-cover border-2 border-[var(--ds-border-subtle)]" />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-bold
                                    border-2 border-[var(--ds-border-subtle)]"
                      style={{ background: "var(--ds-brand-muted)", color: "var(--ds-brand)" }}>
                      {initials}
                    </div>
                  )}
                  <button onClick={() => fileRef.current?.click()} disabled={uploadingImg}
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full flex items-center justify-center
                               bg-[var(--ds-brand)] text-white shadow-md hover:opacity-90 transition-opacity
                               border-2 border-[var(--ds-surface-1)]">
                    {uploadingImg
                      ? <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      : <Camera className="w-3 h-3" />}
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </div>
                <div>
                  <p className="text-sm font-medium text-[var(--ds-text-primary)]">Profile photo</p>
                  <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">JPG or PNG, max 5MB</p>
                  <button onClick={() => fileRef.current?.click()}
                    className="ds-btn ds-btn-secondary text-xs px-3 py-1.5 mt-2 gap-1.5">
                    <Upload className="w-3.5 h-3.5" /> Upload photo
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Full name">
                  <input value={form.name} onChange={e => set("name", e.target.value)}
                    placeholder="Lovaraju Dungala" className="ds-input text-sm" />
                </Field>
                <Field label="Location">
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
                    <input value={form.location} onChange={e => set("location", e.target.value)}
                      placeholder="Vijayawada, Andhra Pradesh" className="ds-input pl-9 text-sm" />
                  </div>
                </Field>
              </div>

              <Field label="Professional headline" hint="This appears below your name everywhere on DevSync">
                <input value={form.headline} onChange={e => set("headline", e.target.value)}
                  placeholder="Full Stack Developer · Open to work" maxLength={120} className="ds-input text-sm" />
                <p className="text-xs text-[var(--ds-text-tertiary)] mt-1 text-right">{form.headline.length}/120</p>
              </Field>

              <Field label="About / Bio" hint="Tell the community about yourself, your journey, and what you're looking for">
                <textarea value={form.bio} onChange={e => set("bio", e.target.value)}
                  placeholder="I'm a full stack developer with 3+ years of experience…"
                  rows={5} maxLength={1000} className="ds-input resize-none text-sm" />
                <p className="text-xs text-[var(--ds-text-tertiary)] mt-1 text-right">{form.bio.length}/1000</p>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Phone number" hint="Not shown publicly by default">
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
                    <input value={form.phone} onChange={e => set("phone", e.target.value)}
                      placeholder="+91 98765 43210" className="ds-input pl-9 text-sm" />
                  </div>
                </Field>
                <Field label="Personal website">
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
                    <input value={form.website} onChange={e => set("website", e.target.value)}
                      placeholder="https://yoursite.com" className="ds-input pl-9 text-sm" />
                  </div>
                </Field>
              </div>

              <Field label="Languages">
                <TagInput tags={form.languages} onAdd={v => set("languages", [...form.languages, v])}
                  onRemove={v => set("languages", form.languages.filter(x => x !== v))}
                  placeholder="e.g. English, Telugu, Hindi" maxTags={10} />
              </Field>
            </Section>

            {/* ── 2. Career & Job Preferences ── */}
            <Section id="career" title="Career & Job Preferences" icon={Briefcase}
              desc="These preferences help recruiters find you for the right opportunities">

              {/* Open to work toggle — prominent */}
              <div className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all
                              ${form.isOpenToWork
                                ? "border-green-400 bg-green-50 dark:bg-green-950/30"
                                : "border-[var(--ds-border-subtle)] bg-[var(--ds-surface-2)]"}`}>
                <div>
                  <p className="font-semibold text-[var(--ds-text-primary)] text-sm">Open to work</p>
                  <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">
                    Shows a green "Open to work" banner on your profile photo
                  </p>
                </div>
                <Toggle value={form.isOpenToWork} onChange={() => set("isOpenToWork", !form.isOpenToWork)} />
              </div>

              <Field label="Currently employed">
                <div className="flex items-center gap-3">
                  <Toggle value={form.currentlyEmployed} onChange={() => set("currentlyEmployed", !form.currentlyEmployed)} />
                  <span className="text-sm text-[var(--ds-text-secondary)]">
                    {form.currentlyEmployed ? "Yes, currently working" : "Not currently employed"}
                  </span>
                </div>
              </Field>

              <Field label="Job types I'm interested in">
                <PillGroup
                  options={[
                    { value:"full-time",  label:"Full-time" },
                    { value:"part-time",  label:"Part-time" },
                    { value:"contract",   label:"Contract" },
                    { value:"internship", label:"Internship" },
                    { value:"freelance",  label:"Freelance" },
                  ]}
                  selected={form.jobTypes}
                  onToggle={v => toggleArray("jobTypes", v)}
                />
              </Field>

              <Field label="Work location preference">
                <div className="flex gap-2 flex-wrap">
                  {[
                    { value:"remote",  label:"🌍 Remote" },
                    { value:"onsite",  label:"🏢 On-site" },
                    { value:"hybrid",  label:"🔀 Hybrid" },
                    { value:"any",     label:"✅ Any" },
                  ].map(o => (
                    <button key={o.value} type="button" onClick={() => set("remotePreference", o.value)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium border-2 transition-all
                                  ${form.remotePreference === o.value
                                    ? "border-[var(--ds-brand)] bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]"
                                    : "border-[var(--ds-border-subtle)] text-[var(--ds-text-secondary)] hover:border-[var(--ds-brand)]"}`}>
                      {o.label}
                    </button>
                  ))}
                </div>
              </Field>

              <Field label="Preferred job roles">
                <TagInput tags={form.preferredRoles}
                  onAdd={v => set("preferredRoles", [...form.preferredRoles, v])}
                  onRemove={v => set("preferredRoles", form.preferredRoles.filter(x => x !== v))}
                  placeholder="e.g. Frontend Developer, Full Stack Engineer"
                  maxTags={10} />
              </Field>

              <Field label="Preferred locations">
                <TagInput tags={form.preferredLocations}
                  onAdd={v => set("preferredLocations", [...form.preferredLocations, v])}
                  onRemove={v => set("preferredLocations", form.preferredLocations.filter(x => x !== v))}
                  placeholder="e.g. Bangalore, Hyderabad, Remote"
                  maxTags={10} />
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Field label="Expected salary (min)">
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
                    <input type="number" value={form.salaryMin} onChange={e => set("salaryMin", e.target.value)}
                      placeholder="e.g. 800000" className="ds-input pl-9 text-sm" />
                  </div>
                </Field>
                <Field label="Currency">
                  <select value={form.salaryCurrency} onChange={e => set("salaryCurrency", e.target.value)}
                    className="ds-input text-sm">
                    <option value="INR">INR ₹</option>
                    <option value="USD">USD $</option>
                    <option value="EUR">EUR €</option>
                    <option value="GBP">GBP £</option>
                  </select>
                </Field>
                <Field label="Notice period">
                  <select value={form.noticePeriod} onChange={e => set("noticePeriod", e.target.value)}
                    className="ds-input text-sm">
                    <option value="">Select…</option>
                    <option value="immediate">Immediate</option>
                    <option value="15days">15 days</option>
                    <option value="30days">30 days</option>
                    <option value="60days">60 days</option>
                    <option value="90days">90 days</option>
                  </select>
                </Field>
              </div>

              <Field label="Total experience">
                <select value={form.experienceYears} onChange={e => set("experienceYears", e.target.value)}
                  className="ds-input text-sm">
                  <option value="">Select…</option>
                  <option value="0">Fresher / Student</option>
                  <option value="0-1">0–1 years</option>
                  <option value="1-3">1–3 years</option>
                  <option value="3-5">3–5 years</option>
                  <option value="5-8">5–8 years</option>
                  <option value="8-12">8–12 years</option>
                  <option value="12+">12+ years</option>
                </select>
              </Field>
            </Section>

            {/* ── 3. Skills & Tech ── */}
            <Section id="skills" title="Skills & Technologies" icon={ChevronRight}
              desc="Help recruiters and collaborators find you based on your expertise">
              <Field label="Skills" hint="Programming languages, frameworks, tools — up to 50">
                <TagInput tags={form.skills}
                  onAdd={v => set("skills", [...form.skills, v])}
                  onRemove={v => set("skills", form.skills.filter(x => x !== v))}
                  placeholder="e.g. React, Node.js, Python (press Enter)"
                  maxTags={50} />
              </Field>
              <Field label="Tech stack / Preferred technologies" hint="Technologies you use most or want to work with">
                <TagInput tags={form.techStack}
                  onAdd={v => set("techStack", [...form.techStack, v])}
                  onRemove={v => set("techStack", form.techStack.filter(x => x !== v))}
                  placeholder="e.g. Next.js, PostgreSQL, AWS"
                  maxTags={20} />
              </Field>
            </Section>

            {/* ── 4. Social Links ── */}
            <Section id="links" title="Social & Portfolio Links" icon={Globe}
              desc="Connect your online presence to your DevSync profile">
              {[
                { label:"GitHub",    name:"githubUrl",    icon:Github,   placeholder:"https://github.com/username" },
                { label:"LinkedIn",  name:"linkedinUrl",  icon:Linkedin, placeholder:"https://linkedin.com/in/username" },
                { label:"Twitter/X", name:"twitterUrl",   icon:Twitter,  placeholder:"https://twitter.com/username" },
                { label:"Portfolio", name:"portfolioUrl", icon:Globe,    placeholder:"https://yoursite.com" },
              ].map(({ label, name, icon: Icon, placeholder }) => (
                <Field key={name} label={label}>
                  <div className="relative">
                    <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
                    <input value={form[name]} onChange={e => set(name, e.target.value)}
                      placeholder={placeholder} className="ds-input pl-9 text-sm" />
                  </div>
                </Field>
              ))}
            </Section>

            {/* ── 5. Appearance ── */}
            <Section id="appearance" title="Appearance" icon={Palette}
              desc="Customize how DevSync looks for you">
              <div className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  {isDark ? <Moon className="w-4 h-4 text-[var(--ds-text-secondary)]" /> : <Sun className="w-4 h-4 text-[var(--ds-text-secondary)]" />}
                  <div>
                    <p className="text-sm font-medium text-[var(--ds-text-primary)]">Dark mode</p>
                    <p className="text-xs text-[var(--ds-text-tertiary)]">Switch between light and dark theme</p>
                  </div>
                </div>
                <Toggle value={isDark} onChange={toggleTheme} />
              </div>
            </Section>

            {/* ── 6. Notifications ── */}
            <Section id="notifications" title="Notifications" icon={Bell}
              desc="Choose what you want to be notified about">
              {[
                { key:"notif_connections",  label:"Connection requests",   desc:"When someone sends you a connection request" },
                { key:"notif_messages",     label:"New messages",          desc:"When you receive a direct message" },
                { key:"notif_jobAlerts",    label:"Job alerts",            desc:"Jobs matching your preferences" },
                { key:"notif_profileViews", label:"Profile views",         desc:"When someone views your profile" },
                { key:"notif_weeklyDigest", label:"Weekly digest",         desc:"Weekly summary of your network activity" },
                { key:"notif_emailAlerts",  label:"Email notifications",   desc:"Receive important alerts via email" },
              ].map(({ key, label, desc }) => (
                <div key={key} className="flex items-center justify-between py-2.5 border-b border-[var(--ds-border-subtle)] last:border-0">
                  <div>
                    <p className="text-sm font-medium text-[var(--ds-text-primary)]">{label}</p>
                    <p className="text-xs text-[var(--ds-text-tertiary)]">{desc}</p>
                  </div>
                  <Toggle value={form[key]} onChange={() => set(key, !form[key])} />
                </div>
              ))}
            </Section>

            {/* ── 7. Privacy ── */}
            <Section id="privacy" title="Privacy & Visibility" icon={Shield}
              desc="Control who can see your profile and contact you">

              <Field label="Profile visibility">
                <div className="flex gap-2 flex-wrap">
                  {[
                    { value:"public",      label:"🌍 Public",      desc:"Anyone can see" },
                    { value:"connections", label:"👥 Connections", desc:"Only connections" },
                    { value:"private",     label:"🔒 Private",     desc:"Only you" },
                  ].map(o => (
                    <button key={o.value} type="button" onClick={() => set("profileVisibility", o.value)}
                      className={`flex-1 p-3 rounded-xl border-2 text-left transition-all
                                  ${form.profileVisibility === o.value
                                    ? "border-[var(--ds-brand)] bg-[var(--ds-brand-muted)]"
                                    : "border-[var(--ds-border-subtle)] hover:border-[var(--ds-brand)]"}`}>
                      <p className="text-sm font-medium text-[var(--ds-text-primary)]">{o.label}</p>
                      <p className="text-xs text-[var(--ds-text-tertiary)]">{o.desc}</p>
                    </button>
                  ))}
                </div>
              </Field>

              {[
                { key:"showEmail",           label:"Show email on profile",          icon:Mail },
                { key:"showPhone",           label:"Show phone number on profile",   icon:Phone },
                { key:"showProfileViews",    label:"Show profile view count",        icon:Eye },
                { key:"allowConnectionReqs", label:"Allow connection requests",      icon:User },
                { key:"showOnlineStatus",    label:"Show online status",             icon:Globe },
              ].map(({ key, label, icon: Icon }) => (
                <div key={key} className="flex items-center justify-between py-2.5 border-b border-[var(--ds-border-subtle)] last:border-0">
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 text-[var(--ds-text-tertiary)]" />
                    <p className="text-sm text-[var(--ds-text-primary)]">{label}</p>
                  </div>
                  <Toggle value={form[key]} onChange={() => set(key, !form[key])} />
                </div>
              ))}
            </Section>

            {/* ── 8. Account ── */}
            <Section id="account" title="Account" icon={Lock}
              desc="Manage your account security and data">
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--ds-surface-2)] border border-[var(--ds-border-subtle)]">
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-[var(--ds-text-secondary)]" />
                    <div>
                      <p className="text-sm font-medium text-[var(--ds-text-primary)]">Email address</p>
                      <p className="text-xs text-[var(--ds-text-tertiary)]">{user?.email}</p>
                    </div>
                  </div>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Verified</span>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--ds-surface-2)] border border-[var(--ds-border-subtle)]">
                  <div className="flex items-center gap-3">
                    <Lock className="w-4 h-4 text-[var(--ds-text-secondary)]" />
                    <div>
                      <p className="text-sm font-medium text-[var(--ds-text-primary)]">Password</p>
                      <p className="text-xs text-[var(--ds-text-tertiary)]">Managed via Google / Firebase</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--ds-border-subtle)] space-y-3">
                <button
                  onClick={async () => { await logout(); router.push("/"); }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
                             border border-[var(--ds-border-subtle)] text-sm font-medium
                             text-[var(--ds-danger)] hover:bg-red-50 dark:hover:bg-red-950 transition-colors">
                  <LogOut className="w-4 h-4" /> Sign out of DevSync
                </button>
                <button className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
                                   border border-red-200 text-sm font-medium
                                   text-red-400 hover:bg-red-50 transition-colors">
                  <AlertCircle className="w-4 h-4" /> Delete account
                </button>
              </div>
            </Section>

            {/* ── Mobile save button ── */}
            <div className="md:hidden sticky bottom-4">
              <button onClick={handleSave} disabled={saving}
                className="ds-btn ds-btn-primary w-full text-sm gap-2 shadow-lg">
                {saving
                  ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  : saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {saved ? "Saved!" : saving ? "Saving…" : "Save all changes"}
              </button>
              {saveError && (
                <p className="text-xs text-center text-[var(--ds-danger)] mt-2">{saveError}</p>
              )}
            </div>

          </div>
        </div>
      </div>
    </NavbarLayout>
  );
}