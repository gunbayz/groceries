/* ============================================================
   sync.js — offline-first store with optional Supabase sync.
   No dependencies: plain fetch against the Supabase REST API.
   Strategy: last-write-wins on a single JSON document per room,
   with an updated_at timestamp. Polls while the tab is visible.
   ============================================================ */

const LS_STATE = "groceries.state.v1";
const LS_CFG = "groceries.sync.v1";

export const CFG = {
  get() {
    try { return JSON.parse(localStorage.getItem(LS_CFG)) || {}; }
    catch { return {}; }
  },
  set(cfg) { localStorage.setItem(LS_CFG, JSON.stringify(cfg)); },
  clear() { localStorage.removeItem(LS_CFG); }
};

export function loadLocal() {
  try { return JSON.parse(localStorage.getItem(LS_STATE)); }
  catch { return null; }
}
export function saveLocal(state) {
  localStorage.setItem(LS_STATE, JSON.stringify(state));
}

function isConfigured(c) {
  return !!(c && c.url && c.key && c.room);
}

function endpoint(c) {
  return `${c.url.replace(/\/+$/, "")}/rest/v1/grocery_state`;
}
function headers(c, extra = {}) {
  return {
    apikey: c.key,
    Authorization: `Bearer ${c.key}`,
    "Content-Type": "application/json",
    ...extra
  };
}

export class Sync extends EventTarget {
  constructor() {
    super();
    this.cfg = CFG.get();
    this.status = isConfigured(this.cfg) ? "connecting" : "off";
    this.timer = null;
    this.pushTimer = null;
    this.lastPushedAt = 0;
    this.suspended = false;
  }

  get enabled() { return isConfigured(this.cfg); }

  configure(cfg) {
    this.cfg = cfg;
    CFG.set(cfg);
    this.stop();
    if (this.enabled) { this.setStatus("connecting"); this.start(); }
    else this.setStatus("off");
  }

  disconnect() {
    CFG.clear();
    this.cfg = {};
    this.stop();
    this.setStatus("off");
  }

  setStatus(s, detail) {
    this.status = s;
    this.dispatchEvent(new CustomEvent("status", { detail: { status: s, detail } }));
  }

  start() {
    if (!this.enabled) return;
    this.pull();
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (document.visibilityState === "visible" && !this.suspended) this.pull();
    }, 6000);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.pull();
    });
    window.addEventListener("online", () => this.pull());
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  async pull() {
    if (!this.enabled || !navigator.onLine) return;
    const c = this.cfg;
    try {
      const url = `${endpoint(c)}?room=eq.${encodeURIComponent(c.room)}&select=payload,updated_at`;
      const res = await fetch(url, { headers: headers(c) });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      const rows = await res.json();
      this.setStatus("ok");
      if (!rows.length) return;
      const remote = rows[0];
      const remoteAt = new Date(remote.updated_at).getTime();
      const local = loadLocal();
      const localAt = local?.updatedAt || 0;
      if (remoteAt > localAt + 500 && remote.payload) {
        this.dispatchEvent(new CustomEvent("remote", {
          detail: { ...remote.payload, updatedAt: remoteAt }
        }));
      }
    } catch (e) {
      this.setStatus("err", String(e.message || e));
    }
  }

  /** Debounced push of the full state document. */
  push(state) {
    if (!this.enabled) return;
    clearTimeout(this.pushTimer);
    this.pushTimer = setTimeout(() => this._push(state), 600);
  }

  async _push(state) {
    if (!this.enabled || !navigator.onLine) return;
    const c = this.cfg;
    try {
      const body = JSON.stringify([{
        room: c.room,
        payload: { list: state.list, catalog: state.catalog, done: state.done },
        updated_at: new Date().toISOString()
      }]);
      const res = await fetch(`${endpoint(c)}?on_conflict=room`, {
        method: "POST",
        headers: headers(c, { Prefer: "resolution=merge-duplicates,return=minimal" }),
        body
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      this.setStatus("ok");
    } catch (e) {
      this.setStatus("err", String(e.message || e));
    }
  }
}
