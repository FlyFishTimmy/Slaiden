// Slaiden's cloud save: one small Durable Object per room code.
//
// It does two things the browsers can't do on their own:
// 1. Keeps the room's save safe even when both of you are offline or a
//    browser is wiped. It merges saves exactly like the game does (same code),
//    so nothing either of you did is ever lost.
// 2. Hands out a short "it's my turn to spend" lock, one at a time, so two
//    purchases at the same moment can't both use the same coins. The second
//    one waits a moment, then sees the balance the first one left.
//
// Movement, chat and emotes don't come here: they stay peer-to-peer.
//
// Requests are POST with a text/plain JSON body (that avoids a CORS preflight):
//   /room/<code>/save    { save }          -> { save }           merge in, get the merged save back
//   /room/<code>/lock    { save }          -> { token, save }    wait for the lock (or { busy: true })
//   /room/<code>/unlock  { token, save }   -> { save }           merge in and release

import { merge, sanitize, emptySave } from '../src/core/save.js';

const LEASE_MS = 6000;   // a lock not released by then (closed tab) expires
const WAIT_MS = 8000;    // how long a lock request waits in line before giving up
const MAX_BYTES = 2_000_000;
// A world's save may not grow past this (the store refuses a single value over 2 MB, and a
// world that couldn't be stored would stop saving). A real world after years is far smaller.
const MAX_SAVE = 1_500_000;
// Cost safety: this runs on Cloudflare's free plan, which simply refuses requests
// past its daily limits (100k) and never bills. On top of that, one room may make
// at most this many requests a day, so even a stuck loop can't eat the allowance.
// Two people playing all day use a few thousand.
const ROOM_DAILY_CAP = 15000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    if (url.pathname === '/' || url.pathname === '/health') return json({ ok: true, game: 'slaiden' });
    const m = url.pathname.match(/^\/room\/([A-Z]+-[A-Z]+-\d{6})\/(save|lock|unlock)$/i);
    if (!m) return json({ error: 'not found' }, 404);
    if (req.method !== 'POST') return json({ error: 'use POST' }, 405);
    if (Number(req.headers.get('Content-Length') || 0) > MAX_BYTES) return json({ error: 'too big' }, 413);
    // Content-Length can be left out (a chunked upload), so measure what actually came.
    const body = await req.text();
    if (body.length > MAX_BYTES) return json({ error: 'too big' }, 413);
    const stub = env.WORLDS.get(env.WORLDS.idFromName(m[1].toUpperCase()));
    const res = await stub.fetch(new Request(`https://room/${m[2]}`, { method: 'POST', body }));
    return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/json', ...CORS } });
  },
};

export class World {
  constructor(ctx) {
    this.ctx = ctx;
    this.save = null;
    this.lock = null;       // { token, until }
    this.queue = [];        // waiting lock requests, in order
    this.watch = null;
    this.day = '';
    this.count = 0;
  }

  async load() {
    if (!this.save) this.save = sanitize((await this.ctx.storage.get('save')) || emptySave());
    return this.save;
  }

  async absorb(raw) {
    if (!raw) return;
    const result = merge(await this.load(), sanitize(raw));
    if (result.changed) {
      if (JSON.stringify(result.save).length > MAX_SAVE) return; // would be too big to store: keep what we have
      this.save = result.save;
      await this.ctx.storage.put('save', this.save);
    }
  }

  free() { return !this.lock || this.lock.until < Date.now(); }

  grant() {
    this.lock = { token: crypto.randomUUID(), until: Date.now() + LEASE_MS };
    return this.lock.token;
  }

  release() {
    this.lock = null;
    this.kick();
  }

  /** Hands the lock straight to the next one in line (so a newcomer can't sneak in between). */
  kick() {
    if (!this.queue.length) return;
    if (this.free()) {
      const next = this.queue.shift();
      clearTimeout(next.timer);
      next.resolve(this.grant());
    }
    // still held (or more waiting): look again shortly, which also catches an expired lease
    if (this.queue.length && !this.watch) {
      this.watch = setInterval(() => {
        this.kick();
        if (!this.queue.length) { clearInterval(this.watch); this.watch = null; }
      }, 200);
    }
  }

  async fetch(req) {
    const op = new URL(req.url).pathname.slice(1);
    const day = new Date().toISOString().slice(0, 10);
    if (day !== this.day) { this.day = day; this.count = 0; }
    if (++this.count > ROOM_DAILY_CAP) return json({ error: 'daily limit, back tomorrow' }, 429);
    let body;
    try { body = JSON.parse(await req.text() || '{}'); } catch { return json({ error: 'bad json' }, 400); }

    if (op === 'save') {
      await this.absorb(body.save);
      return json({ save: this.save });
    }

    if (op === 'lock') {
      const token = this.free() && !this.queue.length ? this.grant() : await new Promise((resolve) => {
        const entry = { resolve };
        entry.timer = setTimeout(() => { this.queue = this.queue.filter((e) => e !== entry); resolve(null); }, WAIT_MS);
        this.queue.push(entry);
        this.kick();
      });
      if (!token) return json({ busy: true });
      await this.absorb(body.save);
      return json({ token, save: this.save });
    }

    if (op === 'unlock') {
      await this.absorb(body.save);
      if (this.lock && this.lock.token === body.token) this.release();
      return json({ save: this.save });
    }

    return json({ error: 'not found' }, 404);
  }
}
