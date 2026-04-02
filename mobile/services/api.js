import * as SecureStore from "expo-secure-store";

const BASE = process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000";

// Token storage
export const TokenStore = {
  async get()         { try { return await SecureStore.getItemAsync("access_token"); } catch { return null; } },
  async set(t)        { return SecureStore.setItemAsync("access_token", t); },
  async getRefresh()  { try { return await SecureStore.getItemAsync("refresh_token"); } catch { return null; } },
  async setRefresh(t) { return SecureStore.setItemAsync("refresh_token", t); },
  async clear() {
    await SecureStore.deleteItemAsync("access_token").catch(() => {});
    await SecureStore.deleteItemAsync("refresh_token").catch(() => {});
  },
};

export class APIError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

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

  // Token expired - try refresh once
  if (res.status === 401 && retry) {
    const refresh = await TokenStore.getRefresh();
    if (refresh) {
      try {
        const refreshRes = await fetch(`${BASE}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Fix: send as JSON body, not query string
          body: JSON.stringify({ refresh_token: refresh }),
        });
        if (refreshRes.ok) {
          const data = await refreshRes.json();
          await TokenStore.set(data.access_token);
          await TokenStore.setRefresh(data.refresh_token);
          return request(path, options, false); // retry once with new token
        }
      } catch (_) {}
    }
    // Refresh failed - clear tokens so app redirects to signin
    await TokenStore.clear();
    throw new APIError(401, "Session expired. Please sign in again.");
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new APIError(res.status, err.detail || "Request failed");
  }

  return res.json();
}

const get  = (path, params) => {
  const qs = params && Object.keys(params).length
    ? "?" + new URLSearchParams(
        Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== null && v !== undefined))
      ).toString()
    : "";
  return request(path + qs);
};
const post = (path, body) => request(path, { method: "POST",  body: JSON.stringify(body) });
const patch= (path, body) => request(path, { method: "PATCH", body: JSON.stringify(body) });
const del  = (path)        => request(path, { method: "DELETE" });

export const api = {
  auth: {
    signup:  (b) => post("/auth/signup", b),
    signin:  (b) => post("/auth/signin", b),
    signout: ()  => TokenStore.clear(),
  },
  accounts: {
    list:    ()   => get("/accounts"),
    connect: (b)  => post("/accounts", b),
    sync:    (id) => post(`/accounts/${id}/sync`),
    remove:  (id) => del(`/accounts/${id}`),
  },
  emails: {
    list:    (p)           => get("/emails", p),
    stats:   ()            => get("/emails/stats"),
    get:     (id)          => get(`/emails/${id}`),
    star:    (id)          => patch(`/emails/${id}/star`),
    archive: (id)          => patch(`/emails/${id}/archive`),
    markRead:(id, v=true)  => patch(`/emails/${id}/read`, { is_read: v }),
    delete:  (id)          => del(`/emails/${id}`),
  },
  ai: {
    generateReply: (email_id, tone = "professional") =>
      post("/ai/generate-reply", { email_id, tone }),
    credits: () => get("/ai/credits"),
  },
  drafts: {
    list:    (status) => get("/drafts", status ? { status } : {}),
    get:     (id)     => get(`/drafts/${id}`),
    approve: (draft_id, edited_reply) =>
      post("/drafts/approve", { draft_id, edited_reply: edited_reply || null }),
    discard: (id)     => del(`/drafts/${id}`),
  },
  profile: {
    get:     ()  => get("/profile"),
    update:  (b) => patch("/profile", b),
    upgrade: ()  => post("/profile/upgrade"),
  },
};