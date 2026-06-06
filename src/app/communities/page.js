"use client";
// PATH: src/app/communities/page.js
// STEP: Create folder src/app/communities/ then create this file

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { NavbarLayout } from "@/components/layout/NavbarLayout";
import { Globe, Users, Plus, Search, Hash } from "lucide-react";

const DEMO = [
  { _id:"1", name:"React Developers", description:"Everything React — hooks, patterns, performance, and the ecosystem.", tags:["React","JavaScript","Frontend"], members:8420, isJoined:false },
  { _id:"2", name:"DevOps & Cloud", description:"Kubernetes, Docker, CI/CD, AWS, GCP — infrastructure talk.", tags:["DevOps","Docker","K8s"], members:5210, isJoined:true },
  { _id:"3", name:"AI/ML Engineers", description:"Machine learning, LLMs, fine-tuning, research papers and real-world AI.", tags:["Python","TensorFlow","LLMs"], members:12800, isJoined:false },
  { _id:"4", name:"Open Source India", description:"Indian developers building and contributing to open source projects.", tags:["OpenSource","Community"], members:3640, isJoined:false },
  { _id:"5", name:"Startup Builders", description:"Founders, indie hackers, and startup engineers building from scratch.", tags:["Startup","ProductHunt"], members:6100, isJoined:true },
  { _id:"6", name:"TypeScript Guild", description:"Strict types, advanced generics, and TypeScript best practices.", tags:["TypeScript","JavaScript"], members:4350, isJoined:false },
];

const COLORS = ["bg-violet-100 text-violet-700","bg-blue-100 text-blue-700","bg-cyan-100 text-cyan-700","bg-green-100 text-green-700"];

export default function CommunitiesPage() {
  const { user }   = useAuth();
  const [communities, setCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search,  setSearch]  = useState("");
  const [tab,     setTab]     = useState("all");

  const toArray = d => Array.isArray(d) ? d : Array.isArray(d?.communities) ? d.communities : Array.isArray(d?.data) ? d.data : [];

  useEffect(() => {
    const load = async () => {
      try {
        const res  = await fetch("/api/communities");
        const data = await res.json();
        const arr  = toArray(data);
        setCommunities(arr.length > 0 ? arr : DEMO);
      } catch { setCommunities(DEMO); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleJoin = async (id) => {
    setCommunities(prev => prev.map(c => c._id === id ? {...c, isJoined:!c.isJoined, members:c.isJoined?c.members-1:c.members+1} : c));
    try { await fetch(`/api/communities/${id}/join`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({userId:user?.uid}) }); } catch {}
  };

  const filtered = communities.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.name?.toLowerCase().includes(q) || c.tags?.some(t => t.toLowerCase().includes(q));
    return matchSearch && (tab === "all" || (tab === "joined" && c.isJoined));
  });

  return (
    <NavbarLayout>
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--ds-text-primary)]">Communities</h1>
            <p className="text-sm text-[var(--ds-text-secondary)] mt-0.5">Join topic-based groups and connect with like-minded developers</p>
          </div>
          {user && (
  <a
    href="/communities/new"
    className="ds-btn ds-btn-primary text-sm gap-1.5 inline-flex items-center"
  >
    <Plus className="w-4 h-4" />
    Create
  </a>
)}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex gap-1 p-1 bg-[var(--ds-surface-3)] rounded-xl">
            {[["all","All"],["joined","Joined"]].map(([id,label]) => (
              <button key={id} onClick={() => setTab(id)}
                className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${tab===id ? "bg-[var(--ds-surface-1)] text-[var(--ds-brand)] shadow-sm" : "text-[var(--ds-text-secondary)]"}`}>
                {label}
                {id==="joined" && communities.filter(c=>c.isJoined).length>0 && <span className="ml-1.5 text-[10px] bg-[var(--ds-brand)] text-white px-1.5 py-0.5 rounded-full">{communities.filter(c=>c.isJoined).length}</span>}
              </button>
            ))}
          </div>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--ds-text-tertiary)]" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search communities…" className="ds-input pl-9 text-sm" />
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 gap-4">
            {[...Array(6)].map((_,i) => <div key={i} className="ds-card animate-pulse space-y-3"><div className="flex gap-3"><div className="w-10 h-10 rounded-xl ds-skeleton" /><div className="flex-1 space-y-2"><div className="h-4 ds-skeleton rounded w-1/2" /><div className="h-3 ds-skeleton rounded w-1/3" /></div></div><div className="h-3 ds-skeleton rounded" /></div>)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="ds-card text-center py-16">
            <Globe className="w-14 h-14 text-[var(--ds-text-tertiary)] mx-auto mb-3" />
            <p className="font-semibold text-[var(--ds-text-primary)] mb-1">No communities found</p>
            <p className="text-sm text-[var(--ds-text-tertiary)]">{tab==="joined" ? "You haven't joined any yet" : "Try a different search"}</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {filtered.map((c, idx) => (
              <div key={c._id} className="ds-card flex flex-col gap-3 hover:border-[var(--ds-brand)]/40 transition-all">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:"linear-gradient(135deg, var(--ds-brand), var(--ds-cyan))"}}>
                    <Hash className="w-5 h-5 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-[var(--ds-text-primary)] text-sm truncate">{c.name}</h3>
                    <p className="text-xs text-[var(--ds-text-tertiary)] flex items-center gap-1 mt-0.5"><Users className="w-3 h-3" />{c.members?.toLocaleString()} members</p>
                  </div>
                </div>
                <p className="text-sm text-[var(--ds-text-secondary)] line-clamp-2">{c.description}</p>
                {c.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {c.tags.map((tag, i) => <span key={tag} className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${COLORS[(idx+i)%COLORS.length]}`}>#{tag}</span>)}
                  </div>
                )}
                <button onClick={() => handleJoin(c._id)} className={`ds-btn text-sm py-2 mt-auto w-full ${c.isJoined ? "ds-btn-secondary" : "ds-btn-outline"}`}>
                  {c.isJoined ? "✓ Joined" : "Join community"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </NavbarLayout>
  );
}