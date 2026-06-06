"use client";
// PATH: src/app/profile/[id]/page.js — REPLACE your existing file

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import { PostFeed } from "@/components/PostFeed";
import Image from "next/image";
import Link from "next/link";
import {
  Edit3, Save, X, MapPin, Github, Globe, Twitter,
  Briefcase, GraduationCap, Plus, Trash2, Eye,
  UserPlus, UserMinus, MessageSquare, Camera,
  Calendar, ExternalLink, Check, ChevronDown,
  ChevronUp, Award, Code2, Link2,
} from "lucide-react";

// ── Helpers ────────────────────────────────────────────────────────────────────
function getInitials(name = "") {
  return name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2) || "U";
}

function timeAgo(date) {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

// ── Skill Tag ──────────────────────────────────────────────────────────────────
function SkillTag({ label, onRemove, endorsed = 0 }) {
  return (
    <div className="group flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                    bg-[var(--ds-surface-3)] border border-[var(--ds-border-subtle)]
                    hover:border-[var(--ds-brand)] hover:bg-[var(--ds-brand-muted)]
                    transition-all cursor-default">
      <span className="text-sm text-[var(--ds-text-primary)]">{label}</span>
      {endorsed > 0 && (
        <span className="text-xs text-[var(--ds-brand)] font-medium">· {endorsed}</span>
      )}
      {onRemove && (
        <button onClick={() => onRemove(label)}
          className="opacity-0 group-hover:opacity-100 transition-opacity ml-0.5
                     text-[var(--ds-text-tertiary)] hover:text-[var(--ds-danger)]">
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}

// ── Section Card ───────────────────────────────────────────────────────────────
function SectionCard({ title, icon: Icon, children, onAdd, addLabel = "Add", defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-[var(--ds-surface-1)] border border-[var(--ds-border-subtle)] rounded-2xl overflow-hidden mb-3">
      <div className="flex items-center justify-between px-6 py-4 cursor-pointer"
        onClick={() => setOpen(!open)}>
        <h2 className="font-semibold text-[var(--ds-text-primary)] flex items-center gap-2 text-base">
          <Icon className="w-4 h-4 text-[var(--ds-brand)]" />
          {title}
        </h2>
        <div className="flex items-center gap-2">
          {onAdd && open && (
            <button onClick={e => { e.stopPropagation(); onAdd(); }}
              className="flex items-center gap-1 text-xs text-[var(--ds-brand)] font-medium
                         hover:bg-[var(--ds-brand-muted)] px-2 py-1 rounded-lg transition-colors">
              <Plus className="w-3.5 h-3.5" /> {addLabel}
            </button>
          )}
          {open ? <ChevronUp className="w-4 h-4 text-[var(--ds-text-tertiary)]" />
                : <ChevronDown className="w-4 h-4 text-[var(--ds-text-tertiary)]" />}
        </div>
      </div>
      {open && <div className="px-6 pb-5">{children}</div>}
    </div>
  );
}

// ── Experience Modal ───────────────────────────────────────────────────────────
function ExperienceModal({ initial = {}, onSave, onClose }) {
  const [form, setForm] = useState({
    title: "", company: "", location: "", locationType: "onsite",
    startDate: "", endDate: "", isCurrent: false, description: "", skills: [],
    ...initial,
  });
  const [skillInput, setSkillInput] = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[var(--ds-surface-1)] rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-[var(--ds-border-subtle)]">
          <h3 className="font-semibold text-[var(--ds-text-primary)]">
            {initial._id ? "Edit experience" : "Add experience"}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--ds-surface-3)] transition-colors">
            <X className="w-5 h-5 text-[var(--ds-text-tertiary)]" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Job title *</label>
            <input value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Software Engineer" className="ds-input text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Company *</label>
            <input value={form.company} onChange={e => set("company", e.target.value)} placeholder="e.g. Google" className="ds-input text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Location</label>
              <input value={form.location} onChange={e => set("location", e.target.value)} placeholder="City, Country" className="ds-input text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Type</label>
              <select value={form.locationType} onChange={e => set("locationType", e.target.value)} className="ds-input text-sm">
                <option value="onsite">On-site</option>
                <option value="remote">Remote</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Start date *</label>
              <input type="month" value={form.startDate?.slice?.(0,7) || ""} onChange={e => set("startDate", e.target.value)} className="ds-input text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">End date</label>
              <input type="month" value={form.endDate?.slice?.(0,7) || ""} onChange={e => set("endDate", e.target.value)} disabled={form.isCurrent} className="ds-input text-sm disabled:opacity-50" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={form.isCurrent} onChange={e => set("isCurrent", e.target.checked)} className="accent-[var(--ds-brand)]" />
            <span className="text-[var(--ds-text-secondary)]">I currently work here</span>
          </label>
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Description</label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              placeholder="Describe your role, responsibilities, and achievements…"
              rows={4} className="ds-input text-sm resize-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Skills used</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {form.skills.map(s => (
                <span key={s} className="ds-tag text-xs group">
                  {s}
                  <button onClick={() => set("skills", form.skills.filter(x => x !== s))}
                    className="ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); if (skillInput.trim()) { set("skills", [...form.skills, skillInput.trim()]); setSkillInput(""); } } }}
                placeholder="Add skill (Enter)" className="ds-input text-sm flex-1" />
            </div>
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t border-[var(--ds-border-subtle)]">
          <button onClick={onClose} className="ds-btn ds-btn-secondary flex-1 text-sm">Cancel</button>
          <button onClick={() => onSave(form)} className="ds-btn ds-btn-primary flex-1 text-sm">Save</button>
        </div>
      </div>
    </div>
  );
}

// ── Education Modal ────────────────────────────────────────────────────────────
function EducationModal({ initial = {}, onSave, onClose }) {
  const [form, setForm] = useState({ school:"", degree:"", field:"", startYear:"", endYear:"", grade:"", description:"", ...initial });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-[var(--ds-surface-1)] rounded-2xl w-full max-w-lg shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-[var(--ds-border-subtle)]">
          <h3 className="font-semibold text-[var(--ds-text-primary)]">{initial._id ? "Edit education" : "Add education"}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-[var(--ds-surface-3)] transition-colors"><X className="w-5 h-5 text-[var(--ds-text-tertiary)]" /></button>
        </div>
        <div className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">School *</label>
            <input value={form.school} onChange={e => set("school", e.target.value)} placeholder="e.g. IIT Bombay" className="ds-input text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Degree</label>
              <input value={form.degree} onChange={e => set("degree", e.target.value)} placeholder="e.g. B.Tech" className="ds-input text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Field of study</label>
              <input value={form.field} onChange={e => set("field", e.target.value)} placeholder="e.g. Computer Science" className="ds-input text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Start year</label>
              <input type="number" value={form.startYear} onChange={e => set("startYear", e.target.value)} placeholder="2020" className="ds-input text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">End year</label>
              <input type="number" value={form.endYear} onChange={e => set("endYear", e.target.value)} placeholder="2024" className="ds-input text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Grade / GPA</label>
            <input value={form.grade} onChange={e => set("grade", e.target.value)} placeholder="e.g. 8.5 CGPA" className="ds-input text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1">Description</label>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              placeholder="Activities, societies, achievements…" rows={3} className="ds-input text-sm resize-none" />
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t border-[var(--ds-border-subtle)]">
          <button onClick={onClose} className="ds-btn ds-btn-secondary flex-1 text-sm">Cancel</button>
          <button onClick={() => onSave(form)} className="ds-btn ds-btn-primary flex-1 text-sm">Save</button>
        </div>
      </div>
    </div>
  );
}

// ── Main Profile Page ──────────────────────────────────────────────────────────
export default function ProfilePage() {
  const params  = useParams();
  const { user } = useAuth();
  const router  = useRouter();

  const [profile,    setProfile]    = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [editing,    setEditing]    = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [following,  setFollowing]  = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [uploadingImg,  setUploadingImg]  = useState(false);
  const [activeTab,  setActiveTab]  = useState("posts");

  // Skills
  const [editingSkills, setEditingSkills] = useState(false);
  const [tempSkills,    setTempSkills]    = useState([]);
  const [skillInput,    setSkillInput]    = useState("");

  // Experience modal
  const [expModal,    setExpModal]    = useState(null); // null | "add" | expObj
  const [expSaving,   setExpSaving]   = useState(false);

  // Education modal
  const [eduModal,    setEduModal]    = useState(null);
  const [eduSaving,   setEduSaving]   = useState(false);

  // Edit form
  const [editData, setEditData] = useState({
    name:"", headline:"", bio:"", location:"",
    githubUrl:"", portfolioUrl:"", twitterUrl:"", isOpenToWork:false,
  });

  const fileRef = useRef(null);
  const isOwn   = user?.uid === params.id;

  // ── Fetch profile ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!params.id) return;
    const load = async () => {
      try {
        const res = await fetch(`/api/users/${params.id}`);
        if (!res.ok) { setLoading(false); return; }
        const data = await res.json();
        setProfile(data);
        setTempSkills(data.skills || []);
        setFollowing(data.followers?.includes(user?.uid) || false);
        setEditData({
          name:         data.name         || "",
          headline:     data.headline     || "",
          bio:          data.bio          || "",
          location:     data.location     || "",
          githubUrl:    data.githubUrl    || "",
          portfolioUrl: data.portfolioUrl || "",
          twitterUrl:   data.twitterUrl   || "",
          isOpenToWork: data.isOpenToWork || false,
        });
        // Record view
        if (user && user.uid !== params.id) {
          fetch(`/api/users/${params.id}/view`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ viewerUid: user.uid }),
          }).catch(() => {});
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [params.id, user]);

  // ── Save basic profile ────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/users/${params.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editData),
      });
      if (res.ok) { setProfile(await res.json()); setEditing(false); }
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  // ── Image upload ──────────────────────────────────────────────────────────────
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { alert("Max 5MB"); return; }
    setUploadingImg(true);
    try {
      const fd = new FormData();
      fd.append("profilePicture", file);
      const res  = await fetch("/api/upload/profile-picture", { method:"POST", body:fd });
      const data = await res.json();
      if (res.ok && data.url) {
        setEditData(p => ({ ...p, profilePicture: data.url }));
        setProfile(p => ({ ...p, profilePicture: data.url }));
      }
    } catch (e) { console.error(e); }
    finally { setUploadingImg(false); }
  };

  // ── Skills ────────────────────────────────────────────────────────────────────
  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !tempSkills.includes(s) && tempSkills.length < 50) {
      setTempSkills(p => [...p, s]);
      setSkillInput("");
    }
  };

  const saveSkills = async () => {
    try {
      const res = await fetch(`/api/users/${params.id}/skills`, {
        method: "PUT",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({ skills: tempSkills }),
      });
      if (res.ok) { const d = await res.json(); setProfile(p => ({ ...p, skills: d.skills })); setEditingSkills(false); }
    } catch (e) { console.error(e); }
  };

  // ── Experience ────────────────────────────────────────────────────────────────
  const saveExperience = async (form) => {
    setExpSaving(true);
    try {
      const isEdit = !!form._id;
      const url    = isEdit ? `/api/users/${params.id}/experience/${form._id}` : `/api/users/${params.id}/experience`;
      const res    = await fetch(url, { method: isEdit ? "PUT" : "POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(form) });
      if (res.ok) { const d = await res.json(); setProfile(p => ({ ...p, experience: d.experience })); setExpModal(null); }
    } catch (e) { console.error(e); }
    finally { setExpSaving(false); }
  };

  const deleteExperience = async (eid) => {
    if (!confirm("Delete this experience?")) return;
    try {
      const res = await fetch(`/api/users/${params.id}/experience/${eid}`, { method:"DELETE" });
      if (res.ok) { const d = await res.json(); setProfile(p => ({ ...p, experience: d.experience })); }
    } catch (e) { console.error(e); }
  };

  // ── Education ─────────────────────────────────────────────────────────────────
  const saveEducation = async (form) => {
    setEduSaving(true);
    try {
      const isEdit = !!form._id;
      const url    = isEdit ? `/api/users/${params.id}/education/${form._id}` : `/api/users/${params.id}/education`;
      const res    = await fetch(url, { method: isEdit ? "PUT" : "POST", headers:{ "Content-Type":"application/json" }, body: JSON.stringify(form) });
      if (res.ok) { const d = await res.json(); setProfile(p => ({ ...p, education: d.education })); setEduModal(null); }
    } catch (e) { console.error(e); }
    finally { setEduSaving(false); }
  };

  const deleteEducation = async (edid) => {
    if (!confirm("Delete this education entry?")) return;
    try {
      const res = await fetch(`/api/users/${params.id}/education/${edid}`, { method:"DELETE" });
      if (res.ok) { const d = await res.json(); setProfile(p => ({ ...p, education: d.education })); }
    } catch (e) { console.error(e); }
  };

  // ── Follow ────────────────────────────────────────────────────────────────────
  const handleFollow = async () => {
    if (!user) return;
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/users/${params.id}/follow`, {
        method: following ? "DELETE" : "POST",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({ followerUid: user.uid }),
      });
      if (res.ok) {
        const d = await res.json();
        setFollowing(d.following);
        setProfile(p => ({
          ...p,
          followers: d.following
            ? [...(p.followers||[]), user.uid]
            : (p.followers||[]).filter(u => u !== user.uid),
        }));
      }
    } catch (e) { console.error(e); }
    finally { setFollowLoading(false); }
  };

  // ── Loading ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <NavbarLayout>
        <div className="max-w-3xl mx-auto space-y-3 animate-pulse">
          <div className="bg-[var(--ds-surface-1)] rounded-2xl overflow-hidden border border-[var(--ds-border-subtle)]">
            <div className="h-36 ds-skeleton" />
            <div className="px-6 pb-6 pt-0">
              <div className="flex items-end gap-4 -mt-10 mb-4">
                <div className="w-28 h-28 rounded-2xl ds-skeleton border-4 border-[var(--ds-surface-1)]" />
              </div>
              <div className="h-5 ds-skeleton rounded w-1/3 mb-2" />
              <div className="h-4 ds-skeleton rounded w-1/2" />
            </div>
          </div>
          {[...Array(3)].map((_,i) => (
            <div key={i} className="bg-[var(--ds-surface-1)] rounded-2xl border border-[var(--ds-border-subtle)] p-6 space-y-3">
              <div className="h-4 ds-skeleton rounded w-1/4" />
              <div className="h-3 ds-skeleton rounded w-full" />
              <div className="h-3 ds-skeleton rounded w-3/4" />
            </div>
          ))}
        </div>
      </NavbarLayout>
    );
  }

  if (!profile) {
    return (
      <NavbarLayout>
        <div className="text-center py-24">
          <p className="text-xl font-semibold text-[var(--ds-text-primary)] mb-2">User not found</p>
          <p className="text-[var(--ds-text-secondary)]">This profile doesn't exist or has been removed.</p>
        </div>
      </NavbarLayout>
    );
  }

  const displayName = profile.name || "Developer";

  return (
    <NavbarLayout>
      {/* Modals */}
      {expModal && (
        <ExperienceModal
          initial={expModal === "add" ? {} : expModal}
          onSave={saveExperience}
          onClose={() => setExpModal(null)}
        />
      )}
      {eduModal && (
        <EducationModal
          initial={eduModal === "add" ? {} : eduModal}
          onSave={saveEducation}
          onClose={() => setEduModal(null)}
        />
      )}

      <div className="max-w-3xl mx-auto">

        {/* ── Hero card ──────────────────────────────────────────────────────── */}
        <div className="bg-[var(--ds-surface-1)] border border-[var(--ds-border-subtle)] rounded-2xl overflow-hidden mb-3">

          {/* Cover banner */}
          <div className="h-36 relative"
            style={{ background:"linear-gradient(135deg, #4c1d95 0%, #1e40af 50%, #0e7490 100%)" }}>
            {isOwn && (
              <button className="absolute top-3 right-3 p-2 rounded-lg bg-black/20 text-white
                                 hover:bg-black/40 transition-colors text-xs flex items-center gap-1">
                <Camera className="w-3.5 h-3.5" /> Edit cover
              </button>
            )}
          </div>

          <div className="px-6 pb-6">
            {/* Avatar row */}
            <div className="flex items-end justify-between -mt-14 mb-4 flex-wrap gap-3">
              <div className="relative flex-shrink-0">
                {(editing ? editData.profilePicture : profile.profilePicture) ? (
                  <img src={editing ? editData.profilePicture : profile.profilePicture}
                    alt={displayName}
                    className="w-28 h-28 rounded-2xl object-cover
                               border-4 border-[var(--ds-surface-1)] shadow-lg" />
                ) : (
                  <div className="w-28 h-28 rounded-2xl border-4 border-[var(--ds-surface-1)] shadow-lg
                                  bg-[var(--ds-brand-muted)] flex items-center justify-center
                                  text-[var(--ds-brand)] text-4xl font-bold">
                    {getInitials(displayName)}
                  </div>
                )}
                {isOwn && (
                  <>
                    <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    <button onClick={() => fileRef.current?.click()}
                      disabled={uploadingImg}
                      className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full
                                 bg-[var(--ds-brand)] text-white flex items-center justify-center
                                 shadow-lg hover:opacity-90 transition-opacity border-2 border-[var(--ds-surface-1)]">
                      {uploadingImg
                        ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        : <Camera className="w-3.5 h-3.5" />}
                    </button>
                  </>
                )}
                {profile.isOpenToWork && (
                  <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap
                                  px-2 py-0.5 rounded-full text-[10px] font-semibold
                                  bg-green-100 text-green-700 border border-green-300">
                    Open to work
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 flex-wrap mt-10">
                {isOwn ? (
                  editing ? (
                    <>
                      <button onClick={() => { setEditing(false); }}
                        className="ds-btn ds-btn-secondary text-sm px-4 gap-1.5">
                        <X className="w-4 h-4" /> Cancel
                      </button>
                      <button onClick={handleSave} disabled={saving}
                        className="ds-btn ds-btn-primary text-sm px-4 gap-1.5">
                        {saving
                          ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          : <Save className="w-4 h-4" />}
                        Save
                      </button>
                    </>
                  ) : (
                    <button onClick={() => setEditing(true)}
                      className="ds-btn ds-btn-secondary text-sm px-4 gap-1.5">
                      <Edit3 className="w-4 h-4" /> Edit profile
                    </button>
                  )
                ) : (
                  <>
                    <button onClick={handleFollow} disabled={followLoading}
                      className={`ds-btn text-sm px-4 gap-1.5 ${following ? "ds-btn-secondary" : "ds-btn-primary"}`}>
                      {followLoading
                        ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        : following ? <UserMinus className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                      {following ? "Following" : "Follow"}
                    </button>
                    <Link href={`/messaging?userId=${params.id}`}
                      className="ds-btn ds-btn-secondary text-sm px-4 gap-1.5">
                      <MessageSquare className="w-4 h-4" /> Message
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Name + info */}
            {editing ? (
              <div className="space-y-3">
                <input value={editData.name} onChange={e => setEditData(p => ({...p, name:e.target.value}))}
                  placeholder="Your full name" className="ds-input text-lg font-bold" />
                <input value={editData.headline} onChange={e => setEditData(p => ({...p, headline:e.target.value}))}
                  placeholder="Professional headline — e.g. Full Stack Developer at Startup" maxLength={120} className="ds-input" />
                <textarea value={editData.bio} onChange={e => setEditData(p => ({...p, bio:e.target.value}))}
                  placeholder="Write about yourself, your journey, what you're looking for…"
                  rows={4} className="ds-input resize-none" />
                <input value={editData.location} onChange={e => setEditData(p => ({...p, location:e.target.value}))}
                  placeholder="📍 City, Country" className="ds-input" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={editData.githubUrl} onChange={e => setEditData(p => ({...p, githubUrl:e.target.value}))}
                    placeholder="GitHub URL" className="ds-input text-sm" />
                  <input value={editData.portfolioUrl} onChange={e => setEditData(p => ({...p, portfolioUrl:e.target.value}))}
                    placeholder="Portfolio URL" className="ds-input text-sm" />
                  <input value={editData.twitterUrl} onChange={e => setEditData(p => ({...p, twitterUrl:e.target.value}))}
                    placeholder="Twitter URL" className="ds-input text-sm" />
                </div>
                <label className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="checkbox" checked={editData.isOpenToWork}
                    onChange={e => setEditData(p => ({...p, isOpenToWork:e.target.checked}))}
                    className="accent-[var(--ds-brand)]" />
                  <span className="text-[var(--ds-text-secondary)]">Show "Open to work" badge</span>
                </label>
              </div>
            ) : (
              <div>
                <div className="flex items-start gap-3 flex-wrap">
                  <div className="flex-1">
                    <h1 className="text-2xl font-bold text-[var(--ds-text-primary)] leading-tight">
                      {displayName}
                    </h1>
                    {profile.headline && (
                      <p className="text-[var(--ds-text-secondary)] mt-1 text-base">{profile.headline}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
                      {profile.location && (
                        <span className="text-sm text-[var(--ds-text-tertiary)] flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {profile.location}
                        </span>
                      )}
                      <span className="text-sm text-[var(--ds-text-tertiary)]">
                        <span className="font-medium text-[var(--ds-text-primary)]">{profile.followers?.length || 0}</span> followers
                      </span>
                      <span className="text-sm text-[var(--ds-text-tertiary)]">
                        <span className="font-medium text-[var(--ds-text-primary)]">{profile.following?.length || 0}</span> following
                      </span>
                      {isOwn && (
                        <span className="text-sm text-[var(--ds-text-tertiary)] flex items-center gap-1">
                          <Eye className="w-3.5 h-3.5" /> {profile.profileViews || 0} views
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bio */}
                {profile.bio && (
                  <p className="text-[var(--ds-text-secondary)] mt-4 leading-relaxed text-sm whitespace-pre-wrap">
                    {profile.bio}
                  </p>
                )}

                {/* Links */}
                {(profile.githubUrl || profile.portfolioUrl || profile.twitterUrl) && (
                  <div className="flex flex-wrap gap-3 mt-4">
                    {profile.githubUrl && (
                      <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-sm text-[var(--ds-text-secondary)]
                                   hover:text-[var(--ds-brand)] transition-colors group">
                        <Github className="w-4 h-4" />
                        <span className="group-hover:underline">GitHub</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    )}
                    {profile.portfolioUrl && (
                      <a href={profile.portfolioUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-sm text-[var(--ds-text-secondary)]
                                   hover:text-[var(--ds-brand)] transition-colors group">
                        <Globe className="w-4 h-4" />
                        <span className="group-hover:underline">Portfolio</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    )}
                    {profile.twitterUrl && (
                      <a href={profile.twitterUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-sm text-[var(--ds-text-secondary)]
                                   hover:text-[var(--ds-brand)] transition-colors group">
                        <Twitter className="w-4 h-4" />
                        <span className="group-hover:underline">Twitter</span>
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Skills ─────────────────────────────────────────────────────────── */}
        <SectionCard title="Skills" icon={Code2}
          onAdd={isOwn ? () => setEditingSkills(true) : null}
          addLabel="Edit skills">
          {editingSkills ? (
            <div>
              <div className="flex flex-wrap gap-2 mb-3">
                {tempSkills.map(s => (
                  <SkillTag key={s} label={s} onRemove={skill => setTempSkills(p => p.filter(x => x !== skill))} />
                ))}
              </div>
              <div className="flex gap-2 mb-4">
                <input value={skillInput} onChange={e => setSkillInput(e.target.value)}
                  onKeyDown={e => { if (e.key==="Enter") { e.preventDefault(); addSkill(); } }}
                  placeholder="Type a skill and press Enter"
                  className="ds-input text-sm flex-1" />
                <button onClick={addSkill} className="ds-btn ds-btn-primary text-sm px-3">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex gap-2">
                <button onClick={() => { setEditingSkills(false); setTempSkills(profile.skills||[]); }}
                  className="ds-btn ds-btn-secondary text-sm">Cancel</button>
                <button onClick={saveSkills} className="ds-btn ds-btn-primary text-sm">Save skills</button>
              </div>
            </div>
          ) : (profile.skills?.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {profile.skills.map(s => <SkillTag key={s} label={s} />)}
            </div>
          ) : (
            <p className="text-sm text-[var(--ds-text-tertiary)] italic">
              {isOwn ? "Add skills to help people find you." : "No skills listed yet."}
            </p>
          ))}
        </SectionCard>

        {/* ── Experience ─────────────────────────────────────────────────────── */}
        <SectionCard title="Experience" icon={Briefcase}
          onAdd={isOwn ? () => setExpModal("add") : null}
          addLabel="Add experience">
          {(profile.experience?.length || 0) === 0 ? (
            <p className="text-sm text-[var(--ds-text-tertiary)] italic">
              {isOwn ? "Add your work experience." : "No experience listed yet."}
            </p>
          ) : (
            <div className="space-y-5">
              {profile.experience.map((exp, i) => (
                <div key={exp._id || i} className="flex gap-4 group">
                  <div className="w-11 h-11 rounded-xl bg-[var(--ds-surface-3)] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Briefcase className="w-5 h-5 text-[var(--ds-text-tertiary)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[var(--ds-text-primary)] text-sm">{exp.title}</h3>
                        <p className="text-sm text-[var(--ds-text-secondary)]">
                          {exp.company}
                          {exp.locationType && <span className="text-[var(--ds-text-tertiary)]"> · {exp.locationType}</span>}
                        </p>
                        <p className="text-xs text-[var(--ds-text-tertiary)] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {timeAgo(exp.startDate)} – {exp.isCurrent ? "Present" : timeAgo(exp.endDate)}
                          {exp.location && <span> · {exp.location}</span>}
                        </p>
                      </div>
                      {isOwn && (
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                          <button onClick={() => setExpModal(exp)}
                            className="p-1.5 rounded-lg hover:bg-[var(--ds-surface-3)] text-[var(--ds-text-tertiary)] hover:text-[var(--ds-brand)] transition-colors">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteExperience(exp._id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-[var(--ds-text-tertiary)] hover:text-[var(--ds-danger)] transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    {exp.description && (
                      <p className="text-sm text-[var(--ds-text-secondary)] mt-2 leading-relaxed whitespace-pre-wrap">
                        {exp.description}
                      </p>
                    )}
                    {exp.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {exp.skills.map(s => (
                          <span key={s} className="text-xs px-2 py-0.5 rounded-full bg-[var(--ds-surface-3)] text-[var(--ds-text-secondary)]">{s}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* ── Education ──────────────────────────────────────────────────────── */}
        <SectionCard title="Education" icon={GraduationCap}
          onAdd={isOwn ? () => setEduModal("add") : null}
          addLabel="Add education">
          {(profile.education?.length || 0) === 0 ? (
            <p className="text-sm text-[var(--ds-text-tertiary)] italic">
              {isOwn ? "Add your education history." : "No education listed yet."}
            </p>
          ) : (
            <div className="space-y-5">
              {profile.education.map((edu, i) => (
                <div key={edu._id || i} className="flex gap-4 group">
                  <div className="w-11 h-11 rounded-xl bg-[var(--ds-surface-3)] flex items-center justify-center flex-shrink-0 mt-0.5">
                    <GraduationCap className="w-5 h-5 text-[var(--ds-text-tertiary)]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-[var(--ds-text-primary)] text-sm">{edu.school}</h3>
                        {(edu.degree || edu.field) && (
                          <p className="text-sm text-[var(--ds-text-secondary)]">
                            {edu.degree}{edu.field && `, ${edu.field}`}
                          </p>
                        )}
                        <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">
                          {edu.startYear && edu.endYear ? `${edu.startYear} – ${edu.endYear}` : edu.startYear || edu.endYear || ""}
                          {edu.grade && <span className="ml-2">· {edu.grade}</span>}
                        </p>
                      </div>
                      {isOwn && (
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                          <button onClick={() => setEduModal(edu)}
                            className="p-1.5 rounded-lg hover:bg-[var(--ds-surface-3)] text-[var(--ds-text-tertiary)] hover:text-[var(--ds-brand)] transition-colors">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteEducation(edu._id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950 text-[var(--ds-text-tertiary)] hover:text-[var(--ds-danger)] transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                    {edu.description && (
                      <p className="text-sm text-[var(--ds-text-secondary)] mt-2 leading-relaxed">{edu.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        {/* ── Activity / Posts ────────────────────────────────────────────────── */}
        <SectionCard title="Activity" icon={Award} addLabel="">
          <div className="flex gap-2 mb-5 border-b border-[var(--ds-border-subtle)] pb-3">
            {["posts","connections"].map(t => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`text-sm font-medium px-4 py-1.5 rounded-lg capitalize transition-all
                            ${activeTab===t ? "bg-[var(--ds-brand-muted)] text-[var(--ds-brand)]" : "text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]"}`}>
                {t}
              </button>
            ))}
          </div>
          {activeTab === "posts" && <PostFeed userId={params.id} />}
          {activeTab === "connections" && (
            <div className="text-sm text-[var(--ds-text-tertiary)] text-center py-8">
              Connections tab coming soon.
            </div>
          )}
        </SectionCard>

      </div>
    </NavbarLayout>
  );
}