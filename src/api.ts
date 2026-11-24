// The app's link to the backend (server/). Off unless VITE_API_URL is set at build time: without it the app
// runs entirely on the in-browser mocks (the demo). With it, the server is the source of truth: every money
// action is an API call, then the app reloads its State from GET /v1/state.
import { store } from './store';
import { RailError } from './rails/mock';
import type { State } from './model';

const base = () => (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');
const TOKEN_KEY = 'savvybee.api.token';

export const api = {
  get on() { return !!base(); },
  token(): string { try { return localStorage.getItem(TOKEN_KEY) ?? ''; } catch { return ''; } },
  setToken(t: string) { try { t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

/**
 * Calls the API. Money-moving POSTs get a fresh Idempotency-Key per attempt, so a retry after a network error
 * can never move money twice. Errors come back as RailError(code, message), which the screens already show.
 */
export async function call<T = any>(method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown, opts: { money?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  const t = api.token();
  if (t) headers.authorization = `Bearer ${t}`;
  if (opts.money) headers['idempotency-key'] = crypto.randomUUID();
  let res: Response;
  try {
    res = await fetch(`${base()}/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new RailError('network', 'Could not reach Savvy Bee. Check your connection and try again.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) api.setToken('');
    throw new RailError(json?.error?.code ?? 'error', json?.error?.message ?? `Something went wrong (${res.status})`);
  }
  return json as T;
}

/** Fields only the app knows (UI state and demo-only features). A server refresh keeps them. */
function keepLocal(server: State, local: State): State {
  const prices = new Map(local.holdings.map((h) => [h.ticker, h.price]));
  return {
    ...server,
    v: local.v, stage: local.stage, // onboarding screens decide where the user is
    dark: local.dark, chaos: false, hide: local.hide, done: local.done,
    circles: local.circles, // Hive is not in the backend yet
    holdings: server.holdings.map((h) => ({ ...h, price: prices.get(h.ticker) ?? h.price })), // no market prices on the server yet
    user: { ...server.user, pin: local.user.pin, faceId: local.user.faceId, floorSet: local.user.floorSet, addressFile: local.user.addressFile },
  };
}

let syncing = false;
/** Reloads everything from the server into the store. */
export async function refresh() {
  if (!api.on || !api.token()) return;
  const { state } = await call<{ state: State }>('GET', '/state');
  syncing = true;
  try { store.replace(keepLocal(state, store.get())); } finally { syncing = false; }
  last = snapshot(store.get());
}

// ---------- background push for edits the screens write straight into the store ----------
// Profile, Safety Floor, payday, budgets, wallet freeze and new goals. Money never moves this way.
type Snap = { profile: string; budgets: string; frozen: boolean; goals: Set<string>; paused: Map<string, number> };
const snapshot = (s: State): Snap => ({
  profile: JSON.stringify({ name: s.user.name, email: s.user.email, floor: s.user.floor, payday: s.payday }),
  budgets: JSON.stringify(s.budgets ?? {}), frozen: !!s.frozen,
  goals: new Set(s.goals.map((g) => g.id)), paused: new Map(s.goals.map((g) => [g.id, g.pausedCycles])),
});
let last: Snap | null = null;

export function startSync() {
  if (!api.on) return;
  last = snapshot(store.get());
  store.subscribe(() => {
    if (syncing || !api.token() || !last) return;
    const s = store.get(), now = snapshot(s), prev = last;
    last = now;
    const jobs: Promise<unknown>[] = [];
    if (now.profile !== prev.profile) jobs.push(call('PATCH', '/me', { name: s.user.name || undefined, email: s.user.email || undefined, floor: s.user.floor, payday: s.payday }));
    if (now.budgets !== prev.budgets) jobs.push(call('PUT', '/budgets', s.budgets ?? {}));
    if (now.frozen !== prev.frozen) jobs.push(call('POST', '/wallet/freeze', { frozen: now.frozen }));
    for (const g of s.goals) {
      if (!prev.goals.has(g.id)) jobs.push(call('POST', '/goals', { name: g.name, target: g.target, color: g.color, monthly: g.monthly, day: g.day, due: g.due, lockedUntil: g.lockedUntil }));
      else if (prev.paused.get(g.id) !== g.pausedCycles) jobs.push(call('PATCH', `/goals/${g.id}`, { pausedCycles: g.pausedCycles }));
    }
    if (jobs.length) Promise.all(jobs).then(refresh).catch((e) => console.warn('sync failed', e?.message));
  });
}

// ---------- sign in ----------
export async function otpStart(phone: string) {
  return call<{ challengeId: string; expiresInSec: number }>('POST', '/auth/otp/start', { phone: '0' + phone });
}
export async function otpVerify(challengeId: string, code: string) {
  const r = await call<{ token: string; isNew: boolean; user: { hasPin: boolean } }>('POST', '/auth/otp/verify', { challengeId, code });
  api.setToken(r.token);
  // The transaction PIN lives on the server now. Until the app has its own PIN screen, register the local one.
  if (!r.user.hasPin) await call('PUT', '/me/pin', { pin: store.get().user.pin || '1234' });
  await refresh();
  return r;
}
