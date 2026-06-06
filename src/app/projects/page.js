"use client";
// PATH: src/app/projects/page.js
// STEP: Create folder src/app/projects/ then create this file

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import Link from "next/link";
import { FolderKanban, Github, Search, Star, GitFork, Plus, ExternalLink, Code2 } from "lucide-react";

function getInitials(name) {
  if (!name) return "?";
  return name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().slice(0, 2);
}

const DEMO = [
  { _id:"1", title:"DevSync Platform", description:"AI-powered developer networking platform built with Next.js, Node.js and MongoDB.", techStack:["Next.js","Node.js","MongoDB","Tailwind"], githubUrl:"https://github.com", liveUrl:"https://devsync.dev", stars:124, forks:32, openToCollaborate:true, author:{name:"You", firebaseUid:"demo1"} },
  { _id:"2", title:"AI Resume Builder", description:"Generate professional resumes using Claude AI. Fill in details and get a polished PDF.", techStack:["React","Python","FastAPI"], githubUrl:"https://github.com", stars:89, forks:18, openToCollaborate:false, author:{name:"Sarah Chen", firebaseUid:"demo2"} },
  { _id:"3", title:"Open Source CRM", description:"Lightweight CRM for small teams — kanban boards, contacts, email integration.", techStack:["Vue.js","Express","PostgreSQL"], githubUrl:"https://github.com", liveUrl:"https://example.com", stars:56, forks:14, openToCollaborate:true, author:{name:"Arjun Patel", firebaseUid:"demo3"} },
  { _id:"4", title:"DevTools CLI", description:"Developer utilities in one CLI — scaffolding, git helpers, env manager.", techStack:["Node.js","TypeScript","Commander"], githubUrl:"https://github.com", stars:203, forks:41, openToCollaborate:true, author:{name:"Priya Sharma", firebaseUid:"demo4"} },
];

export default function ProjectsPage() {
  const { user }   = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState("");
  const [tab,      setTab]      = useState("all");

  const toArray = d => Array.isArray(d) ? d : Array.isArray(d?.projects) ? d.projects : Array.isArray(d?.data) ? d.data : [];

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/projects");
        const data = await res.json();
        const arr = toArray(data);
        setProjects(arr.length > 0 ? arr : DEMO);
      } catch { setProjects(DEMO); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const filtered = projects.filter(p => {
    const q = search.toLowerCase();
    const matchSearch = !q || p.title?.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q) || p.techStack?.some(t => t.toLowerCase().includes(q));
    const matchTab = tab === "all" || (tab === "collab" && p.openToCollaborate);
    return matchSearch && matchTab;
  });

  return (
    <NavbarLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Projects</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">Discover projects, find collaborators, showcase your work</p>
          </div>
          {user && (
            <Link href="/projects/new" className="ds-btn ds-btn-primary text-sm gap-1.5">
              <Plus className="w-4 h-4" /> New project
            </Link>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex gap-1 p-1 bg-[var(--ds-surface-3)] rounded-xl">
            {[["all","All Projects"],["collab","Open to Collaborate"]].map(([id,label]) => (
              <button key={id} onClick={() => setTab(id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab===id ? "bg-[var(--ds-surface-1)] text-[var(--ds-brand)] shadow-sm" : "text-[var(--ds-text-secondary)]"}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search projects…" className="ds-input pl-9 text-sm" />
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[...Array(4)].map((_,i) => (
              <div key={i} className="ds-card animate-pulse space-y-3">
                <div className="h-4 ds-skeleton rounded w-1/2" />
                <div className="h-3 ds-skeleton rounded w-full" />
                <div className="flex gap-2">{[...Array(3)].map((_,j) => <div key={j} className="h-5 w-16 ds-skeleton rounded-full" />)}</div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="ds-card text-center py-16">
            <FolderKanban className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">No projects found</p>
            <p className="text-sm text-[var(--ds-text-tertiary)]">{search ? "Try a different search" : "Be the first to add a project!"}</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map(project => (
              <div key={project._id} className="ds-card flex flex-col gap-3 hover:border-[var(--ds-brand)]/40 transition-all">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[var(--ds-brand-muted)] flex items-center justify-center flex-shrink-0">
                      <Code2 className="w-4 h-4 text-[var(--ds-brand)]" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-[var(--ds-text-primary)] text-sm truncate">{project.title}</h3>
                      {project.openToCollaborate && <span className="text-[10px] font-medium text-green-600 bg-green-50 px-1.5 py-0.5 rounded-full">Open to collaborate</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-[var(--ds-text-tertiary)] hover:text-[var(--ds-text-primary)] hover:bg-[var(--ds-surface-3)] transition-colors"><Github className="w-4 h-4" /></a>}
                    {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg text-[var(--ds-text-tertiary)] hover:text-[var(--ds-brand)] hover:bg-[var(--ds-brand-muted)] transition-colors"><ExternalLink className="w-4 h-4" /></a>}
                  </div>
                </div>
                <p className="text-sm text-[var(--ds-text-secondary)] line-clamp-2">{project.description}</p>
                {project.techStack?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {project.techStack.slice(0,4).map(t => <span key={t} className="ds-tag text-[11px]">{t}</span>)}
                    {project.techStack.length > 4 && <span className="text-xs text-[var(--ds-text-tertiary)] self-center">+{project.techStack.length-4}</span>}
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-[var(--ds-border-subtle)] mt-auto">
                  <Link href={`/profile/${project.author?.firebaseUid}`} className="flex items-center gap-1.5 hover:opacity-80 transition-opacity">
                    <div className="w-5 h-5 rounded-full bg-[var(--ds-brand-muted)] flex items-center justify-center text-[var(--ds-brand)] text-[9px] font-bold">{getInitials(project.author?.name)}</div>
                    <span className="text-xs text-[var(--ds-text-secondary)]">{project.author?.name}</span>
                  </Link>
                  <div className="flex gap-3 text-xs text-[var(--ds-text-tertiary)]">
                    {project.stars > 0 && <span className="flex items-center gap-1"><Star className="w-3 h-3" />{project.stars}</span>}
                    {project.forks > 0 && <span className="flex items-center gap-1"><GitFork className="w-3 h-3" />{project.forks}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </NavbarLayout>
  );
}