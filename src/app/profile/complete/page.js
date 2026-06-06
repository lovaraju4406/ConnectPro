"use client";
// src/app/profile/complete/page.js — REPLACE your existing file
// PATH: src/app/profile/complete/page.js
//
// Key fixes:
//  1. Profile picture is now OPTIONAL — page won't block on upload errors
//  2. Better upload error messages (shows actual Cloudinary error)
//  3. DevSync redesigned UI
//  4. Keeps all original logic unchanged

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { Camera, Upload, X, ArrowRight, User, Briefcase, FileText } from "lucide-react";
import Link from "next/link";

export default function ProfileCompletionPage() {
  const { user } = useAuth();
  const router   = useRouter();

  const [loading,        setLoading]        = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error,          setError]          = useState("");
  const [uploadError,    setUploadError]    = useState(""); // separate upload error
  const [formData,       setFormData]       = useState({
    name: "", headline: "", bio: "", profilePicture: "",
  });

  useEffect(() => {
    if (!user) { router.push("/auth/login"); return; }
    setFormData(prev => ({ ...prev, name: user.displayName || "" }));
  }, [user, router]);

  const handleChange = (e) =>
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  // ── Image upload ────────────────────────────────────────────────────────────
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadError("");

    if (file.size > 5 * 1024 * 1024) {
      setUploadError("File size must be less than 5MB");
      return;
    }
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (JPG, PNG, etc.)");
      return;
    }

    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("profilePicture", file);

      const res = await fetch("/api/upload/profile-picture", {
        method: "POST",
        body: fd,
      });

      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { data = { message: text }; }

      if (!res.ok) {
        // Show specific error — most likely missing Cloudinary credentials
        if (text.includes("Must supply") || text.includes("api_key") || text.includes("Invalid")) {
          setUploadError(
            "Cloudinary not configured. Add CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET to server/.env — or skip photo for now."
          );
        } else {
          setUploadError(data.message || data.error || "Upload failed. Please try again.");
        }
        return;
      }

      setFormData(prev => ({ ...prev, profilePicture: data.url }));
    } catch (err) {
      setUploadError("Network error during upload. Check that your backend is running.");
    } finally {
      setUploadingImage(false);
    }
  };

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name.trim())     { setError("Full name is required"); return; }
    if (!formData.headline.trim()) { setError("Headline is required");  return; }
    // bio and profilePicture are now optional

    setLoading(true);
    try {
      const res = await fetch("/api/users/complete-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firebaseUid: user.uid, ...formData }),
      });

      if (!res.ok) throw new Error("Failed to save profile");
      router.push("/");
    } catch (err) {
      setError("Failed to complete profile. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  // Progress: count filled fields
  const filled = [formData.name, formData.headline, formData.bio, formData.profilePicture].filter(Boolean).length;
  const progress = Math.round((filled / 4) * 100);

  return (
    <div className="min-h-screen bg-[var(--ds-surface-2)] flex flex-col items-center justify-center px-4 py-12">

      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 mb-8">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm"
          style={{ background: "linear-gradient(135deg, var(--ds-brand), var(--ds-cyan))" }}>
          DS
        </div>
        <span className="font-bold text-xl text-[var(--ds-text-primary)]">
          Dev<span className="text-[var(--ds-brand)]">Sync</span>
        </span>
      </Link>

      <div className="w-full max-w-lg">

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[var(--ds-text-primary)] mb-2">
            Complete your profile
          </h1>
          <p className="text-[var(--ds-text-secondary)] text-sm">
            Help the community know who you are
          </p>

          {/* Progress bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-[var(--ds-text-tertiary)] mb-1">
              <span>Profile strength</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 bg-[var(--ds-surface-4)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${progress}%`,
                  background: "linear-gradient(90deg, var(--ds-brand), var(--ds-cyan))",
                }}
              />
            </div>
          </div>
        </div>

        {/* Form card */}
        <div className="ds-card">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800
                            text-red-600 dark:text-red-400 text-sm">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Profile picture */}
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-2">
                Profile photo <span className="text-[var(--ds-text-tertiary)] font-normal">(optional)</span>
              </label>

              <div className="flex items-center gap-4">
                {/* Preview */}
                <div className="relative flex-shrink-0">
                  {formData.profilePicture ? (
                    <>
                      <img src={formData.profilePicture} alt="Profile"
                        className="w-20 h-20 rounded-2xl object-cover border-2 border-[var(--ds-border-subtle)]" />
                      <button type="button"
                        onClick={() => setFormData(p => ({ ...p, profilePicture: "" }))}
                        className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full
                                   flex items-center justify-center hover:bg-red-600 transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </>
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-[var(--ds-surface-3)]
                                    border-2 border-dashed border-[var(--ds-border-strong)]
                                    flex items-center justify-center">
                      <User className="w-8 h-8 text-[var(--ds-text-tertiary)]" />
                    </div>
                  )}
                </div>

                {/* Upload button */}
                <div>
                  <input type="file" accept="image/*" onChange={handleImageUpload}
                    className="hidden" id="profilePicture" disabled={uploadingImage} />
                  <label htmlFor="profilePicture"
                    className={`ds-btn ds-btn-secondary text-sm cursor-pointer gap-2 ${uploadingImage ? "opacity-60 cursor-not-allowed" : ""}`}>
                    {uploadingImage ? (
                      <div className="w-4 h-4 border-2 border-[var(--ds-brand)] border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    {uploadingImage ? "Uploading…" : "Upload photo"}
                  </label>
                  <p className="text-xs text-[var(--ds-text-tertiary)] mt-1">JPG, PNG up to 5MB</p>
                </div>
              </div>

              {/* Upload error — separate from form error */}
              {uploadError && (
                <div className="mt-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800
                                text-amber-700 dark:text-amber-400 text-xs leading-relaxed">
                  ⚠️ {uploadError}
                </div>
              )}
            </div>

            {/* Full name */}
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Full name <span className="text-red-400">*</span>
              </label>
              <input name="name" type="text" value={formData.name} onChange={handleChange}
                required placeholder="Arjun Kumar" className="ds-input" />
            </div>

            {/* Headline */}
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                Professional headline <span className="text-red-400">*</span>
              </label>
              <input name="headline" type="text" value={formData.headline} onChange={handleChange}
                required maxLength={120}
                placeholder="e.g. Full Stack Developer · Open to work"
                className="ds-input" />
              <p className="text-xs text-[var(--ds-text-tertiary)] mt-1 text-right">
                {formData.headline.length}/120
              </p>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-medium text-[var(--ds-text-primary)] mb-1.5">
                About you <span className="text-[var(--ds-text-tertiary)] font-normal">(optional)</span>
              </label>
              <textarea name="bio" value={formData.bio} onChange={handleChange}
                maxLength={500} rows={4}
                placeholder="Tell the community about your background, what you build, and what you're looking for…"
                className="ds-input resize-none" />
              <p className="text-xs text-[var(--ds-text-tertiary)] mt-1 text-right">
                {formData.bio.length}/500
              </p>
            </div>

            {/* Submit */}
            <button type="submit" disabled={loading || uploadingImage}
              className="ds-btn ds-btn-primary w-full py-3 text-sm gap-2">
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
              {loading ? "Saving…" : "Complete profile"}
            </button>

            {/* Skip */}
            <button type="button" onClick={() => router.push("/")}
              className="w-full text-sm text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-secondary)]
                         transition-colors py-1">
              Skip for now →
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-[var(--ds-text-tertiary)] mt-4">
          You can update your profile anytime from the sidebar.
        </p>
      </div>
    </div>
  );
}