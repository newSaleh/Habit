/* خزنة التدوين: تشفير النص عند التصدير وفكّه عند الاستيراد.
 *
 * الصيغة ADAH-JOURNAL-1 (موثّقة في README ليمكن فكّها بأي أداة أخرى):
 *   المفتاح = PBKDF2-HMAC-SHA256(كلمة السر بعد التوحيد، salt، الدورات) ← 256 بت
 *   النص    = AES-256-GCM(iv = 96 بت عشوائي لكل تصدير، AAD = "ADAH-JOURNAL-1")
 *   المحتوى = JSON مضغوط بـ deflate-raw (أو بلا ضغط إن لم يدعمه المتصفح)
 *
 * كلمة السر نفسها لا تُحفظ أبدًا. ما يُحفظ في IndexedDB مفتاح مشتق «غير قابل للاستخراج»،
 * حتى يعمل التصدير بضغطة واحدة دون كتابتها كل مرة.
 */
(() => {
  'use strict';
  const FORMAT = 'ADAH-JOURNAL-1';
  const ITER = 600000; // توصية OWASP لـ PBKDF2-SHA256
  const te = new TextEncoder(), td = new TextDecoder();

  const b64 = (u8) => {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const unb64 = (s) => Uint8Array.from(atob(String(s).replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  const fail = (code) => Object.assign(new Error(code), { code });

  // توحيد كلمة السر: ١٢٣ = 123، وأشكال الحرف نفسها، ودون مسافات في الأطراف
  const normPass = (p) => String(p).normalize('NFKC')
    .replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776).trim();

  async function pump(u8, stream) {
    return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());
  }

  async function derive(password, salt, iter) {
    const base = await crypto.subtle.importKey('raw', te.encode(normPass(password)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, base,
      { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  /* ---------- حفظ المفتاح المشتق على الجهاز ---------- */
  const idb = () => new Promise((res, rej) => {
    const r = indexedDB.open('adah-vault', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  async function kv(mode, fn) {
    const db = await idb();
    try {
      return await new Promise((res, rej) => {
        const tx = db.transaction('kv', mode), rq = fn(tx.objectStore('kv'));
        tx.oncomplete = () => res(rq.result); tx.onerror = tx.onabort = () => rej(tx.error);
      });
    } finally { db.close(); }
  }

  let cur = null; // { key, salt (base64), iter }
  const use = async (v) => {
    cur = v;
    try { await kv('readwrite', (s) => s.put(v, 'journal')); return true; } catch { return false; } // يبقى في الذاكرة لهذه الجلسة
  };

  const V = {
    FORMAT,
    supported: !!(window.crypto && crypto.subtle && window.indexedDB),
    loaded: false,
    get has() { return !!cur; },
    async setPassword(password) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      return use({ key: await derive(password, salt, ITER), salt: b64(salt), iter: ITER });
    },
    async clear() { cur = null; try { await kv('readwrite', (s) => s.delete('journal')); } catch { /* لا شيء محفوظ */ } },

    async seal(text) {
      await V.ready;
      if (!cur) throw fail('nokey');
      let body = te.encode(text), zip = 'none';
      if (typeof CompressionStream !== 'undefined') {
        try { body = await pump(body, new CompressionStream('deflate-raw')); zip = 'deflate-raw'; } catch { /* بلا ضغط */ }
      }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(FORMAT) }, cur.key, body);
      return { format: FORMAT, iter: cur.iter, salt: cur.salt, iv: b64(iv), zip, data: b64(new Uint8Array(ct)) };
    },

    // بلا كلمة سر: يجرّب مفتاح هذا الجهاز. ومع كلمة صحيحة على جهاز جديد يعتمد مفتاحها للتصدير القادم
    async open(pkg, password) {
      await V.ready;
      if (pkg.format !== FORMAT) throw fail('format');
      let key, fresh = null;
      if (password === undefined) {
        if (!cur || cur.salt !== pkg.salt || cur.iter !== pkg.iter) throw fail('password');
        key = cur.key;
      } else {
        if (!(pkg.iter >= 1000 && pkg.iter <= 1e7)) throw fail('format');
        key = await derive(password, unb64(pkg.salt), pkg.iter);
        fresh = { key, salt: pkg.salt, iter: pkg.iter };
      }
      let body;
      try {
        body = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(pkg.iv), additionalData: te.encode(FORMAT) }, key, unb64(pkg.data)));
      } catch { throw fail('password'); }
      if (pkg.zip === 'deflate-raw') body = await pump(body, new DecompressionStream('deflate-raw'));
      if (fresh && !cur && pkg.iter >= ITER) await use(fresh);
      return td.decode(body);
    },
  };

  V.ready = (V.supported ? kv('readonly', (s) => s.get('journal')) : Promise.resolve(null))
    .then((v) => { if (v && !cur) cur = v; }, () => {})
    .then(() => { V.loaded = true; });

  window.AdahVault = V;
})();
