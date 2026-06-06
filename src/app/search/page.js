"use client";
// PATH: src/app/search/page.js — REPLACE existing file

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { Search, Users, FileText, Briefcase, FolderKanban, Filter, X } from "lucide-react";

function getInitials(name) {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

const toArray = d => Array.isArray(d) ? d : Array.isArray(d?.users) ? d.users : Array.isArray(d?.posts) ? d.posts : Array.isArray(d?.jobs) ? d.jobs : Array.isArray(d?.data) ? d.data : [];

function SearchContent() {
  const { user }      = useAuth();
  const searchParams  = useSearchParams();
  const initialQuery  = searchParams.get("q") || "";

  const [query,       setQuery]       = useState(initialQuery);
  const [activeTab,   setActiveTab]   = useState("people");
  const [results,     setResults]     = useState({ people:[], posts:[], jobs:[] });
  const [loading,     setLoading]     = useState(false);
  const [filters,     setFilters]     = useState({ skill:"", location:"" });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => { if (initialQuery) doSearch(initialQuery); }, []);

  const doSearch = async (q = query) => {
    if (!q.trim()) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ q: q.trim() });
      if (filters.skill)    qs.append("skills",   filters.skill);
      if (filters.location) qs.append("location", filters.location);

      const [peopleRes, postsRes, jobsRes] = await Promise.allSettled([
        fetch(`/api/users/search?${qs}`).then(r => r.ok ? r.json() : []),
        fetch(`/api/posts/search?${qs}`).then(r => r.ok ? r.json() : []),
        fetch(`/api/jobs?${qs}`).then(r => r.ok ? r.json() : []),
      ]);

      setResults({
        people: toArray(peopleRes.status === "fulfilled" ? peopleRes.value : []),
        posts:  toArray(postsRes.status  === "fulfilled" ? postsRes.value  : []),
        jobs:   toArray(jobsRes.status   === "fulfilled" ? jobsRes.value   : []),
      });
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSubmit = (e) => { e.preventDefault(); doSearch(); };

  const tabs = [
    { id:"people", label:"People",      icon:Users,       count:results.people.length },
    { id:"posts",  label:"Posts",       icon:FileText,    count:results.posts.length },
    { id:"jobs",   label:"Jobs",        icon:Briefcase,   count:results.jobs.length },
  ];

  const totalResults = results.people.length + results.posts.length + results.jobs.length;

  return (
    <NavbarLayout>
      <div className="max-w-3xl mx-auto">

        {/* Search bar */}
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search developers, posts, jobs…"
                className="ds-input pl-9 text-sm h-11"
                autoFocus
              />
              {query && (
                <button type="button" onClick={() => { setQuery(""); setResults({ people:[], posts:[], jobs:[] }); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ds-text-tertiary)]
                             hover:text-[var(--ds-text-primary)]">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button type="button" onClick={() => setShowFilters(!showFilters)}
              className={`ds-btn text-sm px-4 gap-1.5 ${showFilters ? "ds-btn-primary" : "ds-btn-secondary"}`}>
              <Filter className="w-4 h-4" /> Filters
            </button>
            <button type="submit" className="ds-btn ds-btn-primary text-sm px-5">
              Search
            </button>
          </div>

          {/* Filters */}
          {showFilters && (
            <div className="ds-card mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--ds-text-secondary)] mb-1">Skill</label>
                <input value={filters.skill}
                  onChange={e => setFilters(p => ({ ...p, skill: e.target.value }))}
                  placeholder="e.g. React, Python" className="ds-input text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--ds-text-secondary)] mb-1">Location</label>
                <input value={filters.location}
                  onChange={e => setFilters(p => ({ ...p, location: e.target.value }))}
                  placeholder="e.g. Bangalore, Remote" className="ds-input text-sm" />
              </div>
            </div>
          )}
        </form>

        {/* Results summary */}
        {query && !loading && totalResults > 0 && (
          <p className="text-sm text-[var(--ds-text-tertiary)] mb-4">
            {totalResults} results for <span className="font-medium text-[var(--ds-text-primary)]">"{query}"</span>
          </p>
        )}

        {/* Tabs */}
        {totalResults > 0 && (
          <div className="flex gap-1 p-1 bg-[var(--ds-surface-3)] rounded-xl mb-5">
            {tabs.map(({ id, label, icon: Icon, count }) => (
              <button key={id} onClick={() => setActiveTab(id)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-3
                            rounded-lg text-sm font-medium transition-all
                            ${activeTab === id
                              ? "bg-[var(--ds-surface-1)] text-[var(--ds-brand)] shadow-sm"
                              : "text-[var(--ds-text-secondary)] hover:text-[var(--ds-text-primary)]"}`}>
                <Icon className="w-4 h-4" />
                {label}
                {count > 0 && (
                  <span className="text-[10px] bg-[var(--ds-brand)] text-white
                                   px-1.5 py-0.5 rounded-full font-semibold">
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="ds-card flex gap-4 animate-pulse">
                <div className="w-12 h-12 rounded-full ds-skeleton flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 ds-skeleton rounded w-1/3" />
                  <div className="h-3 ds-skeleton rounded w-1/2" />
                  <div className="h-3 ds-skeleton rounded w-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && query && totalResults === 0 && (
          <div className="ds-card text-center py-16">
            <Search className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">No results found</p>
            <p className="text-sm text-[var(--ds-text-tertiary)]">
              Try different keywords or adjust your filters
            </p>
          </div>
        )}

        {/* No query state */}
        {!loading && !query && (
          <div className="ds-card text-center py-16">
            <Search className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">Search DevSync</p>
            <p className="text-sm text-[var(--ds-text-tertiary)]">
              Find developers, posts, and job opportunities
            </p>
          </div>
        )}

        {/* People results */}
        {!loading && activeTab === "people" && results.people.length > 0 && (
          <div className="space-y-3">
            {results.people.map(person => (
              <Link key={person.firebaseUid} href={`/profile/${person.firebaseUid}`}
                className="ds-card flex gap-4 hover:border-[var(--ds-brand)]/40 transition-all group block">
                <div className="flex-shrink-0">
                  {person.profilePicture ? (
                    <img src={person.profilePicture} className="w-12 h-12 rounded-full object-cover" alt="" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[var(--ds-brand-muted)]
                                    flex items-center justify-center text-[var(--ds-brand)] font-semibold">
                      {getInitials(person.name)}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[var(--ds-text-primary)] group-hover:text-[var(--ds-brand)] transition-colors">
                    {person.name}
                  </p>
                  <p className="text-sm text-[var(--ds-text-secondary)] truncate">{person.headline}</p>
                  {person.location && (
                    <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">{person.location}</p>
                  )}
                  {person.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {person.skills.slice(0, 4).map(s => (
                        <span key={s} className="ds-tag text-[10px]">{s}</span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Posts results */}
        {!loading && activeTab === "posts" && results.posts.length > 0 && (
          <div className="space-y-3">
            {results.posts.map(post => (
              <div key={post._id} className="ds-card hover:border-[var(--ds-brand)]/40 transition-all">
                <div className="flex items-center gap-2 mb-2">
                  {post.author?.profilePicture ? (
                    <img src={post.author.profilePicture} className="w-8 h-8 rounded-full object-cover" alt="" />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[var(--ds-brand-muted)]
                                    flex items-center justify-center text-[var(--ds-brand)] text-xs font-semibold">
                      {getInitials(post.author?.name)}
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-[var(--ds-text-primary)]">{post.author?.name}</p>
                    <p className="text-xs text-[var(--ds-text-tertiary)]">
                      {new Date(post.createdAt).toLocaleDateString("en-US", { month:"short", day:"numeric" })}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-[var(--ds-text-secondary)] line-clamp-3 leading-relaxed">
                  {post.content}
                </p>
                <div className="flex gap-4 mt-3 text-xs text-[var(--ds-text-tertiary)]">
                  <span>❤️ {post.likes?.length || 0}</span>
                  <span>💬 {post.comments?.length || 0}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Jobs results */}
        {!loading && activeTab === "jobs" && results.jobs.length > 0 && (
          <div className="space-y-3">
            {results.jobs.map(job => (
              <Link key={job._id} href={`/opportunities/${job._id}`}
                className="ds-card block hover:border-[var(--ds-brand)]/40 transition-all group">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold text-[var(--ds-text-primary)] group-hover:text-[var(--ds-brand)] transition-colors">
                      {job.title}
                    </p>
                    <p className="text-sm text-[var(--ds-text-secondary)]">{job.company}</p>
                    <p className="text-xs text-[var(--ds-text-tertiary)] mt-0.5">
                      {job.location} · {job.locationType} · {job.employmentType}
                    </p>
                  </div>
                  {job.employmentType && (
                    <span className="text-xs px-2 py-1 rounded-full bg-[var(--ds-brand-muted)] text-[var(--ds-brand)] flex-shrink-0">
                      {job.employmentType}
                    </span>
                  )}
                </div>
                {job.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {job.skills.slice(0, 4).map(s => (
                      <span key={s} className="ds-tag text-[10px]">{s}</span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </NavbarLayout>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <NavbarLayout>
        <div className="max-w-3xl mx-auto">
          <div className="h-11 ds-skeleton rounded-xl mb-6" />
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => <div key={i} className="h-24 ds-skeleton rounded-2xl" />)}
          </div>
        </div>
      </NavbarLayout>
    }>
      <SearchContent />
    </Suspense>
  );
}