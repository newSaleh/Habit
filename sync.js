/* المزامنة: الجوال واللابتوب ببيانات واحدة، برمز واحد من 16 رقمًا (كما في «تماريني»).
 *
 * - تُشفَّر البيانات هنا قبل أن تخرج (AES-256-GCM) بمفتاح مشتق من الرمز. الرمز نفسه لا يغادر الجهاز.
 * - ما تراه قاعدة البيانات: معرّف مشتق من الرمز، وتواريخ، وأسماء حقول عامة، وقيم لا تُقرأ.
 * - الشكل: {id}/ver/{يوم} = وقت آخر تغيير، و{id}/days/{يوم}/{حقل} = القيمة مشفّرة. ويوم META للعادات والإعدادات.
 * - هذا الملف لا يعرف شيئًا عن العادات: app.js يعطيه قائمة «يوم/حقل ← نص» ويستقبل مثلها.
 */
(() => {
  'use strict';
  const URL_BASE = 'https://qari-a10ce-default-rtdb.firebaseio.com/training/'; // القسم المسموح به في قواعد Firebase؛ والمعرّف يختلف عن معرّف «تماريني» ولو كان الرمز واحدًا
  const SALT = 'habit-sync-v1', ITER = 600000;
  const META = '0000-00-00';
  const K = { code: 'adah-sync-code', q: 'adah-sync-q', ver: 'adah-sync-ver', seen: 'adah-sync-seen' };
  const te = new TextEncoder(), td = new TextDecoder();
  const mem = {}; // احتياط إن امتلأت مساحة المتصفح
  const rd = (k) => { if (k in mem) return mem[k]; try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); delete mem[k]; } catch { mem[k] = v; } };
  const hex = (u8) => [...u8].map((x) => x.toString(16).padStart(2, '0')).join('');
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const fail = (code) => Object.assign(new Error(code), { code });

  async function derive(code) {
    const k = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(SALT), iterations: ITER }, k, 384));
    return { id: hex(b.slice(0, 16)), key: await crypto.subtle.importKey('raw', b.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
  }
  async function enc(c, path, text) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(path) }, c.key, te.encode(text)));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12);
    return b64(out);
  }
  async function dec(c, path, s) {
    const b = unb64(s);
    return td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), additionalData: te.encode(path) }, c.key, b.slice(12)));
  }
  async function net(c, path, opt = {}) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000);
    try {
      const r = await fetch(`${URL_BASE}${c.id}${path}.json`, { cache: 'no-store', signal: stop.signal, ...opt });
      if (r.status === 401 || r.status === 403) throw fail('deny');
      if (!r.ok) throw fail('http');
      return await r.json();
    } finally { clearTimeout(t); }
  }
  // «يوم/حقل ← نص» من أيام مشفّرة. ما لا يُفتح يُتجاهل ولا يمسح شيئًا
  async function openDays(c, days) {
    const out = new Map(), jobs = [];
    for (const d in days || {}) for (const f in days[d] || {}) {
      const p = `${d}/${f}`;
      jobs.push(dec(c, p, days[d][f]).then((v) => out.set(p, v), () => {}));
    }
    await Promise.all(jobs);
    return out;
  }

  let host = null;      // { flat(), apply(map, pending), busy(), onState() }
  let cur = null;       // { id, key }
  let snap = new Map(); // آخر حالة سجّلنا فروقها
  let code = '', state = 'wait', running = null, again = false, fails = 0, timer = 0, gen = 0;

  const setState = (s) => { if (s === state) return; state = s; host?.onState?.(); };
  const pending = () => rd(K.q);
  const later = (ms) => { clearTimeout(timer); timer = setTimeout(cycle, ms); };

  // بعد كل حفظ: ما الذي تغيّر؟ نسجّل أسماء الحقول فقط، وتُقرأ قيمها لحظة الإرسال
  function touch() {
    if (!host) return;
    const now = host.flat();
    if (code) {
      const q = pending(); let n = 0;
      for (const [p, v] of now) if (snap.get(p) !== v) { q[p] = 1; n++; }
      for (const p of snap.keys()) if (!now.has(p)) { q[p] = 1; n++; }
      if (n) { wr(K.q, q); setState('save'); later(700); }
    }
    snap = now;
  }
  const resnap = () => { snap = host.flat(); };

  // الجلب أولًا ثم الإرسال، حتى لا يكتب جهاز متأخر فوق ما هو أحدث منه
  async function cycle() {
    if (!code) return;
    if (running) { again = true; return; }
    const me = running = {}, g = gen;
    again = false; clearTimeout(timer);
    try {
      if (!cur) { const c = await derive(code); if (g !== gen) return; cur = c; }
      const c = cur;
      const V = (await net(c, '/ver')) || {};
      if (g !== gen) return;
      const known = rd(K.ver), ds = Object.keys(V).filter((d) => known[d] !== V[d]);
      if (ds.length) {
        if (host.busy()) { later(4000); return; } // لا نغيّر شيئًا تحت يدك، ولا نرسل قبل أن نرى الجديد
        const days = {};
        if (ds.length > 8) { const all = (await net(c, '/days')) || {}; ds.forEach((d) => { days[d] = all[d]; }); }
        else await Promise.all(ds.map(async (d) => { days[d] = await net(c, `/days/${d}`); }));
        const inc = await openDays(c, days);
        if (g !== gen) return;
        if (host.busy()) { later(4000); return; }
        take(inc);
        const k2 = rd(K.ver); ds.forEach((d) => { k2[d] = V[d]; }); wr(K.ver, k2);
      }
      await push(c, g);
      if (g !== gen) return;
      fails = 0;
      if (Object.keys(pending()).length) again = true; else setState('ok');
    } catch (e) {
      if (g !== gen) return;
      fails++; again = false;
      setState(e.code === 'deny' ? 'deny' : 'down');
      later(Math.min(60000, 4000 * fails));
    } finally {
      if (running === me) { // ربطٌ جديد قد يكون بدأ دورته أثناء هذه
        running = null;
        if (again) { again = false; later(200); }
      }
    }
  }

  // نسخ التدوين التي مرّت على هذا الجهاز: تميّز «نسختي القديمة» من «كتابة جديدة من جهاز آخر»
  const mark = (v) => { try { const o = JSON.parse(v); return `${o.at}:${o.t.length}`; } catch { return ''; } };
  function see(p, v) { const s = rd(K.seen); s[p] = [...(s[p] || []).filter((x) => x !== mark(v)), mark(v)].slice(-4); wr(K.seen, s); }

  function take(inc) {
    const q = pending(), seen = rd(K.seen), now = host.flat(), use = new Map(), clash = new Map();
    for (const [p, v] of inc) {
      const j = p.endsWith('/j');
      if ((now.get(p) || '') === v) { if (j && v) see(p, v); continue; }
      if (!q[p]) use.set(p, v);
      else if (j && v && !(seen[p] || []).includes(mark(v))) { // كُتب اليوم نفسه في جهازين
        if (now.get(p)) clash.set(p, v); // نجمع النصين
        else { use.set(p, v); delete q[p]; wr(K.q, q); } // حُذف هنا وكُتب هناك: المكتوب أولى
      }
      if (j && v) see(p, v);
    }
    if (!use.size && !clash.size) return;
    host.apply(use, clash);
    resnap(); // ما جاء من الخارج لا يُعاد إرساله، والنص المجموع ما زال في قائمة الإرسال
  }

  async function push(c, g) {
    for (;;) {
      const q = pending(), byDay = {};
      for (const p in q) { const i = p.indexOf('/'); (byDay[p.slice(0, i)] = byDay[p.slice(0, i)] || []).push(p); }
      const ds = Object.keys(byDay).slice(0, 40);
      if (!ds.length) return;
      const now = host.flat(), sent = {}, body = {}, jobs = [];
      for (const d of ds) {
        body[`ver/${d}`] = { '.sv': 'timestamp' };
        for (const p of byDay[d]) {
          const v = sent[p] = now.get(p) || '';
          if (p.endsWith('/j') && v) see(p, v);
          jobs.push(enc(c, p, v).then((s) => { body[`days/${p}`] = s; }));
        }
      }
      await Promise.all(jobs);
      if (g !== gen) return;
      const text = JSON.stringify(body);
      await net(c, '', { method: 'PATCH', body: text, keepalive: text.length < 50000 });
      if (g !== gen) return;
      const q2 = pending(), after = host.flat();
      for (const p in sent) if ((after.get(p) || '') === sent[p]) delete q2[p];
      wr(K.q, q2);
      if (Object.keys(sent).some((p) => q2[p])) return; // تغيّر أثناء الإرسال: في الدورة التالية
    }
  }

  const S = {
    META,
    supported: !!(window.crypto && crypto.subtle && window.fetch && window.AbortController),
    get code() { return code; },
    get state() { return state; },
    touch, resnap,
    newCode() { let s = ''; while (s.length < 16) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 250 && s.length < 16) s += x % 10; return s; },
    // رمز «تماريني» إن كان محفوظًا في هذا المتصفح نفسه
    get trainingCode() { try { const c = localStorage.getItem('sy:code') || ''; return /^\d{16}$/.test(c) ? c : ''; } catch { return ''; } },

    // ربط الجهاز: نجلب ما عند الرمز، ثم merge يجمعه مع بيانات هذا الجهاز، ثم يُرسل الناتج
    async link(newCode, { create = false, merge }) {
      if (!S.supported) throw fail('nocrypto');
      const c = await derive(newCode);
      const [V, days] = await Promise.all([net(c, '/ver'), net(c, '/days')]);
      const has = !!(days && Object.keys(days).length);
      if (!has && !create) throw fail('empty');
      const inc = await openDays(c, days);
      if (has && !inc.size) throw fail('read');
      gen++; clearTimeout(timer); code = ''; // لا شيء يُرسل أثناء الدمج
      if (inc.size) merge(inc);
      const now = host.flat(), q = {};
      for (const [p, v] of now) if (inc.get(p) !== v) q[p] = 1;
      for (const [p, v] of inc) if (v && !now.has(p)) q[p] = 1;
      wr(K.seen, {}); for (const [p, v] of inc) if (p.endsWith('/j') && v) see(p, v);
      wr(K.q, q); wr(K.ver, V || {});
      localStorage.setItem(K.code, newCode);
      code = newCode; cur = c; snap = now; fails = 0; state = 'save';
      running = null; cycle();
      return { joined: has };
    },
    stop() {
      gen++; clearTimeout(timer); code = ''; cur = null; running = null; state = 'wait';
      for (const k of Object.values(K)) { delete mem[k]; try { localStorage.removeItem(k); } catch { /* تجاهل */ } }
      host?.onState?.();
    },
    start(h) {
      host = h;
      try { code = localStorage.getItem(K.code) || ''; } catch { /* بلا تخزين */ }
      if (!S.supported) code = '';
      resnap();
      cycle();
      const wake = () => { if (code && !document.hidden) { fails = 0; cycle(); } };
      setInterval(() => { if (!document.hidden && !fails) cycle(); }, 15000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) { if (code && Object.keys(pending()).length) cycle(); } else wake(); });
      window.addEventListener('online', wake);
      // نافذة أخرى في المتصفح نفسه ربطت أو أوقفت
      window.addEventListener('storage', (e) => { if (e.key === K.code && (e.newValue || '') !== code) { gen++; running = null; cur = null; code = e.newValue || ''; host.onState?.(); cycle(); } });
    },
  };
  window.AdahSync = S;
})();
