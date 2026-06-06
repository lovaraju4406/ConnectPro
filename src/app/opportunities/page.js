"use client";
// PATH: src/app/opportunities/page.js
// STEP: Create folder src/app/opportunities/ then create this file

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { Briefcase, MapPin, Clock, DollarSign, Building2, Search, Filter, Wifi, Plus, ChevronDown } from "lucide-react";

function timeAgo(d) {
  const s = Math.floor((new Date() - new Date(d)) / 1000);
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

const TYPE_BADGE = {
  "full-time":  "bg-green-100 text-green-700",
  "part-time":  "bg-blue-100 text-blue-700",
  "contract":   "bg-orange-100 text-orange-700",
  "internship": "bg-violet-100 text-violet-700",
};

export default function OpportunitiesPage() {
  const { user } = useAuth();
  const [jobs,        setJobs]        = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters,     setFilters]     = useState({ search:"", location:"", employmentType:"", locationType:"" });

  const toArray = d => Array.isArray(d) ? d : Array.isArray(d?.jobs) ? d.jobs : Array.isArray(d?.data) ? d.data : [];

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      Object.entries(filters).forEach(([k,v]) => v && q.append(k,v));
      const res = await fetch(`/api/jobs?${q}`);
      const data = await res.json();
      setJobs(toArray(data));
    } catch { setJobs([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchJobs(); }, []);

  return (
    <NavbarLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Opportunities</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">Jobs, internships & freelance from the dev community</p>
          </div>
          {user && (
  <Link
    href="/opportunities/post"
    className="ds-btn ds-btn-primary text-sm gap-1.5 inline-flex items-center"
  >
    <Plus className="w-4 h-4" />
    Post a job
  </Link>
)}
        </div>

        <form onSubmit={e => { e.preventDefault(); fetchJobs(); }} className="ds-card mb-4 p-4">
          <div className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-48">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
              <input value={filters.search} onChange={e => setFilters(p => ({...p, search:e.target.value}))} placeholder="Search jobs, skills…" className="ds-input pl-9 text-sm" />
            </div>
            <div className="relative min-w-36">
              <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
              <input value={filters.location} onChange={e => setFilters(p => ({...p, location:e.target.value}))} placeholder="Location" className="ds-input pl-9 text-sm" />
            </div>
            <button type="button" onClick={() => setShowFilters(!showFilters)} className="ds-btn ds-btn-secondary text-sm gap-1.5">
              <Filter className="w-4 h-4" /> Filters <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showFilters ? "rotate-180":""}`} />
            </button>
            <button type="submit" className="ds-btn ds-btn-primary text-sm">Search</button>
          </div>
          {showFilters && (
            <div className="flex gap-3 mt-3 pt-3 border-t border-[var(--ds-border-subtle)] flex-wrap">
              <select value={filters.employmentType} onChange={e => setFilters(p => ({...p, employmentType:e.target.value}))} className="ds-input text-sm flex-1 min-w-36">
                <option value="">All types</option>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
              <select value={filters.locationType} onChange={e => setFilters(p => ({...p, locationType:e.target.value}))} className="ds-input text-sm flex-1 min-w-36">
                <option value="">Any location</option>
                <option value="remote">Remote</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          )}
        </form>

        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_,i) => (
              <div key={i} className="ds-card animate-pulse flex gap-4">
                <div className="w-14 h-14 rounded-xl ds-skeleton flex-shrink-0" />
                <div className="flex-1 space-y-2"><div className="h-4 ds-skeleton rounded w-1/3" /><div className="h-3 ds-skeleton rounded w-1/4" /><div className="h-3 ds-skeleton rounded w-full" /></div>
              </div>
            ))}
          </div>
        ) : jobs.length === 0 ? (
          <div className="ds-card text-center py-16">
            <Briefcase className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">No opportunities found</p>
            <p className="text-sm text-[var(--ds-text-tertiary)]">Try adjusting your search or post the first job!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map(job => (
              <Link key={job._id} href={`/jobs/${job._id}`} className="ds-card block hover:border-[var(--ds-brand)]/40 transition-all group">
                <div className="flex gap-4">
                  <div className="w-14 h-14 rounded-xl bg-[var(--ds-surface-3)] flex items-center justify-center flex-shrink-0">
                    {job.companyLogo ? <img src={job.companyLogo} className="w-14 h-14 rounded-xl object-cover" /> : <Building2 className="w-6 h-6 text-[var(--ds-text-tertiary)]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="font-semibold text-[var(--ds-text-primary)] group-hover:text-[var(--ds-brand)] transition-colors">{job.title}</h2>
                      {job.employmentType && <span className={`text-xs font-medium px-2.5 py-1 rounded-full flex-shrink-0 ${TYPE_BADGE[job.employmentType] || "bg-gray-100 text-gray-600"}`}>{job.employmentType}</span>}
                    </div>
                    <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">{job.company}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-[var(--ds-text-tertiary)] mt-2">
                      {job.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{job.location}</span>}
                      {job.locationType === "remote" && <span className="flex items-center gap-1"><Wifi className="w-3.5 h-3.5" />Remote</span>}
                      <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{timeAgo(job.createdAt)}</span>
                    </div>
                    {job.skills?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {job.skills.slice(0,5).map(s => <span key={s} className="ds-tag text-[11px]">{s}</span>)}
                      </div>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </NavbarLayout>
  );
}