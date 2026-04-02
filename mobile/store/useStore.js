import { create } from "zustand";
import { api, TokenStore } from "../services/api";

export const useStore = create((set, get) => ({
  // ── Auth state ────────────────────────────────────────────────
  user: null,
  isAuthenticated: false,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  signIn: async (email, password) => {
    const data = await api.auth.signin({ email, password });
    await TokenStore.set(data.access_token);
    await TokenStore.setRefresh(data.refresh_token);
    set({ user: data, isAuthenticated: true });
    return data;
  },

  signUp: async (email, password, full_name) => {
    const data = await api.auth.signup({ email, password, full_name });
    await TokenStore.set(data.access_token);
    await TokenStore.setRefresh(data.refresh_token);
    set({ user: data, isAuthenticated: true });
    return data;
  },

  signOut: async () => {
    await api.auth.signout();
    set({ user: null, isAuthenticated: false, emails: [], accounts: [], drafts: [] });
  },

  // ── Accounts ──────────────────────────────────────────────────
  accounts: [],
  accountsLoading: false,

  loadAccounts: async () => {
    set({ accountsLoading: true });
    try {
      const data = await api.accounts.list();
      set({ accounts: data });
    } finally {
      set({ accountsLoading: false });
    }
  },

  connectAccount: async (form) => {
    const account = await api.accounts.connect(form);
    set((s) => ({ accounts: [...s.accounts, account] }));
    return account;
  },

  syncAccount: async (accountId) => {
    const res = await api.accounts.sync(accountId);
    await get().loadEmails();
    return res;
  },

  removeAccount: async (accountId) => {
    await api.accounts.remove(accountId);
    set((s) => ({ accounts: s.accounts.filter((a) => a.id !== accountId) }));
  },

  // ── Emails ────────────────────────────────────────────────────
  emails: [],
  emailsLoading: false,
  emailStats: { total: 0, unread: 0, urgent: 0 },
  activeFilter: "all",
  searchQuery: "",
  selectedAccountId: null,

  setFilter: (filter) => set({ activeFilter: filter }),
  setSearch: (q) => set({ searchQuery: q }),
  setSelectedAccount: (id) => set({ selectedAccountId: id }),

  loadEmails: async (params = {}) => {
    set({ emailsLoading: true });
    const { activeFilter, searchQuery, selectedAccountId } = get();
    try {
      const query = {
        per_page: 50,
        ...params,
      };
      if (selectedAccountId) query.account_id = selectedAccountId;
      if (searchQuery)       query.search = searchQuery;
      if (activeFilter === "unread")   query.is_read = false;
      if (activeFilter === "starred")  query.is_starred = true;
      if (activeFilter === "urgent")   query.is_urgent = true;
      if (activeFilter !== "all" && activeFilter !== "unread" && activeFilter !== "starred" && activeFilter !== "urgent") {
        query.category = activeFilter;
      }
      const [emails, stats] = await Promise.all([
        api.emails.list(query),
        api.emails.stats(),
      ]);
      set({ emails, emailStats: stats });
    } finally {
      set({ emailsLoading: false });
    }
  },

  starEmail: async (emailId) => {
    const res = await api.emails.star(emailId);
    set((s) => ({
      emails: s.emails.map((e) =>
        e.id === emailId ? { ...e, is_starred: res.is_starred } : e
      ),
    }));
  },

  archiveEmail: async (emailId) => {
    await api.emails.archive(emailId);
    set((s) => ({ emails: s.emails.filter((e) => e.id !== emailId) }));
  },

  deleteEmail: async (emailId) => {
    await api.emails.delete(emailId);
    set((s) => ({ emails: s.emails.filter((e) => e.id !== emailId) }));
  },

  markRead: async (emailId) => {
    await api.emails.markRead(emailId);
    set((s) => ({
      emails: s.emails.map((e) => (e.id === emailId ? { ...e, is_read: true } : e)),
    }));
  },

  // ── AI / Drafts ───────────────────────────────────────────────
  drafts: {},       // keyed by email_id
  aiLoading: {},    // keyed by email_id
  credits: null,

  loadCredits: async () => {
    const data = await api.ai.credits();
    set({ credits: data });
  },

  generateReply: async (emailId, tone = "professional") => {
    set((s) => ({ aiLoading: { ...s.aiLoading, [emailId]: true } }));
    try {
      const draft = await api.ai.generateReply(emailId, tone);
      set((s) => ({
        drafts: { ...s.drafts, [emailId]: draft },
        emails: s.emails.map((e) =>
          e.id === emailId
            ? {
                ...e,
                ai_processed: true,
                category: draft.category ?? e.category,
                is_urgent: draft.is_urgent ?? e.is_urgent,
                is_financial: draft.is_financial ?? e.is_financial,
                is_sensitive: draft.is_sensitive ?? e.is_sensitive,
              }
            : e
        ),
      }));
      await get().loadCredits();
      return draft;
    } finally {
      set((s) => ({ aiLoading: { ...s.aiLoading, [emailId]: false } }));
    }
  },

  approveDraft: async (draftId, editedReply = null) => {
    const res = await api.drafts.approve(draftId, editedReply);
    // Mark draft as sent in local state
    set((s) => {
      const updated = {};
      for (const [eid, d] of Object.entries(s.drafts)) {
        updated[eid] = d.id === draftId ? { ...d, status: "sent" } : d;
      }
      return { drafts: updated };
    });
    return res;
  },

  discardDraft: async (draftId) => {
    await api.drafts.discard(draftId);
    set((s) => {
      const updated = {};
      for (const [eid, d] of Object.entries(s.drafts)) {
        if (d.id !== draftId) updated[eid] = d;
      }
      return { drafts: updated };
    });
  },

  // ── Profile ───────────────────────────────────────────────────
  refreshProfile: async () => {
    const profile = await api.profile.get();
    set((s) => ({ user: { ...s.user, ...profile } }));
    return profile;
  },

  upgradeToProLocal: async () => {
    await api.profile.upgrade();
    set((s) => ({
      user: { ...s.user, plan: "pro", ai_credits_max: 500 },
      credits: s.credits ? { ...s.credits, max: 500, remaining: 500 - (s.credits?.used ?? 0) } : null,
    }));
  },
}));
