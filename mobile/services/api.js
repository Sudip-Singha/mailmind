import * as SecureStore from "expo-secure-store";

const BASE = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

// ─── Token Management ─────────────────────────────────────────────
export const TokenStore = {
  async get() {
    return SecureStore.getItemAsync("access_token");
  },
  async set(token) {
    return SecureStore.setItemAsync("access_token", token);
  },
  async getRefresh() {
    return SecureStore.getItemAsync("refresh_token");
  },
  async setRefresh(token) {
    return SecureStore.setItemAsync("refresh_token", token);
  },
  async clear() {
    await SecureStore.deleteItemAsync("access_token");
    await SecureStore.deleteItemAsync("refresh_token");
  },
};

// ─── Core fetch wrapper ───────────────────────────────────────────
async function request(path, options = {}, retry = true) {
  const token = await TokenStore.get();
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  // Auto-refresh on 401
  if (res.status === 401 && retry) {
    const refresh = await TokenStore.getRefresh();
    if (refresh) {
      const refreshRes = await fetch(`${BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (refreshRes.ok) {
        const data = await refreshRes.json();
        await TokenStore.set(data.access_token);
        await TokenStore.setRefresh(data.refresh_token);
        return request(path, options, false); // retry once
      }
    }
    throw new APIError(401, "Session expired. Please sign in again.");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new APIError(res.status, err.detail || "Request failed");
  }

  return res.json();
}

export class APIError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const get  = (path, params) => {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return request(path + qs);
};
const post   = (path, body) => request(path, { method: "POST",   body: JSON.stringify(body) });
const patch  = (path, body) => request(path, { method: "PATCH",  body: JSON.stringify(body) });
const del    = (path)        => request(path, { method: "DELETE" });

// ─── Auth ─────────────────────────────────────────────────────────
export const api = {
  auth: {
    signup:  (b) => post("/auth/signup", b),
    signin:  (b) => post("/auth/signin", b),
    signout: ()  => TokenStore.clear(),
  },

  // ─── Accounts ───────────────────────────────────────────────────
  accounts: {
    list:    ()              => get("/accounts"),
    connect: (b)             => post("/accounts", b),
    sync:    (id)            => post(`/accounts/${id}/sync`),
    remove:  (id)            => del(`/accounts/${id}`),
  },

  // ─── Emails ─────────────────────────────────────────────────────
  emails: {
    list:    (params)        => get("/emails", params),
    stats:   ()              => get("/emails/stats"),
    get:     (id)            => get(`/emails/${id}`),
    star:    (id)            => patch(`/emails/${id}/star`),
    archive: (id)            => patch(`/emails/${id}/archive`),
    markRead:(id, v=true)    => patch(`/emails/${id}/read`, { is_read: v }),
    delete:  (id)            => del(`/emails/${id}`),
  },

  // ─── AI ─────────────────────────────────────────────────────────
  ai: {
    generateReply: (email_id, tone = "professional") =>
      post("/ai/generate-reply", { email_id, tone }),
    credits: () => get("/ai/credits"),
  },

  // ─── Drafts ─────────────────────────────────────────────────────
  drafts: {
    list:    (status)       => get("/drafts", status ? { status } : {}),
    get:     (id)           => get(`/drafts/${id}`),
    approve: (draft_id, edited_reply) =>
      post("/drafts/approve", { draft_id, edited_reply: edited_reply || null }),
    discard: (id)           => del(`/drafts/${id}`),
  },

  // ─── Profile ────────────────────────────────────────────────────
  profile: {
    get:     ()             => get("/profile"),
    update:  (b)            => patch("/profile", b),
    upgrade: ()             => post("/profile/upgrade"),
  },
};
