"use client";
// src/components/PostFeed.jsx — REPLACE your existing file
// PATH: src/components/PostFeed.jsx
//
// Uses relative /api/posts — Next.js rewrites proxy forwards it to backend.
// Safely handles any API response shape so .map() never crashes.

import { useState, useEffect } from "react";
import { PostCard } from "./PostCard";
import { CreatePost } from "./CreatePost";

export function PostFeed({ userId = null }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPosts = async () => {
    try {
      setError(null);
      const url = userId ? `/api/posts?userId=${userId}` : "/api/posts";
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const data = await response.json();

      // Handle any response shape safely — never let a non-array into state
      if (Array.isArray(data)) {
        setPosts(data);
      } else if (Array.isArray(data?.posts)) {
        setPosts(data.posts);
      } else if (Array.isArray(data?.data)) {
        setPosts(data.data);
      } else {
        console.warn("Unexpected posts response shape:", data);
        setPosts([]);
      }
    } catch (err) {
      console.error("Error fetching posts:", err);
      setError(err.message);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [userId]);

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 p-6 animate-pulse"
          >
            <div className="flex items-start space-x-3">
              <div className="w-12 h-12 bg-gray-200 dark:bg-slate-700 rounded-full flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/4" />
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-1/6" />
                <div className="space-y-2 mt-4">
                  <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded" />
                  <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-3/4" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ── Error state ───────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="text-center py-10 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
        <p className="text-red-500 font-medium mb-2">Failed to load posts</p>
        <p className="text-gray-400 text-sm mb-4">{error}</p>
        <button
          onClick={() => { setLoading(true); fetchPosts(); }}
          className="px-4 py-2 text-sm bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  // ── Feed ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      {!userId && <CreatePost onPostCreated={fetchPosts} />}

      {posts.length === 0 ? (
        <div className="text-center text-gray-500 dark:text-slate-400 py-10 bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700">
          <p className="text-lg font-medium mb-1">
            {userId ? "No posts yet." : "Nothing here yet!"}
          </p>
          <p className="text-sm">
            {userId
              ? "This user hasn't posted anything."
              : "Be the first to post something."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onPostUpdate={(updatedPost) => {
                if (updatedPost === null) {
                  setPosts((prev) => prev.filter((p) => p._id !== post._id));
                } else if (typeof updatedPost === "function") {
                  setPosts((prev) =>
                    prev.map((p) =>
                      p._id === post._id ? { ...p, ...updatedPost(p) } : p
                    )
                  );
                } else {
                  setPosts((prev) =>
                    prev.map((p) =>
                      p._id === post._id ? { ...p, ...updatedPost } : p
                    )
                  );
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}