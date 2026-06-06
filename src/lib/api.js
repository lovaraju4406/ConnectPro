// ─────────────────────────────────────────────────────────────────────────────
// src/lib/api.js
// ACTION: CREATE THIS FILE
// PATH: src/lib/api.js  (same folder as firebase.js and utils.js)
// ─────────────────────────────────────────────────────────────────────────────
// Centralized API client for the DevSync backend.
// All pages/components should import from here instead of using raw fetch().
//
// Usage:
//   import { api } from "@/lib/api";
//   const user = await api.users.get(uid);
//   const posts = await api.posts.list();
//
// Auth tokens are auto-injected if the current Firebase user is available.
// ─────────────────────────────────────────────────────────────────────────────

import { auth } from "@/lib/firebase";

const BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

// ── Core fetch wrapper ────────────────────────────────────────────────────────

async function getAuthHeaders() {
  try {
    const user = auth.currentUser;
    if (!user) return {};
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  } catch {
    return {};
  }
}

async function request(path, options = {}) {
  const authHeaders = await getAuthHeaders();

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders,
      ...options.headers,
    },
  });

  // Parse response body regardless of status
  let data;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    const err = new Error(data?.error || data?.message || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

const get    = (path, opts = {}) => request(path, { method: "GET", ...opts });
const post   = (path, body, opts = {}) => request(path, { method: "POST",   body: JSON.stringify(body), ...opts });
const put    = (path, body, opts = {}) => request(path, { method: "PUT",    body: JSON.stringify(body), ...opts });
const patch  = (path, body, opts = {}) => request(path, { method: "PATCH",  body: JSON.stringify(body), ...opts });
const del    = (path, opts = {})       => request(path, { method: "DELETE", ...opts });

// ── Resource endpoints ────────────────────────────────────────────────────────

export const api = {

  // ── Users ──────────────────────────────────────────────────────────────────
  users: {
    get:             (uid) => get(`/users/${uid}`),
    create:          (data) => post("/users", data),
    update:          (uid, data) => put(`/users/${uid}`, data),
    completeProfile: (data) => post("/users/complete-profile", data),
    search:          (q, params = {}) => {
      const qs = new URLSearchParams({ q, ...params }).toString();
      return get(`/users/search?${qs}`);
    },

    // Skills & tech
    updateSkills:    (uid, skills) => put(`/users/${uid}/skills`, { skills }),
    updateTechStack: (uid, techStack) => put(`/users/${uid}/techstack`, { techStack }),

    // Experience
    addExperience:    (uid, data) => post(`/users/${uid}/experience`, data),
    updateExperience: (uid, eid, data) => put(`/users/${uid}/experience/${eid}`, data),
    deleteExperience: (uid, eid) => del(`/users/${uid}/experience/${eid}`),

    // Education
    addEducation:    (uid, data) => post(`/users/${uid}/education`, data),
    updateEducation: (uid, edid, data) => put(`/users/${uid}/education/${edid}`, data),
    deleteEducation: (uid, edid) => del(`/users/${uid}/education/${edid}`),

    // Follow
    follow:      (uid) => post(`/users/${uid}/follow`, {}),
    unfollow:    (uid) => del(`/users/${uid}/follow`),
    getFollowers:(uid) => get(`/users/${uid}/followers`),
    getFollowing:(uid) => get(`/users/${uid}/following`),

    // Analytics
    recordView: (uid) => post(`/users/${uid}/view`, {}),
  },

  // ── Posts ──────────────────────────────────────────────────────────────────
  posts: {
    list:    (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return get(`/posts${qs ? `?${qs}` : ""}`);
    },
    get:     (postId) => get(`/posts/${postId}`),
    create:  (data)   => post("/posts", data),
    delete:  (postId) => del(`/posts/${postId}`),
    like:    (postId, userId) => post(`/posts/${postId}/like`, { userId }),
    unlike:  (postId, userId) => del(`/posts/${postId}/like`, { body: JSON.stringify({ userId }) }),
    comment: (postId, data) => post(`/posts/${postId}/comments`, data),
    search:  (q) => get(`/posts/search?q=${encodeURIComponent(q)}`),
  },

  // ── Connections ────────────────────────────────────────────────────────────
  connections: {
    list:        (uid, status = "accepted") => get(`/connections/${uid}?status=${status}`),
    requests:    (uid) => get(`/connections/${uid}/requests`),
    suggestions: (uid, limit = 10) => get(`/connections/${uid}/suggestions?limit=${limit}`),
    send:        (data) => post("/connections/request", data),
    accept:      (connectionId) => put(`/connections/${connectionId}/accept`, {}),
    reject:      (connectionId) => put(`/connections/${connectionId}/reject`, {}),
    status:      (uid1, uid2) => get(`/connections/status/${uid1}/${uid2}`),
  },

  // ── Jobs / Opportunities ───────────────────────────────────────────────────
  jobs: {
    list:   (params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return get(`/jobs${qs ? `?${qs}` : ""}`);
    },
    get:    (jobId) => get(`/jobs/${jobId}`),
    create: (data)  => post("/jobs", data),
    update: (jobId, data) => put(`/jobs/${jobId}`, data),
    delete: (jobId) => del(`/jobs/${jobId}`),
    apply:  (jobId, data) => post(`/jobs/${jobId}/apply`, data),
    save:   (jobId, userId) => post(`/jobs/${jobId}/save`, { userId }),
    unsave: (jobId, userId) => del(`/jobs/${jobId}/save?userId=${userId}`),
  },

  // ── Messages ───────────────────────────────────────────────────────────────
  messages: {
    conversations: (uid) => get(`/messages/conversations/${uid}`),
    thread:        (uid1, uid2) => get(`/messages/thread/${uid1}/${uid2}`),
    send:          (data) => post("/messages", data),
    markRead:      (conversationId, uid) => put(`/messages/read/${conversationId}/${uid}`, {}),
    unreadCount:   (uid) => get(`/messages/unread-count/${uid}`),
  },

  // ── Notifications ──────────────────────────────────────────────────────────
  notifications: {
    list:    (uid, params = {}) => {
      const qs = new URLSearchParams(params).toString();
      return get(`/notifications/${uid}${qs ? `?${qs}` : ""}`);
    },
    markRead:    (notificationId) => put(`/notifications/${notificationId}/read`, {}),
    markAllRead: (uid) => put(`/notifications/${uid}/read-all`, {}),
    unreadCount: (uid) => get(`/notifications/${uid}/unread-count`),
  },
};

// ── Raw request export for one-off custom calls ───────────────────────────────
export { request as rawRequest, get as apiGet, post as apiPost };