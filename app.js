/* عادة — متتبع عادات مبني على علم السلوك
 * كل البيانات تُحفظ في المتصفح (localStorage) وتُستورد/تُصدَّر كملف Excel.
 */
(() => {
  'use strict';

  /* ================= ثوابت ================= */
  const STORE = 'adah-habits-v1';
  const AUTOMATICITY_DAYS = 66; // Lally et al., 2010 — الوسيط
  const COLORS = ['#1F8A5B', '#2F6FDE', '#7C5CE0', '#D9467E', '#E07A2E', '#C9951A', '#12949B', '#5F6672'];
  const EMOJIS = ['📚', '📖', '🏃', '🚶', '💪', '🧘', '💧', '🥗', '🛌', '☀️', '✍️', '🧠', '🕌', '🙏', '🦷', '💊', '📵', '💻', '🎯', '🌱', '🧹', '💰', '🎸', '🗣️', '🚭', '📱', '🍬', '🍔', '🥤', '🎮', '⏳', '🛑'];
  const DAY_LONG = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const DAY_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const DAY_LETTER = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
  const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

  const TEMPLATES = [
    { name: 'القراءة', emoji: '📚', color: '#2F6FDE', stack: 'أتناول العشاء', cue: 'على الكنبة قبل النوم', mini: 'اقرأ صفحة واحدة', identity: 'يقرأ كل يوم' },
    { name: 'ورد القرآن', emoji: '📖', color: '#1F8A5B', stack: 'أصلّي الفجر', cue: 'في مكان صلاتي', mini: 'آية واحدة بتدبّر', identity: 'لا يهجر القرآن' },
    { name: 'الرياضة', emoji: '🏃', color: '#E07A2E', stack: 'أعود من العمل', cue: '6 مساءً في البيت', mini: 'تمرين لمدة 5 دقائق', identity: 'يعتني بجسده' },
    { name: 'شرب الماء', emoji: '💧', color: '#12949B', stack: 'أستيقظ من النوم', cue: 'كوب بجانب السرير', mini: 'كوب ماء واحد', identity: 'يهتم بصحته' },
    { name: 'المشي', emoji: '🚶', color: '#C9951A', stack: 'أتناول الغداء', cue: 'حول الحيّ', mini: 'مشي 5 دقائق', identity: 'نشيط' },
    { name: 'التأمل والتنفس', emoji: '🧘', color: '#7C5CE0', stack: 'أنهي صلاة المغرب', cue: 'في مكان هادئ', mini: '3 أنفاس عميقة', identity: 'هادئ وحاضر الذهن' },
    { name: 'نوم مبكر', emoji: '🛌', color: '#5F6672', stack: 'أصلّي العشاء', cue: 'الجوال خارج الغرفة 10:30 م', mini: 'أطفئ الشاشات قبل النوم بربع ساعة', identity: 'يحترم نومه' },
    { name: 'التدوين اليومي', emoji: '✍️', color: '#D9467E', stack: 'أشرب قهوة الصباح', cue: 'على مكتبي', mini: 'جملة واحدة', identity: 'يعرف نفسه' },
    { type: 'quit', name: 'التدخين', emoji: '🚭', color: '#5F6672', stack: 'أشرب ماء وأمشي دقيقتين', cue: 'بعد الأكل ومع التوتر', identity: 'لا يدخّن' },
    { type: 'quit', name: 'الجوال قبل النوم', emoji: '📱', color: '#7C5CE0', stack: 'أقرأ كتابًا ورقيًا', cue: 'في السرير', identity: 'يحترم نومه' },
    { type: 'quit', name: 'السكريات', emoji: '🍬', color: '#D9467E', stack: 'آكل فاكهة', cue: 'بعد الغداء', mini: 'لقمة واحدة في اليوم', identity: 'يغذّي جسده جيدًا' },
    { type: 'quit', name: 'المشروبات الغازية', emoji: '🥤', color: '#E07A2E', stack: 'أشرب ماء باردًا', cue: 'مع الوجبات', identity: 'يهتم بصحته' },
    { type: 'quit', name: 'أكل الأظافر', emoji: '💅', color: '#12949B', stack: 'أشبك يديّ أو أمسك شيئًا', cue: 'مع التوتر أو الملل', mini: 'أنتبه وأتوقف فورًا', identity: 'هادئ ويعتني بنفسه' },
    { type: 'quit', name: 'التسويف', emoji: '⏳', color: '#C9951A', stack: 'أبدأ دقيقتين فقط', cue: 'عند المهام الصعبة', identity: 'ينجز في وقته' },
  ];
  const isQuit = (h) => h.type === 'quit';

  const PRAISE = [
    'أحسنت! 👏', 'هكذا تُبنى العادات 💪', 'خطوة أقرب لنسختك الأفضل', 'ممتاز — لا تتوقف الآن',
    'عمل جميل ✨', 'رائع! السلسلة تكبر 🔥', 'التزام يستحق الاحترام', 'واحدة أخرى من أجل مستقبلك',
    'هذا هو الاستمرار 🌱', 'أنت تفعلها فعلًا!', 'إنجاز صغير، أثر كبير', 'استمر… أنت في الطريق الصحيح',
  ];
  const MILESTONES = [3, 7, 14, 21, 30, 40, 50, 66, 100, 150, 200, 365];

  /* ================= أدوات ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const todayKey = () => keyOf(new Date());
  const dowOf = (k) => fromKey(k).getDay();
  const daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
  const uid = () => 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const normDigits = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (d) => d.charCodeAt(0) - 1776);
  const fmt = (d, opts) => new Intl.DateTimeFormat('ar-u-nu-latn', opts).format(d);
  const hijri = (d) => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long' }).format(d); } catch { return ''; } };

  function countHabits(n) {
    if (n === 1) return 'عادة واحدة';
    if (n === 2) return 'عادتان';
    if (n >= 3 && n <= 10) return `${n} عادات`;
    return `${n} عادة`;
  }
  function countDays(n) {
    if (n === 1) return 'يوم واحد';
    if (n === 2) return 'يومان';
    if (n >= 3 && n <= 10) return `${n} أيام`;
    return `${n} يومًا`;
  }

  /* ================= الحالة ================= */
  const defaultState = () => ({ v: 1, habits: [], log: {}, settings: { weekStart: 6, theme: 'auto', sound: 'on', backupEvery: 3, lastExport: null, snoozeUntil: null, saveMode: 'share', shortcutName: 'حفظ عادة', tipsOff: [] } });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE));
      if (s && Array.isArray(s.habits)) {
        s.log = s.log || {};
        s.settings = { ...defaultState().settings, ...(s.settings || {}) };
        return s;
      }
    } catch { /* تجاهل */ }
    return defaultState();
  }
  let state = load();
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); }
    catch { toast('تعذّر الحفظ في المتصفح', 'صدّر نسخة Excel احتياطًا'); }
  }

  const ui = { tab: 'today', date: todayKey(), weekOff: 0, weekAnim: '', period: 'week', lastToday: todayKey(), pillOn: null, celebrated: new Set() };
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= منطق العادات ================= */
  const habitById = (id) => state.habits.find((h) => h.id === id);
  // عادات الإقلاع: ✓ تلقائيًا كل يوم، إلا إن سُجّلت «زلّة»
  // الأرشفة: العادة تتوقف من تاريخ الأرشفة، ويبقى سجلها السابق. فترات الأرشفة السابقة في h.off
  const active = (h, k) => !(h.archived && k >= h.archived) && !(h.off || []).some(([a, b]) => k >= a && k < b);
  const live = () => state.habits.filter((h) => !h.archived);
  const statusOf = (h, k) => {
    if (!active(h, k)) return null;
    const v = state.log[k] && state.log[k][h.id];
    if (h.type === 'quit') return v === 'slip' || k < h.created || k > todayKey() ? null : v === 'mini' ? 'mini' : 'done';
    return v || null;
  };
  const isDone = (h, k) => !!statusOf(h, k);
  const scheduled = (h, k) => k >= h.created && active(h, k) && h.days.includes(dowOf(k));

  function setStatus(h, k, st) {
    if (isQuit(h)) st = st === 'mini' ? 'mini' : st ? null : 'slip'; // ✓ نظيف · ½ ضمن الحد · ✗ زلّة
    if (st) { (state.log[k] = state.log[k] || {})[h.id] = st; }
    else if (state.log[k]) { delete state.log[k][h.id]; if (!Object.keys(state.log[k]).length) delete state.log[k]; }
    save();
  }

  function currentStreak(h) {
    const t = todayKey();
    let k = t, n = 0;
    while (k >= h.created) {
      if (isDone(h, k)) n++;
      else if (scheduled(h, k) && k !== t) break;
      k = addDays(k, -1);
    }
    return n;
  }
  function bestStreak(h) {
    const t = todayKey();
    let best = 0, cur = 0;
    for (let k = h.created; k <= t; k = addDays(k, 1)) {
      if (isDone(h, k)) { cur++; if (cur > best) best = cur; }
      else if (scheduled(h, k) && k !== t) cur = 0;
    }
    return best;
  }
  function totalDone(h) {
    if (isQuit(h)) {
      const t = todayKey();
      if (t < h.created) return 0;
      let n = 0; // الأيام النظيفة أو ضمن الحد، دون أيام الأرشفة والزلّات
      for (let k = h.created; k <= t; k = addDays(k, 1)) if (isDone(h, k)) n++;
      return n;
    }
    let n = 0;
    for (const k in state.log) if (state.log[k][h.id]) n++;
    return n;
  }
  function rangeStats(from, to, habits = state.habits) {
    const t = todayKey();
    let done = 0, missed = 0, pending = 0;
    for (let k = from; k <= to; k = addDays(k, 1)) {
      for (const h of habits) {
        if (isDone(h, k)) { done++; continue; }
        if (!scheduled(h, k)) continue;
        if (k === t && !isQuit(h)) pending++; else missed++;
      }
    }
    return { done, missed, pending, total: done + missed + pending };
  }
  function dayCounts(k) {
    const sched = state.habits.filter((h) => scheduled(h, k));
    const extra = state.habits.filter((h) => !scheduled(h, k) && isDone(h, k)).length;
    const done = sched.filter((h) => isDone(h, k)).length;
    return { total: sched.length, done, extra };
  }
  const earliestStart = () => state.habits.reduce((m, h) => (h.created < m ? h.created : m), todayKey());

  // سلسلة «الأيام الكاملة»: أيام متتالية أُنجزت فيها كل العادات المجدولة.
  // اليوم الحالي لا يكسرها ما دام لم ينتهِ، وأيام الراحة لا تكسرها.
  function perfectStreak() {
    const t = todayKey(), start = earliestStart();
    let k = t, n = 0;
    while (k >= start) {
      const c = dayCounts(k);
      if (c.total > 0) {
        if (c.done >= c.total) n++;
        else if (k !== t) break;
      }
      k = addDays(k, -1);
    }
    return n;
  }
  function bestPerfectStreak() {
    const t = todayKey();
    let best = 0, cur = 0;
    for (let k = earliestStart(); k <= t; k = addDays(k, 1)) {
      const c = dayCounts(k);
      if (!c.total) continue;
      if (c.done >= c.total) { cur++; if (cur > best) best = cur; }
      else if (k !== t) cur = 0;
    }
    return best;
  }

  /* ================= السمة ================= */
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const THEME_BG = { light: '#F5F4EF', dim: '#1F2125', dark: '#0E0F10' };
  function applyTheme() {
    const t = state.settings.theme;
    // «تلقائي» يتبع الجوال: نهارًا فاتح، وليلًا الليلي الواضح
    const mode = t === 'auto' ? (mq.matches ? 'dim' : 'light') : (THEME_BG[t] ? t : 'light');
    document.documentElement.dataset.theme = mode;
    const meta = document.getElementById('meta-theme');
    if (meta) meta.setAttribute('content', THEME_BG[mode]);
  }

  mq.addEventListener?.('change', applyTheme);

  /* ================= مكونات صغيرة ================= */
  const ICON = {
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
    chevR: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    chevL: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',
    cloud: '<svg viewBox="0 0 24 24"><path d="M7 18.5h10.5a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.6 9.1 4.75 4.75 0 0 0 7 18.5z"/><path d="M12 10.5v5.5m0 0l-2.4-2.4m2.4 2.4l2.4-2.4"/></svg>',
    upload: '<svg viewBox="0 0 24 24"><path d="M12 15V4m0 0L8 8m4-4l4 4M5 19h14"/></svg>',
    sheet: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 10h16M10 4v16"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/></svg>',
  };

  function ring(pct, size = 'big', label = '') {
    const r = size === 'big' ? 50 : 12;
    const sw = size === 'big' ? 10 : 3.5;
    const box = (r + sw) * 2;
    const c = 2 * Math.PI * r;
    const off = c * (1 - Math.max(0, Math.min(1, pct)));
    return `<svg viewBox="0 0 ${box} ${box}" aria-hidden="true">
      <circle class="track" cx="${box / 2}" cy="${box / 2}" r="${r}" fill="none" stroke-width="${sw}"/>
      <circle class="bar" cx="${box / 2}" cy="${box / 2}" r="${r}" fill="none" stroke-width="${sw}" stroke-linecap="round"
        style="--len:${c.toFixed(2)}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${pct <= 0 ? c.toFixed(2) : off.toFixed(2)}" ${pct <= 0 ? 'opacity="0"' : ''}/>
    </svg>${label}`;
  }

  /* ================= العرض: اليوم ================= */
  function heroCopy(done, total, isToday) {
    const left = total - done;
    if (!total) return { title: 'لا عادات مجدولة لهذا اليوم', desc: 'يوم راحة — أو أنجز عادة إضافية من الأسفل.' };
    if (!isToday) {
      return left === 0
        ? { title: 'كان يومًا كاملًا ✨', desc: 'أنجزت كل ما خططت له.' }
        : { title: `فاتك ${countHabits(left)}`, desc: 'يمكنك التسجيل المتأخر إن كنت أنجزتها فعلًا.' };
    }
    if (left === 0) return { title: 'يوم كامل ✨', desc: 'كل عادة أنجزتها اليوم صوتٌ للشخص الذي تريد أن تكونه.' };
    if (done === 0) return { title: 'ابدأ بالأسهل الآن', desc: 'أول خطوة هي الأصعب، وبعدها يتحرك كل شيء.' };
    if (left === 1) return { title: 'عادة واحدة تفصلك عن يوم كامل', desc: 'أنت قريب جدًا — أنهِها الآن قبل أن يسرقك اليوم.' };
    if (left === 2) return { title: 'عادتان فقط وتُكمل يومك', desc: 'الأصعب خلفك، وكل خطوة الآن أسهل من التي قبلها.' };
    if (done / total >= 0.5) return { title: `تجاوزت النصف! باقي ${countHabits(left)}`, desc: 'استمر بنفس الزخم.' };
    return { title: `بداية جيدة — باقي ${countHabits(left)}`, desc: 'خطوة الآن أفضل من خطة لاحقًا.' };
  }

  function clockInfo() {
    const now = new Date();
    const end = new Date(now); end.setHours(24, 0, 0, 0);
    const mins = Math.max(0, Math.round((end - now) / 60000));
    const h = Math.floor(mins / 60), m = mins % 60;
    const txt = h ? `${h}س ${m}د` : `${m} دقيقة`;
    return { txt: `ينتهي اليوم بعد ${txt}`, urgent: h < 3 };
  }

  function quitRow(h, k, isToday, i) {
    const st = statusOf(h, k);
    const clean = !!st;
    const streak = currentStreak(h);
    // عنوان القسم يقول «اضغط فقط إن فعلتها»، فلا نكرره في كل صف: نعرض البديل أو الهوية
    const sub = st === 'mini' ? 'ضمن حدّك المسموح — ضبط نفس حقيقي' : clean
      ? (h.stack ? `عند الرغبة: ${h.stack}` : h.identity ? `أنا شخص ${h.identity}` : (isToday ? '' : 'كان يومًا نظيفًا'))
      : 'زلّة — لا بأس، المهم ألا تتكرر';
    const cs = [];
    if (clean && streak > 0) cs.push(`<span class="chip shield">🛡️ <span class="num">${streak}</span> ${streak === 1 ? 'يوم نظيف' : streak === 2 ? 'يومان نظيفان' : streak <= 10 ? 'أيام نظيفة' : 'يومًا نظيفًا'}</span>`);
    if (h.mini) {
      cs.push(st === 'mini'
        ? `<button class="chip mini-on" data-act="mini" title="ألغِ «ضمن الحد»">½ ضمن الحد</button>`
        : `<button class="chip mini-btn" data-act="mini" title="سجّل أنك بقيت ضمن الحد">½ ضمن الحد: ${esc(h.mini)}</button>`);
    }
    const chips = cs.length ? `<div class="meta">${cs.join('')}</div>` : '';
    return `<div class="habit quit ${clean ? 'done' : 'slip'} ${st === 'mini' ? 'limit' : ''}" data-id="${h.id}" data-flip="${h.id}" data-act="toggle" style="--c:${h.color};--i:${i}" role="button" tabindex="0"
        aria-pressed="${clean}" aria-label="${esc(h.name)} — اضغط إن فعلتها">
      <div class="emoji">${esc(h.emoji)}</div>
      <div class="body">
        <p class="name">${esc(h.name)}</p>
        ${sub ? `<p class="cue">${esc(sub)}</p>` : ''}
        ${chips}
      </div>
      <span class="check" aria-hidden="true">${ICON.check}</span>
    </div>`;
  }

  function habitRow(h, k, isToday, i = 0) {
    if (isQuit(h)) return quitRow(h, k, isToday, i);
    const st = statusOf(h, k);
    const streak = currentStreak(h);
    const cueParts = [h.stack ? `بعد أن ${h.stack}` : '', h.cue].filter(Boolean);
    const cue = cueParts.join(' · ') || (h.identity ? `أنا شخص ${h.identity}` : '');
    const chips = [];
    if (streak > 0) {
      const risk = isToday && !st && streak >= 2 && scheduled(h, k);
      chips.push(`<span class="chip ${risk ? 'risk' : 'flame'}">🔥 <span class="num">${streak}</span>${risk ? ' · لا تخسرها' : ''}</span>`);
    }
    if (h.mini && st !== 'done') {
      chips.push(st === 'mini'
        ? `<button class="chip mini-on" data-act="mini">✓ النسخة المصغرة</button>`
        : `<button class="chip mini-btn" data-act="mini" title="سجّل النسخة المصغرة">⏱ أو فقط: ${esc(h.mini)}</button>`);
    }
    return `<div class="habit ${st || ''}" data-id="${h.id}" data-flip="${h.id}" data-act="toggle" style="--c:${h.color};--i:${i}" role="button" tabindex="0"
        aria-pressed="${!!st}" aria-label="${esc(h.name)}">
      <div class="emoji">${esc(h.emoji)}</div>
      <div class="body">
        <p class="name">${esc(h.name)}</p>
        ${cue ? `<p class="cue">${esc(cue)}</p>` : ''}
        ${chips.length ? `<div class="meta">${chips.join('')}</div>` : ''}
      </div>
      <span class="check" aria-hidden="true">${ICON.check}</span>
    </div>`;
  }

  function renderToday() {
    const t = todayKey();
    if (ui.date > t) ui.date = t;
    const k = ui.date;
    const isToday = k === t;
    const d = fromKey(k);
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';

    if (!live().length) return renderOnboarding(greet);

    const sched = state.habits.filter((h) => scheduled(h, k));
    const extra = state.habits.filter((h) => !scheduled(h, k) && k >= h.created && active(h, k));
    const quits = sched.filter(isQuit);
    const open = sched.filter((h) => !isQuit(h) && !isDone(h, k));
    const closed = sched.filter((h) => !isQuit(h) && isDone(h, k));
    const done = sched.filter((h) => isDone(h, k)).length, total = sched.length;
    const pct = total ? done / total : 0;
    const copy = heroCopy(done, total, isToday);
    const clock = clockInfo();

    // الأسبوع: 7 أيام تنتهي باليوم، ويمكن الرجوع أسبوعًا أسبوعًا
    const wEnd = addDays(t, -7 * ui.weekOff), wStart = addDays(wEnd, -6);
    const canPrev = wStart > earliestStart();
    const wLabel = ui.weekOff === 0 ? 'آخر 7 أيام'
      : `${fmt(fromKey(wStart), { day: 'numeric', month: 'short' })} – ${fmt(fromKey(wEnd), { day: 'numeric', month: 'short' })}`;
    const weekNav = `<div class="week-nav">
        <button class="wk-arrow" data-act="week" data-dir="prev" aria-label="الأسبوع السابق" ${canPrev ? '' : 'disabled'}>${ICON.chevR}</button>
        <span class="wk-label">${wLabel}</span>
        ${ui.weekOff > 0 || !isToday ? '<button class="wk-today" data-act="week" data-dir="today">اليوم</button>' : ''}
        <button class="wk-arrow" data-act="week" data-dir="next" aria-label="الأسبوع التالي" ${ui.weekOff > 0 ? '' : 'disabled'}>${ICON.chevL}</button>
      </div>`;
    let week = '';
    for (let i = 6; i >= 0; i--) {
      const dk = addDays(wEnd, -i);
      const c = dayCounts(dk);
      const p = c.total ? c.done / c.total : (c.extra ? 1 : 0);
      const full = c.total > 0 && c.done >= c.total;
      week += `<button class="day ${dk === k ? 'sel' : ''}" data-act="date" data-date="${dk}" aria-label="${DAY_LONG[dowOf(dk)]}">
        <span class="dn">${dk === t ? 'اليوم' : DAY_SHORT[dowOf(dk)]}</span>
        <span class="mini-ring ${full ? 'full' : ''}">${ring(p, 'small', `<b class="num">${full ? '✓' : fromKey(dk).getDate()}</b>`)}</span>
      </button>`;
    }

    // لافتات
    let banners = '';
    if (isToday) {
      const y = addDays(t, -1);
      const missedY = state.habits.filter((h) => !isQuit(h) && scheduled(h, y) && !isDone(h, y) && scheduled(h, t) && !isDone(h, t));
      if (missedY.length) {
        const twice = missedY.filter((h) => {
          let p = addDays(y, -1);
          while (p >= h.created && !scheduled(h, p)) p = addDays(p, -1);
          return p >= h.created && !isDone(h, p);
        });
        banners += `<div class="banner warn fade-in"><span class="bi">⚠️</span><div>
          <strong>لا تفوّت مرتين</strong>
          <p>فاتتك أمس: ${missedY.map((h) => esc(h.name)).join('، ')}. التفويت مرة لا يهدم العادة — ${twice.length ? 'ابدأ اليوم ولو بالنسخة المصغرة.' : 'فقط لا تجعلها مرتين.'}</p>
        </div></div>`;
      }
      const bk = backupInfo();
      if (bk.due) {
        banners += `<div class="banner backup fade-in"><span class="bi">💾</span><div>
          <strong>حان وقت النسخة الاحتياطية</strong>
          <p>${bk.never ? 'لم تصدّر نسخة من بياناتك بعد.' : `آخر نسخة قبل ${countDays(bk.since)}.`} ثوانٍ وتكون بياناتك في أمان.</p>
          <div class="banner-acts"><button class="btn accent sm" data-act="export">${viaShortcut() ? `${ICON.cloud} احفظ الآن` : `${ICON.download} تصدير الآن`}</button><button class="btn ghost sm" data-act="snooze">لاحقًا</button></div>
        </div></div>`;
      }
      const dd = fromKey(t);
      const freshWeek = dd.getDay() === Number(state.settings.weekStart);
      const freshMonth = dd.getDate() === 1;
      if (freshWeek || freshMonth) {
        banners += `<div class="banner fresh fade-in"><span class="bi">🌅</span><div>
          <strong>بداية ${freshMonth ? 'شهر' : 'أسبوع'} جديد</strong>
          <p>${recap(freshMonth)}صفحة نظيفة. اجعل ${freshMonth ? 'هذا الشهر' : 'هذا الأسبوع'} أفضل ما مضى.</p>
        </div></div>`;
      }
    }

    // تلميح «بعد أن…»: أقوى ما يجعل العادة تلقائية هو ربطها بإشارة ثابتة
    if (isToday && !banners) {
      const off = state.settings.tipsOff || [];
      const h = live().find((x) => !isQuit(x) && !x.stack && !off.includes(x.id) && daysBetween(x.created, t) >= 2);
      if (h) {
        banners += `<div class="banner cue-tip fade-in" style="--c:${h.color}"><span class="bi">🔗</span><div>
          <strong>اربط «${esc(h.name)}» بشيء تفعله كل يوم</strong>
          <p>«بعد أن أصلّي العشاء، أقرأ» — العادة المربوطة بإشارة ثابتة تصبح تلقائية أسرع.</p>
          <div class="banner-acts"><button class="btn accent sm" data-act="cue-add" data-id="${h.id}">أضفها الآن</button><button class="btn ghost sm" data-act="cue-off" data-id="${h.id}">ليس الآن</button></div>
        </div></div>`;
      }
    }

    let idx = 0;
    const list = (arr) => `<div class="list">${arr.map((h) => habitRow(h, k, isToday, idx++)).join('')}</div>`;
    const ps = perfectStreak();
    const todayC = dayCounts(t);
    const pillOn = todayC.total > 0 && todayC.done >= todayC.total;
    let desc = copy.desc;
    if (isToday && total && done < total && ps > 0) desc = `أكمل يومك لتصبح سلسلتك ${countDays(ps + 1)} 🔥`;

    return `
      <header class="top stack fade-in">
        <div class="top-row">
          <p class="eyebrow">${isToday ? greet : 'تسجيل متأخر'} · ${esc(hijri(d))}</p>
        <div class="top-actions">
          <button class="streak-pill ${pillOn ? 'on' : ''}" data-act="streak" aria-label="سلسلة الأيام الكاملة"><span class="fl">🔥</span><span class="num">${ps}</span></button>
          <button class="icon-btn sm ${backupInfo().due ? 'has-dot' : ''}" data-act="export" aria-label="${viaShortcut() ? 'حفظ في iCloud' : 'تصدير إلى Excel'}" title="${viaShortcut() ? 'حفظ في iCloud' : 'تصدير إلى Excel'}">${viaShortcut() ? ICON.cloud : ICON.download}</button>
          <button class="icon-btn" data-act="add" aria-label="إضافة عادة">${ICON.plus}</button>
        </div>
        </div>
        <h1 class="h1">${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
      </header>

      <section class="card hero fade-in">
        <div class="ring">${ring(pct, 'big', `<div class="ring-label"><div><div class="ring-big num">${done}/${total}</div><div class="ring-small">${Math.round(pct * 100)}%</div></div></div>`)}</div>
        <div class="hero-text">
          <p class="hero-title">${copy.title}</p>
          <p class="hero-desc">${desc}</p>
          ${isToday && total && done < total ? `<span class="clock ${clock.urgent ? 'urgent' : ''}" id="clock">${ICON.clock}<span>${clock.txt}</span></span>` : ''}
        </div>
      </section>

      ${weekNav}
      <div class="week ${ui.weekAnim}" id="week">${week}</div>
      ${banners}

      ${open.length ? `<h2 class="h2" data-flip="h-open">${isToday ? 'المتبقي' : 'لم تُنجز'} · <span class="num">${open.length}</span></h2>${list(open)}` : ''}
      ${quits.length ? `<div class="section-sep" data-flip="h-quit">🛡️ أُقلع عنها · اضغط فقط إن فعلتها</div>${list(quits)}` : ''}
      ${closed.length ? `<div class="section-sep" data-flip="h-done">أُنجزت · <span class="num">${closed.length}</span></div>${list(closed)}` : ''}
      ${extra.length ? `<div class="section-sep" data-flip="h-extra">خارج الجدول اليوم · اختياري</div>${list(extra)}` : ''}
      ${state.settings.lpUsed ? '' : '<p class="lp-hint" data-flip="lp-hint">💡 اضغط مطوّلًا على أي عادة لتفتح إعداداتها وملاحظاتها</p>'}
    `;
  }

  function tplGrid(filter, offset = 0) {
    const items = TEMPLATES.map((t, i) => ({ t, i })).filter(({ t }) => filter(t) && !state.habits.some((h) => h.name === t.name));
    if (!items.length) return '';
    return `<div class="templates">${items.map(({ t, i }, n) => `<button class="tpl ${isQuit(t) ? 'q' : ''}" style="--i:${n + offset}" data-act="tpl" data-i="${i}"><span>${t.emoji}</span><span>${t.name}</span></button>`).join('')}</div>`;
  }

  function renderOnboarding(greet) {
    return `
      <header class="top fade-in"><div>
        <p class="eyebrow">${greet}</p>
        <h1 class="h1">لنبنِ عاداتك 🌱</h1>
      </div></header>
      <section class="card empty fade-in">
        <div class="big">🎯</div>
        <h3>ابدأ بعادة أو عادتين فقط</h3>
        <p>البداية الصغيرة أسهل استمرارًا. اختر من القوالب أدناه، أو أنشئ عادتك، أو استورد ملف Excel.</p>
        <div class="btn-row">
          <button class="btn accent" data-act="add">${ICON.plus} عادة جديدة</button>
          <button class="btn ghost" data-act="import">${ICON.upload} استيراد</button>
        </div>
      </section>
      <h2 class="h2">عادات تبنيها</h2>
      ${tplGrid((t) => !isQuit(t))}
      <h2 class="h2">عادات تُقلع عنها</h2>
      ${tplGrid(isQuit)}
    `;
  }

  /* ================= العرض: التقدّم ================= */
  function periodRange() {
    const t = todayKey();
    if (ui.period === 'week') return { from: addDays(t, -6), to: t };
    if (ui.period === 'month') return { from: addDays(t, -29), to: t };
    return { from: earliestStart(), to: t };
  }

  function buckets(from, to) {
    const span = daysBetween(from, to) + 1;
    const out = [];
    if (span <= 62) {
      for (let k = from; k <= to; k = addDays(k, 1)) {
        const s = rangeStats(k, k);
        out.push({ ...s, from: k, to: k, label: fmt(fromKey(k), { day: 'numeric', month: 'short' }), tipHead: fmt(fromKey(k), { weekday: 'long', day: 'numeric', month: 'long' }) });
      }
    } else {
      // أسبوعيًا
      let start = from;
      while (start <= to) {
        let end = addDays(start, 6); if (end > to) end = to;
        const s = rangeStats(start, end);
        out.push({ ...s, from: start, to: end, label: fmt(fromKey(start), { day: 'numeric', month: 'short' }), tipHead: `أسبوع ${fmt(fromKey(start), { day: 'numeric', month: 'short' })}` });
        start = addDays(end, 1);
      }
    }
    return out;
  }

  function renderBars(bs) {
    const max = Math.max(1, ...bs.map((b) => b.total));
    const t = todayKey();
    const cols = bs.map((b) => {
      const dh = (b.done / max) * 100, mh = (b.missed / max) * 100;
      const tip = `${b.tipHead}: أنجزت ${b.done} من ${b.total}${b.pending ? ` · متبقٍ ${b.pending}` : ''}`;
      return `<div class="col ${b.to === t && b.from === t ? 'today' : ''}" data-tip="${esc(tip)}">
        ${b.done ? `<div class="d" style="height:${dh}%"></div>` : ''}
        ${b.missed ? `<div class="m" style="height:${mh}%"></div>` : ''}
      </div>`;
    }).join('');
    const first = bs[0], last = bs[bs.length - 1];
    return `<div class="bars" role="img" aria-label="الإنجاز اليومي">${cols}</div>
      <div class="axis"><span>${esc(first.label)}</span><span>${bs.length > 2 ? esc(bs[Math.floor(bs.length / 2)].label) : ''}</span><span>${esc(last.label)}</span></div>`;
  }

  function heatmap(h) {
    const t = todayKey();
    const ws = Number(state.settings.weekStart);
    // نهاية الشبكة: آخر يوم في الأسبوع الحالي
    let end = t; while ((dowOf(end) + 1) % 7 !== ws) end = addDays(end, 1);
    const start = addDays(end, -(16 * 7) + 1);
    let cells = '';
    for (let k = start; k <= end; k = addDays(k, 1)) {
      let cls = '';
      const st = statusOf(h, k);
      const label = fmt(fromKey(k), { weekday: 'short', day: 'numeric', month: 'short' });
      let title = label;
      if (k > t || k < h.created) cls = 'na';
      else if (!active(h, k)) { cls = 'off'; title += ' · مؤرشفة'; }
      else if (isQuit(h)) { cls = st === 'mini' ? 'l2' : st ? 'l3' : 'slip'; title += st === 'mini' ? ' · ضمن الحد' : st ? ' · يوم نظيف' : ' · زلّة'; }
      else if (st === 'done') { cls = 'l3'; title += ' · تم'; }
      else if (st === 'mini') { cls = 'l1'; title += ' · نسخة مصغرة'; }
      else if (!scheduled(h, k)) { cls = 'off'; title += ' · غير مجدولة'; }
      else if (k === t) { cls = ''; title += ' · لم تُسجَّل بعد'; }
      else { cls = ''; title += ' · فاتت'; }
      cells += `<i class="${cls}" title="${esc(title)}"></i>`;
    }
    return `<div class="heat">${cells}</div>`;
  }

  function renderProgress() {
    if (!state.habits.length) {
      return `<header class="top"><div><h1 class="h1">التقدّم</h1></div></header>
        <section class="card empty"><div class="big">📈</div><h3>لا بيانات بعد</h3><p>أضف عادتك الأولى وسجّل إنجازك، وسيظهر تقدّمك هنا.</p>
        <button class="btn accent" data-act="add">${ICON.plus} عادة جديدة</button></section>`;
    }
    const { from, to } = periodRange();
    const s = rangeStats(from, to);
    const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
    const bs = buckets(from, to);
    const prevLen = daysBetween(from, to) + 1;
    let delta = '';
    if (ui.period !== 'all') {
      const ps = rangeStats(addDays(from, -prevLen), addDays(from, -1));
      if (ps.total) {
        const pp = Math.round((ps.done / ps.total) * 100);
        const diff = pct - pp;
        delta = diff === 0 ? 'مثل السابقة' : diff > 0 ? `↑ ${diff}% عن السابقة` : `↓ ${Math.abs(diff)}% عن السابقة`;
      }
    }

    const cards = live().map((h) => {
      const hs = rangeStats(from, to, [h]);
      const hp = hs.total ? Math.round((hs.done / hs.total) * 100) : 0;
      const tot = totalDone(h);
      if (isQuit(h)) {
        return `<section class="card fade-in" style="--c:${h.color}">
        <div class="hp-head">
          <div class="emoji">${esc(h.emoji)}</div>
          <div class="t"><b>${esc(h.name)}</b><small>${h.identity ? `أنا شخص ${esc(h.identity)}` : 'عادة أُقلع عنها'}</small></div>
          <div class="hp-pct num">${hp}%</div>
        </div>
        <div class="hp-row">
          <div><small>أيام نظيفة متتالية</small><b class="num">🛡️ ${currentStreak(h)}</b></div>
          <div><small>أفضل سلسلة</small><b class="num">${bestStreak(h)}</b></div>
          <div><small>زلّات في الفترة</small><b class="num">${hs.total - hs.done}</b></div>
        </div>
        <p class="quit-total">مجموع الأيام النظيفة: <b class="num">${tot}</b></p>
        ${heatmap(h)}
      </section>`;
      }
      const j = Math.min(1, tot / AUTOMATICITY_DAYS);
      const stage = tot >= AUTOMATICITY_DAYS ? 'أصبحت جزءًا منك 🎓' : tot >= 40 ? 'قاربت التلقائية' : tot >= 21 ? 'تترسّخ' : tot >= 7 ? 'تتشكّل' : 'البداية';
      return `<section class="card fade-in" style="--c:${h.color}">
        <div class="hp-head">
          <div class="emoji">${esc(h.emoji)}</div>
          <div class="t"><b>${esc(h.name)}</b><small>${h.identity ? `أنا شخص ${esc(h.identity)}` : `أُنجزت ${hs.done} من ${hs.total} في الفترة`}</small></div>
          <div class="hp-pct num">${hp}%</div>
        </div>
        <div class="hp-row">
          <div><small>السلسلة الحالية</small><b class="num">🔥 ${currentStreak(h)}</b></div>
          <div><small>أفضل سلسلة</small><b class="num">${bestStreak(h)}</b></div>
          <div><small>مجموع الإنجاز</small><b class="num">${tot}</b></div>
        </div>
        <div class="journey">
          <div class="journey-top"><span>رحلة التلقائية · ${stage}</span><span class="num">${Math.min(tot, AUTOMATICITY_DAYS)}/${AUTOMATICITY_DAYS}</span></div>
          <div class="journey-bar"><i style="width:${(j * 100).toFixed(1)}%"></i>
            ${[7, 21, 40].map((m) => `<s style="inset-inline-start:${((m / AUTOMATICITY_DAYS) * 100).toFixed(1)}%"></s>`).join('')}</div>
        </div>
        ${heatmap(h)}
      </section>`;
    }).join('');

    let fullDays = 0, activeDays = 0;
    for (let k = from; k <= to; k = addDays(k, 1)) {
      const c = dayCounts(k);
      if (!c.total) continue;
      if (c.done >= c.total) { fullDays++; activeDays++; } else if (k !== todayKey()) activeDays++;
    }
    const segs = [
      { v: s.done, c: 'var(--accent)' },
      { v: s.pending, c: 'transparent' },
      { v: s.missed, c: 'var(--missed)' },
    ].filter((x) => x.v > 0);

    return `
      <header class="top fade-in"><div>
        <p class="eyebrow">كم أنجزت، وكم فاتك</p>
        <h1 class="h1">التقدّم</h1>
      </div></header>

      <div class="seg" role="tablist">
        <button class="${ui.period === 'week' ? 'on' : ''}" data-act="period" data-p="week">7 أيام</button>
        <button class="${ui.period === 'month' ? 'on' : ''}" data-act="period" data-p="month">30 يومًا</button>
        <button class="${ui.period === 'all' ? 'on' : ''}" data-act="period" data-p="all">منذ البداية</button>
      </div>

      <div class="stats fade-in">
        <div class="stat"><div class="label"><span class="dot" style="background:var(--accent)"></span>أنجزت</div><div class="value num">${s.done}</div><div class="hint">مرة</div></div>
        <div class="stat"><div class="label"><span class="dot" style="background:var(--missed)"></span>فاتتك</div><div class="value num">${s.missed}</div><div class="hint">${s.pending ? `+ ${s.pending} متبقٍ اليوم` : 'مرة'}</div></div>
        <div class="stat"><div class="label">نسبة الإنجاز</div><div class="value num">${pct}%</div><div class="hint">${delta || '&nbsp;'}</div></div>
      </div>
      <div class="split" aria-hidden="true">${segs.map((x) => `<div style="width:${(x.v / Math.max(1, s.total)) * 100}%;background:${x.c}"></div>`).join('')}</div>
      <div class="perfect">
        <div><span>أيام كاملة</span><b class="num">${fullDays}<small> / ${activeDays}</small></b></div>
        <div><span>السلسلة الحالية</span><b class="num">🔥 ${perfectStreak()}</b></div>
        <div><span>أفضل سلسلة</span><b class="num">${bestPerfectStreak()}</b></div>
      </div>

      <section class="card chart-card fade-in" style="margin-top:14px">
        <div class="chart-head"><h3>${bs.length && bs[0].from !== bs[0].to ? 'الإنجاز الأسبوعي' : 'الإنجاز اليومي'}</h3>
          <div class="legend"><span><i class="dot" style="background:var(--accent)"></i>أنجزت</span><span><i class="dot" style="background:var(--missed)"></i>فاتتك</span></div>
        </div>
        ${renderBars(bs)}
      </section>

      <h2 class="h2">كل عادة على حدة</h2>
      <p class="sub" style="margin:-4px 4px 10px">تحتاج العادة في المتوسط نحو 66 مرة من التكرار لتصبح تلقائية — والمدة تختلف بين شخص وآخر وعادة وأخرى.</p>
      ${cards}
    `;
  }

  /* ================= العرض: إدارة العادات ================= */
  function renderHabits() {
    const L = live(), arch = state.habits.filter((h) => h.archived);
    const rows = L.map((h, i) => {
      const days = isQuit(h) ? '🛡️ إقلاع' : h.days.length === 7 ? 'يوميًا' : orderedDays().filter((d) => h.days.includes(d)).map((d) => DAY_SHORT[d]).join('، ');
      return `<div class="manage" data-act="edit" data-id="${h.id}" role="button" tabindex="0" aria-label="تعديل ${esc(h.name)}" data-flip="${h.id}" style="--c:${h.color};--i:${i}">
        <div class="emoji">${esc(h.emoji)}</div>
        <div class="body"><div class="name">${esc(h.name)}</div><div class="cue">${days}${h.stack ? ` · ${isQuit(h) ? 'البديل' : 'بعد أن'} ${esc(h.stack)}` : ''}</div></div>
        <div class="acts" data-act="none">
          <button data-act="up" data-id="${h.id}" aria-label="أعلى" ${i === 0 ? 'aria-disabled="true" style="opacity:.3"' : ''}>${ICON.up}</button>
          <button data-act="down" data-id="${h.id}" aria-label="أسفل" ${i === L.length - 1 ? 'aria-disabled="true" style="opacity:.3"' : ''}>${ICON.down}</button>
          <button data-act="delete" data-id="${h.id}" aria-label="حذف">${ICON.trash}</button>
        </div>
      </div>`;
    }).join('');
    const archRows = arch.map((h) => `<div class="manage archived-row" data-flip="${h.id}" style="--c:${h.color}">
        <div class="emoji">${esc(h.emoji)}</div>
        <div class="body"><div class="name">${esc(h.name)}</div><div class="cue">مؤرشفة منذ ${fmt(fromKey(h.archived), { day: 'numeric', month: 'long' })} · ${totalDone(h)} ${isQuit(h) ? 'يوم نظيف' : 'إنجاز'}</div></div>
        <div class="acts" data-act="none">
          <button class="restore" data-act="restore" data-id="${h.id}">استعادة</button>
          <button data-act="delete" data-id="${h.id}" aria-label="حذف">${ICON.trash}</button>
        </div>
      </div>`).join('');
    return `
      <header class="top fade-in">
        <div><p class="eyebrow">${L.length ? countHabits(L.length) : 'لا عادات بعد'}</p><h1 class="h1">عاداتي</h1></div>
        <button class="icon-btn" data-act="add" aria-label="إضافة عادة">${ICON.plus}</button>
      </header>
      ${L.length ? `<div class="list">${rows}</div>` : ''}
      <button class="btn accent block" data-act="add" style="margin-top:14px">${ICON.plus} عادة جديدة</button>
      ${arch.length ? `<details class="archive" ${ui.archOpen ? 'open' : ''}>
        <summary>🗄️ المؤرشفة <span class="num">${arch.length}</span></summary>
        <p class="sub">لا تظهر في يومك ولا تُحسب عليك، وسجلها محفوظ. استعدها متى شئت.</p>
        <div class="list">${archRows}</div>
      </details>` : ''}
      ${(() => { const g = tplGrid((t) => !isQuit(t), state.habits.length); return g ? `<h2 class="h2">أو ابدأ من قالب</h2>${g}` : ''; })()}
      ${(() => { const g = tplGrid(isQuit, state.habits.length + 4); return g ? `<h2 class="h2">أو أقلع عن عادة</h2>${g}` : ''; })()}
    `;
  }

  const orderedDays = () => { const ws = Number(state.settings.weekStart); return ALL_DAYS.map((i) => (ws + i) % 7); };

  /* ================= العرض: Excel والإعدادات ================= */
  const SCIENCE = [
    { i: '📍', t: 'نية التنفيذ: «متى وأين؟»', p: 'تحديد الموقف الذي ستنفّذ فيه العادة («إذا حدث كذا، سأفعل كذا») يرفع احتمال التنفيذ بأثر متوسط إلى كبير في تحليل جامع لـ94 دراسة.', c: 'Gollwitzer (1999), American Psychologist 54(7); Gollwitzer & Sheeran (2006), Advances in Experimental Social Psychology 38', a: 'حقل «متى وأين» لكل عادة' },
    { i: '🔗', t: 'ربط العادة بإشارة ثابتة', p: 'العادات تتكوّن بالتكرار في نفس السياق، فتصبح الإشارة (بعد الصلاة، بعد القهوة…) هي ما يطلق السلوك تلقائيًا دون جهد إرادة.', c: 'Wood & Neal (2007), Psychological Review 114(4); Lally & Gardner (2013), Health Psychology Review 7(sup1)', a: 'حقل «بعد أن…»' },
    { i: '⏳', t: '66 يومًا في المتوسط', p: 'تابعت دراسة 96 مشاركًا يوميًا: وسيط الوصول إلى التلقائية 66 يومًا (والمدى 18–254). وتفويت مرة واحدة لم يؤثر جوهريًا في تكوين العادة.', c: 'Lally, van Jaarsveld, Potts & Wardle (2010), European Journal of Social Psychology 40(6)', a: 'رحلة الـ66 وتنبيه «لا تفوّت مرتين»' },
    { i: '🌱', t: 'ابدأ صغيرًا', p: 'في الدراسة نفسها وصلت السلوكيات البسيطة (كشرب الماء) إلى التلقائية أسرع من المعقّدة. النسخة المصغرة تحافظ على الاستمرار في الأيام الصعبة.', c: 'Lally et al. (2010); Fogg (2019), Tiny Habits — نموذج تطبيقي', a: 'زر «النسخة المصغرة»' },
    { i: '📊', t: 'مراقبة التقدّم', p: 'تحليل جامع لـ138 دراسة: مراقبة التقدّم نحو الهدف تزيد تحقيقه، ويقوى الأثر عند التسجيل الفعلي للإنجاز.', c: 'Harkin et al. (2016), Psychological Bulletin 142(2)', a: 'التسجيل اليومي وصفحة التقدّم' },
    { i: '🎯', t: 'تأثير اقتراب الهدف', p: 'يزداد الجهد كلما اقترب الشخص من إكمال الهدف؛ لذلك نُظهر لك دائمًا كم تبقّى فقط.', c: 'Kivetz, Urminsky & Zheng (2006), Journal of Marketing Research 43(1)', a: 'الحلقة ورسالة «باقي عادة واحدة»' },
    { i: '🎉', t: 'المكافأة الفورية', p: 'المكافآت الفورية تزيد المثابرة على الأهداف طويلة المدى أكثر من المكافآت المؤجلة.', c: 'Woolley & Fishbach (2016), Journal of Consumer Research 42(6)', a: 'الاحتفال لحظة الإنجاز' },
    { i: '🪞', t: 'الهوية لا الفعل', p: 'صياغة السلوك كهوية («أن تكون ناخبًا») بدل فعل («أن تصوّت») رفعت المشاركة الفعلية في تجارب ميدانية.', c: 'Bryan, Walton, Rogers & Dweck (2011), PNAS 108(31)', a: 'حقل «أنا شخص…»' },
    { i: '🔥', t: 'النفور من الخسارة', p: 'ألم الخسارة أقوى من متعة الربح المكافئ؛ لذلك تنبيه «سلسلتك في خطر» أقوى من مجرد عدّاد.', c: 'Kahneman & Tversky (1979), Econometrica 47(2)', a: 'شارة «لا تخسرها»' },
    { i: '⏰', t: 'المواعيد النهائية', p: 'المواعيد النهائية الواضحة تقلّل التسويف وتحسّن الأداء.', c: 'Ariely & Wertenbroch (2002), Psychological Science 13(3)', a: 'عدّاد نهاية اليوم' },
    { i: '🛡️', t: 'كسر العادات بخطة بديلة', p: 'خطط «إذا… فإن…» التي تحدد ماذا ستفعل بدل العادة السيئة عند ظهور محفّزها ساعدت على كسر عادات تلقائية راسخة.', c: 'Adriaanse, Gollwitzer, De Ridder, de Wit & Kroese (2011), Personality and Social Psychology Bulletin 37(4)', a: 'حقل «ماذا ستفعل بدلًا منها؟» في عادات الإقلاع' },
    { i: '½', t: 'الحد المسموح يمنع «خلاص خربت»', p: 'من يرى الزلّة الصغيرة فشلًا كاملًا يكمل غالبًا حتى النهاية. القواعد المرنة تتفوق على «كل شيء أو لا شيء»، والاستثناء المخطط له مسبقًا يحسّن الالتزام بالهدف. لكن ليس لكل عادة: في التدخين مثلًا يجرّ القليلُ الكثيرَ.', c: 'Marlatt & Gordon (1985), Relapse Prevention; Westenhoefer, Stunkard & Pudel (1999), International Journal of Eating Disorders 26(1); Coelho do Vale, Pieters & Zeelenberg (2016), Journal of Consumer Research 43(1)', a: '«الحد المسموح» في عادات الإقلاع' },
    { i: '🤍', t: 'سامح نفسك بعد الزلّة', p: 'الطلاب الذين سامحوا أنفسهم على التسويف سوّفوا أقل في المرة التالية؛ جلد الذات لا يمنع التكرار.', c: 'Wohl, Pychyl & Bennett (2010), Personality and Individual Differences 48(7)', a: 'رسالة «لا بأس» عند تسجيل الزلّة' },
    { i: '🌅', t: 'تأثير البداية الجديدة', p: 'بدايات الأسابيع والشهور تزيد السعي نحو الأهداف لأنها تفصلنا ذهنيًا عن إخفاقات الماضي.', c: 'Dai, Milkman & Riis (2014), Management Science 60(10)', a: 'لافتة البداية الجديدة' },
  ];

  function renderMore() {
    const le = state.settings.lastExport;
    const ago = le ? Math.max(0, daysBetween(keyOf(new Date(le)), todayKey())) : null;
    const backup = le ? (ago === 0 ? 'آخر نسخة: اليوم' : `آخر نسخة: قبل ${countDays(ago)}`) : 'لم تُصدّر نسخة بعد';
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(state.settings[key]) === String(v) ? 'on' : ''}" data-act="setting" data-k="${key}" data-v="${v}">${l}</button>`).join('')}</div>`;
    return `
      <header class="top fade-in"><div><p class="eyebrow">بياناتك في ملف تملكه</p><h1 class="h1">Excel والإعدادات</h1></div></header>

      <div class="group fade-in">
        <button class="rowlink" data-act="export"><span class="ri">${viaShortcut() ? ICON.cloud : ICON.download}</span><span><b>${viaShortcut() ? 'حفظ نسخة في iCloud' : 'تصدير إلى Excel'}</b><small>${backup}</small></span></button>
        <div class="setting"><span>طريقة الحفظ</span>${seg('saveMode', [['share', 'مشاركة'], ['shortcut', 'iCloud بضغطة']])}</div>
        ${viaShortcut() ? `<button class="rowlink" data-act="shortcut-help"><span class="ri">${ICON.cloud}</span><span><b>إعداد الاختصار</b><small>اسمه في تطبيق الاختصارات: «${esc(shortcutName())}»</small></span></button>` : ''}
        <button class="rowlink" data-act="import"><span class="ri">${ICON.upload}</span><span><b>استيراد من Excel</b><small>ملف ‎.xlsx‎ أو ‎.csv‎ — دمج أو استبدال</small></span></button>
        <button class="rowlink" data-act="template"><span class="ri">${ICON.sheet}</span><span><b>تحميل قالب فارغ</b><small>املأه بعاداتك ثم استورده</small></span></button>
        <div class="excel-note">
          ملف صغير جدًا بورقتين: <code>العادات</code> (التعريفات)، و<code>السجل</code> (صف لكل يوم وعمود لكل عادة: ✓ تم · ½ مصغرة أو ضمن الحد · ✗ زلّة).
          عدّلهما في Excel ثم استورد. ويمكنك أيضًا استيراد أي جدول فيه عمود «التاريخ» وعمود لكل عادة.
        </div>
      </div>

      <h2 class="h2">الإعدادات</h2>
      <div class="group">
        <div class="setting"><span>بداية الأسبوع</span>${seg('weekStart', [[6, 'السبت'], [0, 'الأحد'], [1, 'الاثنين']])}</div>
        <div class="setting"><span>المظهر</span>${seg('theme', [['auto', 'تلقائي'], ['light', 'فاتح'], ['dim', 'ليلي'], ['dark', 'داكن']])}</div>
        <div class="setting"><span>تذكير النسخة الاحتياطية</span>${seg('backupEvery', [[3, 'كل 3 أيام'], [7, 'أسبوعيًا'], [0, 'إيقاف']])}</div>
        <div class="setting"><span>أصوات الإنجاز</span>${seg('sound', [['on', 'تشغيل'], ['off', 'إيقاف']])}</div>
      </div>

      <h2 class="h2">العلم وراء التطبيق</h2>
      <div class="science">${SCIENCE.map((s) => `<div class="sci"><h4><span>${s.i}</span>${s.t}</h4><p>${s.p}</p><div class="in-app">في التطبيق: ${s.a}</div><cite>${esc(s.c)}</cite></div>`).join('')}</div>

      <h2 class="h2">منطقة الخطر</h2>
      <div class="group"><button class="rowlink danger" data-act="reset"><span class="ri">${ICON.reset}</span><span><b>مسح كل البيانات</b><small>صدّر نسخة احتياطية أولًا</small></span></button></div>
      <p class="sub" style="text-align:center;margin-top:20px">تُحفظ بياناتك على هذا الجهاز فقط. صدّرها دوريًا كنسخة احتياطية.</p>
    `;
  }

  /* ================= التوجيه ================= */
  function render({ enter = false, flip = false } = {}) {
    const view = $('#view');
    const map = { today: renderToday, progress: renderProgress, habits: renderHabits, more: renderMore };
    const before = flip && !reducedMotion() ? snapshot() : null;
    view.classList.remove('enter');
    view.innerHTML = (map[ui.tab] || renderToday)();
    if (enter) { void view.offsetWidth; view.classList.add('enter'); }
    if (before) playFlip(before);
    $$('.tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
    const pill = $('.streak-pill');
    if (pill) {
      const on = pill.classList.contains('on');
      if (on && ui.pillOn === false) pill.classList.add('lit');
      ui.pillOn = on;
    }
    updateBadge();
  }
  function snapshot() {
    const m = new Map();
    $$('#view [data-flip]').forEach((el) => m.set(el.dataset.flip, el.getBoundingClientRect()));
    return m;
  }
  function playFlip(before) {
    $$('#view [data-flip]').forEach((el) => {
      const b = before.get(el.dataset.flip);
      if (!b) { el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' }); return; }
      const a = el.getBoundingClientRect();
      const dy = b.top - a.top;
      if (Math.abs(dy) < 1) return;
      el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.85,.25,1)' });
    });
  }
  function updateBadge() {
    const c = dayCounts(todayKey());
    const left = Math.max(0, c.total - c.done);
    document.title = left && live().length ? `(${left}) عادة` : 'عادة — متابعة العادات';
    try {
      if ('setAppBadge' in navigator) (left ? navigator.setAppBadge(left) : navigator.clearAppBadge()).catch(() => {});
    } catch { /* غير مدعوم */ }
  }
  function go(tab) {
    const same = ui.tab === tab;
    ui.tab = tab;
    if (tab === 'today') ui.date = todayKey();
    history.replaceState(null, '', '#' + tab);
    render({ enter: !same });
    window.scrollTo({ top: 0, behavior: same ? 'smooth' : 'auto' });
  }

  /* ================= التفاعل ================= */
  let reorderTimer = null;
  function toggle(id, mode) {
    const h = habitById(id); if (!h) return;
    const k = ui.date;
    if (k > todayKey()) return;
    const prev = statusOf(h, k);
    const next = mode === 'mini' ? (prev === 'mini' ? (isQuit(h) ? 'done' : null) : 'mini') : (prev ? null : 'done');
    const beforeDay = dayCounts(k);
    setStatus(h, k, next);
    haptic();

    const row = $(`.habit[data-id="${id}"]`);
    if (isQuit(h)) {
      if (row) {
        row.classList.remove('done', 'slip', 'limit', 'pop');
        row.classList.add(next ? 'done' : 'slip');
        if (next === 'mini') row.classList.add('limit');
        if (next) { void row.offsetWidth; row.classList.add('pop'); }
        row.setAttribute('aria-pressed', String(!!next));
      }
      liveRings(k);
      updateBadge();
      if (next === 'mini') toast('ضمن الحد ½', 'التزمت بحدك — يُحسب يومًا ناجحًا وسلسلتك مستمرة');
      else if (next && prev === 'mini') toast('يوم نظيف تمامًا ✓', 'أفضل من الحد نفسه');
      else if (next) toast('تم التراجع ✓', 'يومك نظيف من جديد');
      else if (h.mini) toast('تجاوزت الحد هذه المرة 🤍', 'لا بأس — الزلّة لا تمحو ما بنيته', { label: 'تراجع', fn: () => { setStatus(h, k, prev); render({ flip: true }); updateBadge(); } });
      else toast('سُجّلت الزلّة بصدق 🤍', 'لا بأس — سامح نفسك، والمهم ألا تتكرر', { label: 'تراجع', fn: () => toggle(id, 'done') });
      clearTimeout(reorderTimer);
      reorderTimer = setTimeout(() => { if (ui.tab === 'today') render({ flip: true }); }, 300);
      return;
    }
    if (row) {
      row.classList.remove('done', 'mini', 'pop');
      row.setAttribute('aria-pressed', String(!!next));
      if (next) {
        row.classList.add(next); void row.offsetWidth; row.classList.add('pop');
        const c = row.querySelector('.check').getBoundingClientRect();
        burst(c.left + c.width / 2, c.top + c.height / 2, h.color);
      }
    }
    liveRings(k);
    if (next) celebrate(h, k, next, beforeDay);
    updateBadge();
    clearTimeout(reorderTimer);
    reorderTimer = setTimeout(() => { if (ui.tab === 'today') render({ flip: true }); }, next ? 720 : 260);
  }

  // تحديث الحلقات فورًا (بحركة) قبل إعادة الرسم
  function liveRings(k) {
    const c = dayCounts(k);
    const pct = c.total ? c.done / c.total : 0;
    const setBar = (bar) => {
      if (!bar) return;
      const C = parseFloat(bar.getAttribute('stroke-dasharray'));
      bar.setAttribute('opacity', pct > 0 ? '1' : '0');
      bar.style.strokeDashoffset = (C * (1 - pct)).toFixed(2);
    };
    setBar($('.hero .ring .bar'));
    setBar($(`.day[data-date="${k}"] .mini-ring .bar`));
    const big = $('.hero .ring-big'); if (big) big.textContent = `${c.done}/${c.total}`;
    const small = $('.hero .ring-small'); if (small) small.textContent = `${Math.round(pct * 100)}%`;
  }

  function celebrate(h, k, st, beforeDay) {
    const after = dayCounts(k);
    const isToday = k === todayKey();
    const completedDay = after.total > 0 && after.done === after.total && beforeDay.done < beforeDay.total;
    if (completedDay) {
      tone(0, true);
      haptic(true);
      confetti(isToday ? 200 : 90);
      if (isToday && !ui.celebrated.has(k)) { ui.celebrated.add(k); setTimeout(showDayComplete, 420); }
      else toast(isToday ? 'يوم كامل! 🎉' : 'اكتمل ذلك اليوم ✓');
      return;
    }
    tone(Math.max(0, after.done - 1));
    const streak = currentStreak(h);
    const tot = totalDone(h);
    if (tot === AUTOMATICITY_DAYS) {
      confetti(200);
      return toast(`🎓 ${AUTOMATICITY_DAYS} مرة من «${h.name}»!`, 'وصلت إلى متوسط الوقت اللازم لتصبح العادة تلقائية');
    }
    if (isToday && MILESTONES.includes(streak)) {
      confetti(140);
      return toast(`🔥 ${countDays(streak)} متتالية في «${h.name}»!`, 'سلسلة تستحق الحماية — لا تكسرها');
    }
    if (st === 'mini') return toast('النسخة المصغرة تُحسب ✓', 'الأهم ألّا تنقطع السلسلة');
    const left = after.total - after.done;
    const sub = left > 0 && isToday
      ? (left === 1 ? 'باقي عادة واحدة ليكتمل يومك!' : `باقي ${countHabits(left)} ليكتمل يومك`)
      : (h.identity ? `+1 صوت لكونك شخصًا ${h.identity}` : '');
    toast(pick(PRAISE), sub);
  }

  function showDayComplete() {
    const ps = perfectStreak();
    const best = bestPerfectStreak();
    const caption = ps === 1 ? 'بداية سلسلة أيامك الكاملة'
      : ps === 2 ? 'يومان كاملان متتاليان'
      : ps <= 10 ? 'أيام كاملة متتالية' : 'يومًا كاملًا متتاليًا';
    const el = document.createElement('div');
    el.className = 'celebrate';
    el.setAttribute('role', 'dialog');
    el.innerHTML = `<div class="celebrate-card">
      <div class="cel-ring">${ring(1, 'big')}<span>${ICON.check}</span></div>
      <h2>يوم كامل!</h2>
      <p>أنجزت كل عاداتك اليوم. هكذا يُصنع التغيير — يومًا بعد يوم.</p>
      <div class="cel-streak"><b class="num">🔥 ${ps}</b><span>${caption}</span>${best > ps ? `<small>أفضل سلسلة لك: ${countDays(best)}</small>` : ps > 1 ? '<small>هذه أفضل سلسلة لك حتى الآن ✨</small>' : ''}</div>
      <button class="btn accent block">رائع</button>
    </div>`;
    document.body.appendChild(el);
    const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); };
    el.addEventListener('click', close);
    setTimeout(() => el.querySelector('.btn')?.focus(), 50);
  }

  let toastTimer;
  function toast(msg, sub = '', action = null) {
    const el = $('#toast');
    el.innerHTML = `<div>${esc(msg)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>${action ? `<button class="toast-act">${esc(action.label)}</button>` : ''}`;
    el.classList.toggle('has-act', !!action);
    if (action) el.querySelector('.toast-act').onclick = (e) => { e.stopPropagation(); el.hidden = true; action.fn(); };
    el.hidden = false;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, action ? 5000 : 2600);
  }

  /* ================= الاهتزاز والصوت ================= */
  function haptic(strong = false) {
    try {
      if (navigator.vibrate) { navigator.vibrate(strong ? [12, 60, 18] : 10); return; }
      // Safari على iPhone: النقر على مفتاح switch يُصدر اهتزازًا خفيفًا
      const l = document.createElement('label');
      l.setAttribute('aria-hidden', 'true'); l.style.display = 'none';
      const i = document.createElement('input');
      i.type = 'checkbox'; i.setAttribute('switch', '');
      l.appendChild(i); document.head.appendChild(l);
      l.click(); l.remove();
    } catch { /* غير مدعوم */ }
  }

  let actx = null;
  function tone(step = 0, chord = false) {
    if (state.settings.sound === 'off') return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
      const notes = chord ? [0, 4, 7, 12, 16] : [SCALE[Math.min(step, SCALE.length - 1)]];
      const base = 523.25; // C5
      const master = actx.createGain();
      master.gain.value = 0.22;
      master.connect(actx.destination);
      notes.forEach((n, i) => {
        const t = actx.currentTime + 0.005 + i * (chord ? 0.075 : 0);
        const f = base * Math.pow(2, n / 12);
        const g = actx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(chord ? 0.5 : 0.7, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (chord ? 0.9 : 0.45));
        g.connect(master);
        const o1 = actx.createOscillator(); o1.type = 'sine'; o1.frequency.setValueAtTime(f, t);
        const o2 = actx.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 2, t);
        const g2 = actx.createGain(); g2.gain.value = 0.12;
        o1.connect(g); o2.connect(g2); g2.connect(g);
        o1.start(t); o2.start(t); o1.stop(t + 1); o2.stop(t + 1);
      });
    } catch { /* غير مدعوم */ }
  }

  /* ================= المؤثرات (جزيئات) ================= */
  const FX = { ps: [], running: false, ctx: null };
  function fxStart() {
    const cv = $('#confetti');
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== Math.round(innerWidth * dpr) || cv.height !== Math.round(innerHeight * dpr)) {
      cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    }
    FX.ctx = FX.ctx || cv.getContext('2d');
    FX.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (FX.running) return;
    FX.running = true;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(2.5, (now - last) / 16.67); last = now;
      const ctx = FX.ctx;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      FX.ps = FX.ps.filter((p) => (p.life += dt) < p.max);
      for (const p of FX.ps) {
        p.vy += p.g * dt;
        const d = Math.pow(p.drag, dt); p.vx *= d; p.vy *= d;
        p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
        const k = 1 - p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 1.6);
        ctx.fillStyle = p.c;
        if (p.dot) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.35 + 0.65 * k), 0, 6.2832); ctx.fill(); }
        else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); }
      }
      ctx.globalAlpha = 1;
      if (FX.ps.length) requestAnimationFrame(frame);
      else { FX.running = false; ctx.clearRect(0, 0, innerWidth, innerHeight); }
    };
    requestAnimationFrame(frame);
  }
  function burst(x, y, color) {
    if (reducedMotion()) return;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.35;
      const sp = 3.2 + Math.random() * 3;
      FX.ps.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: 0.05, drag: 0.88, r: 2 + Math.random() * 2.2, a: 0, va: 0, c: i % 4 === 0 ? '#FFC94D' : color, dot: true, life: 0, max: 28 + Math.random() * 10 });
    }
    fxStart();
  }
  function confetti(n = 150) {
    if (reducedMotion()) return;
    const cols = ['#1F8A5B', '#3CCB86', '#2F6FDE', '#E07A2E', '#D9467E', '#FFC94D', '#7C5CE0', '#12949B'];
    for (let i = 0; i < n; i++) {
      FX.ps.push({
        x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.4,
        vx: (Math.random() - 0.5) * 15, vy: -Math.random() * 15 - 4, g: 0.36, drag: 0.985,
        r: Math.random() * 6 + 4, a: Math.random() * Math.PI, va: (Math.random() - 0.5) * 0.3,
        c: pick(cols), dot: false, life: 0, max: 120 + Math.random() * 30,
      });
    }
    fxStart();
  }

  /* ================= النوافذ المنبثقة ================= */
  let sheetTimer = null;
  function openSheet(html) {
    clearTimeout(sheetTimer);
    const sh = $('#sheet'), panel = $('.sheet-panel');
    sh.classList.remove('closing');
    panel.style.transform = ''; panel.style.transition = '';
    $('#sheet-body').innerHTML = html;
    sh.hidden = false;
    panel.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    const sh = $('#sheet');
    if (sh.hidden || sh.classList.contains('closing')) return;
    document.activeElement?.blur?.();
    sh.classList.add('closing');
    sheetTimer = setTimeout(() => {
      sh.hidden = true; sh.classList.remove('closing');
      $('.sheet-panel').style.transform = '';
      $('#sheet-body').innerHTML = '';
      document.body.style.overflow = '';
    }, reducedMotion() ? 0 : 240);
  }
  // اسحب للأسفل للإغلاق
  (() => {
    const panel = $('.sheet-panel');
    let y0 = null, dy = 0, drag = false;
    panel.addEventListener('touchstart', (e) => {
      y0 = panel.scrollTop <= 0 && !e.target.closest('input, textarea') ? e.touches[0].clientY : null; dy = 0; drag = false;
    }, { passive: true });
    panel.addEventListener('touchmove', (e) => {
      if (y0 == null) return;
      dy = e.touches[0].clientY - y0;
      if (!drag && dy < 0) { y0 = null; return; }
      if (dy > 8) drag = true;
      if (drag) { e.preventDefault(); panel.style.transition = 'none'; panel.style.transform = `translateY(${Math.max(0, dy - 8)}px)`; }
    }, { passive: false });
    panel.addEventListener('touchend', () => {
      if (drag) {
        panel.style.transition = '';
        if (dy > 110) closeSheet(); else panel.style.transform = '';
      }
      y0 = null; drag = false;
    });
  })();

  function confirmSheet({ title, text, ok, danger = false, onOk, extra = '' }) {
    openSheet(`<div class="form">
      <h2>${title}</h2><p class="lead">${text}</p>${extra}
      <div class="form-actions">
        <button class="btn ${danger ? 'danger' : 'accent'}" id="c-ok">${ok}</button>
        <button class="btn ghost" data-close>إلغاء</button>
      </div></div>`);
    $('#c-ok').onclick = () => { closeSheet(); onOk(); };
  }

  /* ---------- نموذج العادة ---------- */
  let draft = null;
  function openForm(h, tpl, focus = '') {
    const base = h || {
      id: null, type: 'build', name: '', emoji: EMOJIS[0], color: COLORS[state.habits.length % COLORS.length],
      days: [...ALL_DAYS], stack: '', cue: '', mini: '', identity: '', notes: '',
    };
    draft = { type: 'build', ...base, ...(tpl || {}), days: [...(tpl?.days || base.days)] };
    const isEdit = !!h;
    openSheet('<div id="form-host"></div>');
    paintForm(isEdit, h, focus);
  }

  function readDraftInputs() {
    const v = (id) => ($(id) ? $(id).value : undefined);
    if (v('#f-name') !== undefined) draft.name = v('#f-name');
    if (v('#f-stack') !== undefined) draft.stack = v('#f-stack');
    if (v('#f-cue') !== undefined) draft.cue = v('#f-cue');
    if (v('#f-mini') !== undefined) draft.mini = v('#f-mini');
    if (v('#f-id') !== undefined) draft.identity = v('#f-id');
    if (v('#f-notes') !== undefined) draft.notes = v('#f-notes');
  }

  function paintForm(isEdit, h, focus = '') {
    const quit = draft.type === 'quit';
    const hasMore = !!(draft.cue || (!quit && draft.mini) || draft.identity);
    $('#form-host').innerHTML = `<form class="form" id="habit-form" autocomplete="off">
      <h2>${isEdit ? 'تعديل العادة' : quit ? 'عادة أُقلع عنها' : 'عادة جديدة'}</h2>
      ${isEdit ? '' : `<div class="seg type-seg">
        <button type="button" data-type="build" class="${quit ? '' : 'on'}">🌱 أبنيها</button>
        <button type="button" data-type="quit" class="${quit ? 'on' : ''}">🛡️ أُقلع عنها</button>
      </div>`}

      <div class="name-row">
        <span class="name-emoji" id="f-preview" style="--c:${draft.color}">${esc(draft.emoji)}</span>
        <input class="input" id="f-name" maxlength="60" required placeholder="${quit ? 'ما الذي تريد تركه؟ مثل: التدخين' : 'ما العادة؟ مثل: القراءة'}" value="${esc(draft.name)}" enterkeyhint="done" />
      </div>
      ${quit ? '<p class="why quit-why">ستكون ✓ تلقائيًا كل يوم. ألغِ العلامة بنفسك فقط إن فعلتها.</p>' : ''}

      <div class="emojis" role="listbox" aria-label="الرمز">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" class="${e === draft.emoji ? 'on' : ''}">${e}</button>`).join('')}</div>
      <div class="colors" aria-label="اللون">${COLORS.map((c) => `<button type="button" data-color="${c}" style="--c:${c}" class="${c === draft.color ? 'on' : ''}" aria-label="لون"></button>`).join('')}</div>

      ${quit ? '' : `<div class="field"><label>الأيام</label>
        <div class="days">${orderedDays().map((d) => `<button type="button" data-day="${d}" class="${draft.days.includes(d) ? 'on' : ''}" title="${DAY_LONG[d]}">${DAY_LETTER[d]}</button>`).join('')}</div>
      </div>`}

      ${quit ? `<div class="field">
        <label for="f-stack">ماذا ستفعل بدلًا منها حين تأتيك الرغبة؟</label>
        <input class="input" id="f-stack" maxlength="80" placeholder="أشرب ماء وأمشي دقيقتين" value="${esc(draft.stack)}" enterkeyhint="done" />
        <p class="why">خطة «إذا جاءت الرغبة، سأفعل كذا» تساعد على كسر العادات التلقائية.</p>
      </div>
      <div class="field">
        <label for="f-mini">الحد المسموح <small>اختياري</small></label>
        <input class="input" id="f-mini" maxlength="60" placeholder="لقمة واحدة · أنتبه وأتوقف فورًا" value="${esc(draft.mini)}" enterkeyhint="done" />
        <p class="why">حدّده الآن لا وقت الرغبة. البقاء ضمنه يُحسب يومًا ناجحًا، فلا تقع في فخ «خلاص خربت». اتركه فارغًا لما يجرّ قليلُه كثيرَه، كالتدخين.</p>
      </div>` : `<div class="field">
        <label for="f-stack">متى؟ اربطها بشيء تفعله كل يوم</label>
        <div class="input-prefix"><span>بعد أن</span><input class="input" id="f-stack" maxlength="80" placeholder="أصلّي الفجر" value="${esc(draft.stack)}" enterkeyhint="done" /></div>
        <p class="why">ربط العادة بإشارة ثابتة في يومك من أقوى طرق تثبيتها.</p>
      </div>`}

      <details class="more-fields" ${hasMore ? 'open' : ''}>
        <summary>${quit ? 'اعرف عدوّك' : 'اجعل الالتزام أسهل'} <small>اختياري</small></summary>
        <div class="field">
          <label for="f-cue">${quit ? 'متى أو أين تشتد الرغبة؟' : 'أين وفي أي وقت؟'}</label>
          <input class="input" id="f-cue" maxlength="80" placeholder="${quit ? 'بعد الأكل، ومع التوتر' : 'في غرفة المعيشة، 7:00 صباحًا'}" value="${esc(draft.cue)}" enterkeyhint="done" />
          <p class="why">${quit ? 'معرفة المحفّز تجعلك تتوقعه وتستعد له.' : 'تحديد «متى وأين» يحوّل النية إلى فعل.'}</p>
        </div>
        ${quit ? '' : `<div class="field">
          <label for="f-mini">النسخة المصغرة للأيام الصعبة</label>
          <input class="input" id="f-mini" maxlength="60" placeholder="اقرأ صفحة واحدة" value="${esc(draft.mini)}" enterkeyhint="done" />
          <p class="why">دقيقتان فقط — تحمي سلسلتك حين يضيق الوقت.</p>
        </div>`}
        <div class="field">
          <label for="f-id">من تريد أن تكون؟</label>
          <div class="input-prefix"><span>أنا شخص</span><input class="input" id="f-id" maxlength="60" placeholder="${quit ? 'لا يدخّن' : 'يقرأ كل يوم'}" value="${esc(draft.identity)}" enterkeyhint="done" /></div>
          <p class="why">كل يوم تلتزم فيه «صوت» لهذه الهوية.</p>
        </div>
      </details>

      <div class="field notes-field">
        <label for="f-notes">📝 ملاحظات</label>
        <textarea class="input" id="f-notes" rows="3" maxlength="2000" placeholder="${quit ? 'ما الذي يثير الرغبة؟ ما الذي نجح معك؟' : 'أفكار، تقدّم، ما ينفعك وما لا ينفعك…'}">${esc(draft.notes || '')}</textarea>
        ${isEdit ? '<p class="why">تُحفظ تلقائيًا وأنت تكتب.</p>' : ''}
      </div>

      <div class="form-actions">
        <button type="submit" class="btn accent">${isEdit ? 'حفظ' : 'إضافة'}</button>
        <button type="button" class="btn ghost" data-close>إلغاء</button>
      </div>
      ${isEdit ? `<button type="button" class="btn ghost block arch-btn" id="f-archive">🗄️ أرشفة العادة</button>
      <p class="why arch-why">تختفي من يومك دون أن تفقد سجلها، ويمكنك استعادتها لاحقًا.</p>` : ''}
    </form>`;

    const form = $('#habit-form');
    const notes = $('#f-notes');
    const grow = () => { notes.style.height = 'auto'; notes.style.height = `${Math.min(260, notes.scrollHeight + 2)}px`; };
    grow();
    notes.addEventListener('input', () => {
      grow();
      draft.notes = notes.value;
      if (isEdit) { const hh = habitById(h.id); if (hh) { hh.notes = notes.value.trim(); save(); } }
    });
    if (focus === 'notes') setTimeout(() => notes.scrollIntoView({ block: 'center', behavior: 'smooth' }), 260);
    if (focus === 'stack') setTimeout(() => { const f = $('#f-stack'); f.scrollIntoView({ block: 'center' }); f.focus(); }, 260);
    if ($('#f-archive')) $('#f-archive').onclick = () => { closeSheet(); archiveHabit(h.id); };
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button[type="button"]'); if (!b) return;
      if (b.dataset.type && b.dataset.type !== draft.type) {
        readDraftInputs();
        draft.type = b.dataset.type;
        haptic();
        return paintForm(isEdit, h);
      }
      if (b.dataset.emoji) {
        draft.emoji = b.dataset.emoji; $('#f-preview').textContent = draft.emoji;
        $$('[data-emoji]', form).forEach((x) => x.classList.toggle('on', x === b));
      }
      if (b.dataset.color) {
        draft.color = b.dataset.color; $('#f-preview').style.setProperty('--c', draft.color);
        $$('[data-color]', form).forEach((x) => x.classList.toggle('on', x === b));
      }
      if (b.dataset.day) {
        const d = Number(b.dataset.day);
        draft.days = draft.days.includes(d) ? draft.days.filter((x) => x !== d) : [...draft.days, d].sort();
        b.classList.toggle('on', draft.days.includes(d));
      }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      readDraftInputs();
      const name = draft.name.trim();
      if (!name) { $('#f-name').focus(); return; }
      if (state.habits.some((x) => x.id !== draft.id && normH(x.name) === normH(name))) { toast('لديك عادة بنفس الاسم', 'اختر اسمًا مختلفًا'); return; }
      if (!quit && !draft.days.length) { toast('اختر يومًا واحدًا على الأقل'); return; }
      const data = {
        type: quit ? 'quit' : 'build',
        name, emoji: draft.emoji, color: draft.color,
        days: quit ? [...ALL_DAYS] : draft.days,
        stack: quit ? draft.stack.trim() : draft.stack.trim().replace(/^بعد\s+(أن\s+)?/, ''),
        cue: draft.cue.trim(),
        mini: draft.mini.trim(),
        identity: draft.identity.trim().replace(/^أنا\s+(شخص\s+)?/, ''),
        notes: (draft.notes || '').trim(),
      };
      if (isEdit) {
        Object.assign(habitById(h.id), data);
        toast('تم حفظ التعديلات');
      } else {
        state.habits.push({ id: uid(), created: todayKey(), ...data });
        if (quit) toast('بدأت رحلة الإقلاع 🛡️', 'كل يوم نظيف يُحسب لك تلقائيًا');
        else toast('أُضيفت العادة 🌱', data.stack ? `تذكّر: بعد أن ${data.stack}` : 'ابدأ بها اليوم');
      }
      save(); closeSheet(); render({ flip: true });
    });
  }

  /* ================= Excel ================= */
  const H_COLS = {
    id: ['المعرف', 'id'],
    name: ['العادة', 'الاسم', 'name', 'habit'],
    emoji: ['الرمز', 'emoji', 'icon'],
    color: ['اللون', 'color', 'colour'],
    type: ['النوع', 'type', 'kind'],
    days: ['الأيام', 'days', 'schedule'],
    stack: ['بعد أن', 'stack', 'after'],
    cue: ['متى وأين', 'أين', 'cue', 'when', 'where'],
    mini: ['النسخة المصغرة', 'المصغرة', 'الحد المسموح', 'mini', 'tiny', 'limit'],
    identity: ['الهوية', 'أنا شخص', 'identity'],
    created: ['تاريخ البدء', 'البدء', 'created', 'start'],
    archived: ['مؤرشفة منذ', 'مؤرشفة', 'archived'],
    off: ['فترات الأرشفة', 'paused'],
    notes: ['ملاحظات', 'notes'],
  };
  const L_COLS = { date: ['التاريخ', 'date', 'day'], name: ['العادة', 'habit', 'name'], status: ['الحالة', 'status', 'done'], id: ['المعرف', 'id'] };
  const NON_HABIT_COLS = ['التاريخ', 'اليوم', 'المنجز', 'النسبة', 'date', 'day', 'weekday', 'total', 'ملاحظات', 'notes'];

  const normH = (s) => normDigits(String(s ?? '')).trim().toLowerCase().replace(/[ً-ْ]/g, '').replace(/\s+/g, ' ');
  function findCol(headers, aliases) {
    const hs = headers.map(normH);
    for (const a of aliases) { const i = hs.findIndex((h) => h === normH(a)); if (i >= 0) return headers[i]; }
    for (const a of aliases.filter((x) => x.length >= 4)) { const i = hs.findIndex((h) => h.includes(normH(a))); if (i >= 0) return headers[i]; }
    return null;
  }

  function parseDateCell(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && isFinite(v)) {
      const p = XLSX.SSF.parse_date_code(v);
      return p ? `${p.y}-${pad(p.m)}-${pad(p.d)}` : null;
    }
    if (v instanceof Date && !isNaN(v)) return keyOf(v);
    const s = normDigits(v).trim();
    let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
    if (m) return `${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
    if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`;
    return null;
  }
  function parseStatus(v) {
    if (v === true) return 'done';
    if (typeof v === 'number') return v >= 1 ? 'done' : v > 0 ? 'mini' : null;
    const s = normH(v);
    if (!s) return null;
    if (['مصغرة', 'مصغر', 'نسخة مصغرة', '½', 'mini', 'partial', 'جزئي', 'نصف', '0.5'].includes(s)) return 'mini';
    if (['تم', '✓', '✔', '✅', '☑', 'نعم', 'done', 'yes', 'y', 'x', '1', 'true', 'منجز', 'أنجزت', 'انجزت'].includes(s)) return 'done';
    return null;
  }
  const DAY_WORDS = { 'احد': 0, 'أحد': 0, 'الاحد': 0, 'الأحد': 0, 'sun': 0, 'اثنين': 1, 'الاثنين': 1, 'الإثنين': 1, 'إثنين': 1, 'mon': 1, 'ثلاثاء': 2, 'الثلاثاء': 2, 'tue': 2, 'اربعاء': 3, 'أربعاء': 3, 'الاربعاء': 3, 'الأربعاء': 3, 'wed': 3, 'خميس': 4, 'الخميس': 4, 'thu': 4, 'جمعة': 5, 'الجمعة': 5, 'fri': 5, 'سبت': 6, 'السبت': 6, 'sat': 6 };
  function parseDays(v) {
    const s = normH(v);
    if (!s || /يومي|كل يوم|daily|every/.test(s)) return [...ALL_DAYS];
    const out = new Set();
    for (const tok of s.split(/[،,;|\s/]+/).filter(Boolean)) {
      const t = tok.replace(/[^\p{L}\p{N}]/gu, '');
      if (/^[0-6]$/.test(t)) out.add(+t);
      else if (t in DAY_WORDS) out.add(DAY_WORDS[t]);
      else if (t.slice(0, 3) in DAY_WORDS) out.add(DAY_WORDS[t.slice(0, 3)]);
    }
    return out.size ? [...out].sort() : [...ALL_DAYS];
  }
  const parseType = (v) => (/إقلاع|اقلاع|ترك|quit|break/.test(normH(v)) ? 'quit' : 'build');
  function parseSlip(v) {
    if (v === false || v === 0) return true;
    return ['✗', '✘', '×', 'x', 'زلة', 'slip', 'لا', 'no', '0', 'false'].includes(normH(v));
  }
  function parseArchive(a, off) {
    const o = {};
    const ak = parseDateCell(a); if (ak) o.archived = ak;
    const pairs = [...String(off || '').matchAll(/(\d{4}-\d{2}-\d{2})\D+?(\d{4}-\d{2}-\d{2})/g)].map((m) => [m[1], m[2]]);
    if (pairs.length) o.off = pairs;
    return o;
  }
  const daysText = (days) => (days.length === 7 ? 'يوميًا' : orderedDays().filter((d) => days.includes(d)).map((d) => DAY_LONG[d]).join('، '));
  const habitLabel = (h) => `${h.emoji} ${h.name}`;

  function sheetRows(ws) { return XLSX.utils.sheet_to_json(ws, { defval: '', raw: true }); }
  function findSheet(wb, names) {
    const n = wb.SheetNames.find((s) => names.some((x) => normH(s).includes(normH(x))));
    return n ? wb.Sheets[n] : null;
  }

  function parseWorkbook(wb) {
    const habits = [];
    const log = {};
    const byName = new Map();
    const register = (h) => { habits.push(h); byName.set(normH(h.name), h); byName.set(normH(habitLabel(h)), h); };
    const resolve = (name, id) => (id && habits.find((h) => h.id === String(id))) || byName.get(normH(name)) || null;

    // 1) العادات
    const hs = findSheet(wb, ['العادات', 'habits']);
    if (hs) {
      const rows = sheetRows(hs);
      if (rows.length) {
        const hdr = Object.keys(rows[0]);
        const col = Object.fromEntries(Object.entries(H_COLS).map(([k, a]) => [k, findCol(hdr, a)]));
        if (col.name) {
          rows.forEach((r, i) => {
            const name = String(r[col.name] ?? '').trim();
            if (!name) return;
            const color = String(col.color ? r[col.color] : '').trim();
            const type = parseType(col.type ? r[col.type] : '');
            register({
              id: (col.id && String(r[col.id]).trim()) || uid() + i,
              type,
              name,
              emoji: (col.emoji && String(r[col.emoji]).trim()) || '✨',
              color: /^#[0-9a-f]{6}$/i.test(color) ? color.toUpperCase() : COLORS[i % COLORS.length],
              days: type === 'quit' ? [...ALL_DAYS] : parseDays(col.days ? r[col.days] : ''),
              stack: col.stack ? String(r[col.stack]).trim().replace(/^بعد\s+(أن\s+)?/, '') : '',
              cue: col.cue ? String(r[col.cue]).trim() : '',
              mini: col.mini ? String(r[col.mini]).trim() : '',
              identity: col.identity ? String(r[col.identity]).trim().replace(/^أنا\s+(شخص\s+)?/, '') : '',
              created: (col.created && parseDateCell(r[col.created])) || null,
              notes: col.notes ? String(r[col.notes]).trim() : '',
              ...parseArchive(col.archived ? r[col.archived] : '', col.off ? r[col.off] : ''),
            });
          });
        }
      }
    }

    const put = (k, h, st) => { if (k && h && st) (log[k] = log[k] || {})[h.id] = st; };
    const mark = (h, v) => (isQuit(h) ? (parseSlip(v) ? 'slip' : parseStatus(v) === 'mini' ? 'mini' : null) : parseStatus(v));

    // 2) السجل (صيغة طويلة)
    const ls = findSheet(wb, ['السجل', 'log']);
    let usedLog = false;
    if (ls) {
      const rows = sheetRows(ls);
      if (rows.length) {
        const hdr = Object.keys(rows[0]);
        const c = Object.fromEntries(Object.entries(L_COLS).map(([k, a]) => [k, findCol(hdr, a)]));
        if (c.date && (c.name || c.id)) {
          usedLog = true;
          for (const r of rows) {
            const k = parseDateCell(r[c.date]);
            let h = resolve(c.name ? r[c.name] : '', c.id ? r[c.id] : '');
            if (!h && c.name && String(r[c.name]).trim()) {
              h = { id: uid() + habits.length, type: 'build', name: String(r[c.name]).trim(), emoji: '✨', color: COLORS[habits.length % COLORS.length], days: [...ALL_DAYS], stack: '', cue: '', mini: '', identity: '', created: null };
              register(h);
            }
            put(k, h, c.status ? mark(h, r[c.status]) : (isQuit(h) ? null : 'done'));
          }
        }
      }
    }

    // 3) جدول عريض (تاريخ + عمود لكل عادة) — احتياطي
    if (!usedLog) {
      const order = ['الجدول', 'المتابعة', 'tracker', 'السجل', 'log'];
      let ts = findSheet(wb, order);
      if (!ts) {
        ts = wb.SheetNames.map((n) => wb.Sheets[n]).find((s) => {
          const r = sheetRows(s); return r.length && findCol(Object.keys(r[0]), ['التاريخ', 'date']);
        });
      }
      if (ts) {
        const rows = sheetRows(ts);
        if (rows.length) {
          const hdr = Object.keys(rows[0]);
          const dateCol = findCol(hdr, ['التاريخ', 'date']);
          if (dateCol) {
            const habitCols = hdr.filter((h) => h !== dateCol && !h.startsWith('__EMPTY') && !NON_HABIT_COLS.some((x) => normH(h) === normH(x)));
            const map = new Map();
            habitCols.forEach((hc) => {
              let h = resolve(hc);
              if (!h) {
                const m = String(hc).trim().match(/^(\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*)\s*(.+)$/u);
                h = { id: uid() + habits.length, type: 'build', name: m ? m[2].trim() : String(hc).trim(), emoji: m ? m[1] : '✨', color: COLORS[habits.length % COLORS.length], days: [...ALL_DAYS], stack: '', cue: '', mini: '', identity: '', created: null };
                register(h);
              }
              map.set(hc, h);
            });
            for (const r of rows) {
              const k = parseDateCell(r[dateCol]);
              for (const [hc, h] of map) put(k, h, mark(h, r[hc]));
            }
          }
        }
      }
    }

    // تواريخ البدء: الأقدم بين المذكور وأول تسجيل
    const t = todayKey();
    let logCount = 0;
    for (const h of habits) {
      let first = h.created || t;
      for (const k in log) if (log[k][h.id]) { logCount++; if (k < first) first = k; }
      h.created = first;
    }
    return { habits, log, logCount };
  }

  /* ---------- كاتب xlsx مصغّر ----------
   * يكتب الحد الأدنى الذي يحتاجه Excel فقط، ويضغطه بضغط المتصفح الأصلي.
   * الحجم: نحو 10–15 مرة أصغر من ملفات SheetJS الافتراضية.
   */
  const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  const H_HEAD = ['العادة', 'النوع', 'الرمز', 'اللون', 'الأيام', 'بعد أن (أو البديل)', 'متى وأين', 'المصغرة أو الحد المسموح', 'الهوية (أنا شخص…)', 'تاريخ البدء', 'مؤرشفة منذ', 'فترات الأرشفة', 'ملاحظات'];
  const xmlEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colName = (i) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const excelSerial = (k) => daysBetween('1899-12-30', k);
  const NS_MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const STYLES_XML = `${XML_HEAD}<styleSheet xmlns="${NS_MAIN}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

  function xlsxParts(sheets) {
    const sst = [], sstIdx = new Map();
    let sstCount = 0;
    const si = (str) => { sstCount++; let i = sstIdx.get(str); if (i === undefined) { i = sst.length; sst.push(str); sstIdx.set(str, i); } return i; };
    const sheetXml = sheets.map((sh) => {
      let x = `${XML_HEAD}<worksheet xmlns="${NS_MAIN}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`;
      if (sh.widths) x += `<cols>${sh.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`;
      x += '<sheetData>';
      sh.rows.forEach((row, r) => {
        let cells = '';
        row.forEach((v, c) => {
          if (v === null || v === undefined || v === '') return;
          const ref = colName(c) + (r + 1);
          const s = r === 0 ? ' s="2"' : (c === sh.dateCol && typeof v === 'number' ? ' s="1"' : '');
          cells += typeof v === 'number' ? `<c r="${ref}"${s}><v>${v}</v></c>` : `<c r="${ref}"${s} t="s"><v>${si(String(v))}</v></c>`;
        });
        if (cells) x += `<row r="${r + 1}">${cells}</row>`;
      });
      return x + '</sheetData></worksheet>';
    });
    const n = sheets.length;
    const T = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
    const CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    return [
      ['[Content_Types].xml', `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${CT}sheet.main+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${CT}worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${CT}styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${CT}sharedStrings+xml"/></Types>`],
      ['_rels/.rels', `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${T}officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${XML_HEAD}<workbook xmlns="${NS_MAIN}" xmlns:r="${NS_REL}"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xmlEsc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${T}worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${T}styles" Target="styles.xml"/><Relationship Id="rId${n + 2}" Type="${T}sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
      ['xl/styles.xml', STYLES_XML],
      ...sheetXml.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
      ['xl/sharedStrings.xml', `${XML_HEAD}<sst xmlns="${NS_MAIN}" count="${sstCount}" uniqueCount="${sst.length}">${sst.map((s) => `<si><t${/^\s|\s$/.test(s) ? ' xml:space="preserve"' : ''}>${xmlEsc(s)}</t></si>`).join('')}</sst>`],
    ];
  }

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  const crc32 = (u8) => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  async function deflateRaw(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    try {
      const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(s).arrayBuffer());
    } catch { return null; }
  }
  async function zipFiles(entries) {
    const enc = new TextEncoder();
    const now = new Date();
    const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const local = [], central = [];
    let offset = 0;
    for (const [name, text] of entries) {
      const nameB = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const def = await deflateRaw(data);
      const z = !!def && def.length < data.length;
      const body = z ? def : data;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, z ? 8 : 0, true);
      h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true); h.setUint32(14, crc, true);
      h.setUint32(18, body.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nameB.length, true);
      local.push(new Uint8Array(h.buffer), nameB, body);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, z ? 8 : 0, true);
      c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true); c.setUint32(16, crc, true);
      c.setUint32(20, body.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nameB.length, true);
      c.setUint32(42, offset, true);
      central.push(new Uint8Array(c.buffer), nameB);
      offset += 30 + nameB.length + body.length;
    }
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, entries.length, true); e.setUint16(10, entries.length, true);
    e.setUint32(12, cdSize, true); e.setUint32(16, offset, true);
    return new Blob([...local, ...central, new Uint8Array(e.buffer)], { type: XLSX_MIME });
  }
  const makeXlsx = (sheets) => zipFiles(xlsxParts(sheets));

  // على الجوال: قائمة المشاركة (حفظ في الملفات، iCloud، واتساب…). على الكمبيوتر: تنزيل مباشر.
  async function deliverFile(blob, filename) {
    try {
      const file = new File([blob], filename, { type: XLSX_MIME });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file] });
        return true;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return false;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }
  const fmtSize = (n) => (n < 1024 ? `${n} بايت` : `${Math.round(n / 1024)} KB`);

  function exportNames() {
    const used = new Set(), m = new Map();
    for (const h of state.habits) {
      const base = h.name.trim() || 'عادة';
      let n = base, i = 2;
      while (used.has(normH(n))) n = `${base} ${i++}`;
      used.add(normH(n)); m.set(h.id, n);
    }
    return m;
  }

  async function buildExport() {
    const names = exportNames();
    const hRows = [H_HEAD];
    state.habits.forEach((h) => hRows.push([
      names.get(h.id), h.type === 'quit' ? 'إقلاع' : 'بناء', h.emoji, h.color, h.type === 'quit' ? '' : daysText(h.days),
      h.stack, h.cue, h.mini, h.identity, excelSerial(h.created),
      h.archived || '', (h.off || []).map(([a, b]) => `${a} إلى ${b}`).join('، '), h.notes || '',
    ]));
    // السجل: صف لكل يوم فيه حدث، وعمود لكل عادة. ✓ تم · ½ مصغرة · ✗ زلّة
    const lRows = [['التاريخ', ...state.habits.map((h) => names.get(h.id))]];
    Object.keys(state.log).sort().reverse().forEach((k) => {
      let any = false;
      const row = [excelSerial(k), ...state.habits.map((h) => {
        const v = state.log[k][h.id];
        const m = v === 'done' ? '✓' : v === 'mini' ? '½' : v === 'slip' ? '✗' : '';
        if (m) any = true;
        return m;
      })];
      if (any) lRows.push(row);
    });
    const blob = await makeXlsx([
      { name: 'العادات', rows: hRows, widths: [16, 7, 6, 9, 22, 20, 20, 20, 18, 11, 11, 24, 40], dateCol: 9 },
      { name: 'السجل', rows: lRows, widths: [11, ...state.habits.map((h) => Math.min(18, Math.max(8, names.get(h.id).length + 2)))], dateCol: 0 },
    ]);
    return blob;
  }

  function markExported() {
    state.settings.lastExport = new Date().toISOString();
    state.settings.snoozeUntil = null;
    save();
  }

  // يجب أن تُستدعى مباشرة من الضغطة (بلا await قبلها) ليسمح Safari بالحافظة
  function exportExcel() {
    if (!state.habits.length) return toast('لا توجد عادات للتصدير بعد');
    if (viaShortcut()) return shortcutBackup();
    return shareExport();
  }

  async function shareExport() {
    const blob = await buildExport();
    const ok = await deliverFile(blob, `habits-${todayKey()}.xlsx`);
    if (!ok) return;
    markExported();
    toast('تم التصدير ✓', `حجم الملف ${fmtSize(blob.size)} — بياناتك في أمان`);
    render();
  }

  /* ---------- الحفظ في iCloud بضغطة: الحافظة (Base64) ← اختصار iOS ---------- */
  const viaShortcut = () => state.settings.saveMode === 'shortcut';
  const shortcutName = () => (state.settings.shortcutName || '').trim() || 'حفظ عادة';
  function bytesToBase64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function openURL(u) { (window.__openURL || ((x) => { location.href = x; }))(u); }

  function shortcutBackup() {
    const name = `habits-${todayKey()}.xlsx`;
    const b64p = buildExport().then((b) => b.arrayBuffer()).then((buf) => bytesToBase64(new Uint8Array(buf)));
    const go = () => {
      markExported();
      render();
      toast('أُرسلت النسخة إلى iCloud ☁️', `عبر اختصار «${shortcutName()}»`);
      openURL(`shortcuts://run-shortcut?name=${encodeURIComponent(shortcutName())}&input=text&text=${encodeURIComponent(name)}`);
    };
    const fail = () => {
      toast('تعذّر النسخ إلى الحافظة', 'استخدمت المشاركة العادية بدلًا منها');
      shareExport();
    };
    if (!navigator.clipboard || !window.isSecureContext) return fail();
    // نمرّر Promise إلى ClipboardItem ليبقى النسخ «داخل الضغطة» رغم أن بناء الملف غير متزامن
    if (window.ClipboardItem && navigator.clipboard.write) {
      let item = null;
      try { item = new ClipboardItem({ 'text/plain': b64p.then((t) => new Blob([t], { type: 'text/plain' })) }); } catch { /* نكمل */ }
      if (item) {
        navigator.clipboard.write([item]).then(go, () => b64p.then((t) => navigator.clipboard.writeText(t)).then(go, fail));
        return;
      }
    }
    b64p.then((t) => navigator.clipboard.writeText(t)).then(go, fail);
  }

  function shortcutHelp() {
    const inBrowser = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone;
    openSheet(`<div class="form sc-help">
      <h2>الحفظ في iCloud بضغطة</h2>
      <p class="lead">يحفظ التطبيق ملف Excel في مجلد تختاره على iCloud Drive، باسم فيه تاريخ اليوم، عبر اختصار تُعدّه مرة واحدة فقط.</p>
      <div class="field">
        <label for="sc-name">اسم الاختصار (يجب أن يطابقه تمامًا)</label>
        <input class="input" id="sc-name" maxlength="40" value="${esc(shortcutName())}" enterkeyhint="done" />
      </div>
      <ol class="steps">
        <li>افتح تطبيق <b>الاختصارات</b> واضغط <b>+</b>، وسمّه <b class="sc-n">${esc(shortcutName())}</b>.</li>
        <li>أضف إجراء <b>الحصول على الحافظة</b>.</li>
        <li>أضف <b>ترميز Base64</b>، ثم اضغط كلمة «ترميز» وغيّرها إلى <b>فك الترميز</b>.</li>
        <li>أضف <b>تعيين الاسم</b>، واضغط مكان الاسم واختر من شريط المتغيرات فوق لوحة المفاتيح <b>مُدخل الاختصار</b>. يجب أن يظهر كمربع ملوّن، فلا تكتبه بيدك.</li>
        <li>أضف <b>حفظ الملف</b>، وأطفئ <b>السؤال عن مكان الحفظ</b>، ثم اضغط اسم المجلد الأزرق واختر مجلدًا في iCloud Drive.</li>
        <li>عند أول تشغيل اختر <b>السماح دائمًا</b> للحافظة. بعد الحفظ ارجع إلى التطبيق بالسحب.</li>
      </ol>
      ${inBrowser ? '<p class="why warn-note">أنت تفتح الموقع من Safari. افتحه من أيقونة الشاشة الرئيسية، فبيانات Safari منفصلة عن بيانات التطبيق.</p>' : ''}
      <p class="why">تشغيل الاختصار من الشاشة الرئيسية وحده لا يفيد: يجب تشغيله من زر الحفظ في التطبيق، لأن الزر هو الذي يضع الملف في الحافظة.</p>
      <div class="form-actions">
        <button class="btn accent" id="sc-try">${ICON.cloud} جرّب الآن</button>
        <button class="btn ghost" data-close>تم</button>
      </div>
    </div>`);
    const inp = $('#sc-name');
    inp.addEventListener('input', () => {
      state.settings.shortcutName = inp.value; save();
      $('.sc-n').textContent = shortcutName();
    });
    $('#sc-try').onclick = () => { closeSheet(); exportExcel(); };
  }

  async function downloadTemplate() {
    const today = excelSerial(todayKey());
    const build = TEMPLATES.filter((x) => x.type !== 'quit').slice(0, 2);
    const quit = TEMPLATES.find((x) => x.type === 'quit');
    const hRows = [H_HEAD,
      ...build.map((x, i) => [x.name, 'بناء', x.emoji, x.color, i ? 'السبت، الاثنين، الأربعاء' : 'يوميًا', x.stack, x.cue, x.mini, x.identity, today]),
      [quit.name, 'إقلاع', quit.emoji, quit.color, '', quit.stack, quit.cue, quit.mini || '', quit.identity, today]];
    const lRows = [['التاريخ', ...hRows.slice(1).map((r) => r[0])], [today, '✓', '½', '✗']];
    const help = [
      ['كيف تستخدم هذا القالب'],
      ['1) ورقة «العادات»: سطر لكل عادة. العمود الإلزامي الوحيد هو «العادة». «النوع»: بناء أو إقلاع.'],
      ['2) «الأيام»: اكتب «يوميًا» أو أسماء الأيام مفصولة بفاصلة. عادات الإقلاع يومية دائمًا.'],
      ['3) ورقة «السجل»: صف لكل يوم، وعمود لكل عادة بنفس اسمها: ✓ تم · ½ نسخة مصغرة (أو «ضمن الحد» لعادات الإقلاع) · ✗ زلّة.'],
      ['   اترك الخانة فارغة إن لم تُنجز العادة — أما عادات الإقلاع فالخانة الفارغة تعني يومًا نظيفًا.'],
      ['4) ثم من التطبيق: Excel ← استيراد من Excel.'],
    ];
    const blob = await makeXlsx([
      { name: 'تعليمات', rows: help, widths: [110] },
      { name: 'العادات', rows: hRows, widths: [16, 7, 6, 9, 26, 20, 20, 20, 18, 11], dateCol: 9 },
      { name: 'السجل', rows: lRows, widths: [11, 12, 12, 12], dateCol: 0 },
    ]);
    deliverFile(blob, 'habits-template.xlsx');
  }

  // تذكير النسخة الاحتياطية
  function backupInfo() {
    const every = Number(state.settings.backupEvery ?? 3);
    if (!every || !state.habits.length) return { due: false };
    const t = todayKey();
    const le = state.settings.lastExport;
    const since = le ? Math.max(0, daysBetween(keyOf(new Date(le)), t)) : Math.max(0, daysBetween(earliestStart(), t));
    const snoozed = state.settings.snoozeUntil && state.settings.snoozeUntil > t;
    return { due: since >= every && !snoozed, since, never: !le };
  }

  // مكتبة قراءة Excel كبيرة (500 KB)، فنحمّلها فقط عند الاستيراد لا عند فتح التطبيق
  let xlsxLoading = null;
  function loadXLSX() {
    if (window.XLSX) return Promise.resolve();
    return (xlsxLoading = xlsxLoading || new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'vendor/xlsx.core.min.js';
      sc.onload = () => res(); sc.onerror = () => { xlsxLoading = null; rej(new Error('تعذّر تحميل قارئ Excel')); };
      document.head.appendChild(sc);
    }));
  }

  async function importFile(file) {
    try {
      await loadXLSX();
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { raw: true });
      const parsed = parseWorkbook(wb);
      if (!parsed.habits.length) {
        return confirmSheet({ title: 'لم أجد عادات في الملف', text: 'تأكد أن الملف يحتوي ورقة «العادات» بعمود «العادة»، أو جدولًا بعمود «التاريخ» وعمود لكل عادة. يمكنك تحميل القالب الفارغ كمثال.', ok: 'تحميل القالب', onOk: downloadTemplate });
      }
      const hasData = state.habits.length > 0;
      openSheet(`<div class="form">
        <h2>استيراد من Excel</h2>
        <p class="lead">وجدت <b>${countHabits(parsed.habits.length)}</b> و<b class="num">${parsed.logCount}</b> ${parsed.logCount === 1 ? 'تسجيل' : parsed.logCount <= 10 ? 'تسجيلات' : 'تسجيلًا'} في «${esc(file.name)}».</p>
        <div class="list">${parsed.habits.slice(0, 8).map((h) => `<div class="manage" style="--c:${h.color}"><div class="emoji">${esc(h.emoji)}</div><div class="body"><div class="name">${esc(h.name)}</div><div class="cue">${isQuit(h) ? '🛡️ إقلاع' : daysText(h.days)}</div></div></div>`).join('')}
        ${parsed.habits.length > 8 ? `<p class="sub">و${parsed.habits.length - 8} أخرى…</p>` : ''}</div>
        <div class="form-actions" style="flex-direction:column">
          ${hasData ? `<button class="btn accent block" id="imp-merge">دمج مع بياناتي الحالية</button>
          <button class="btn danger block" id="imp-replace">استبدال كل بياناتي</button>` : `<button class="btn accent block" id="imp-replace">استيراد</button>`}
          <button class="btn ghost block" data-close>إلغاء</button>
        </div></div>`);
      $('#imp-replace').onclick = () => {
        state.habits = parsed.habits; state.log = parsed.log; save(); closeSheet(); go('today');
        toast('تم الاستيراد ✓', `${countHabits(parsed.habits.length)} جاهزة للمتابعة`);
      };
      const m = $('#imp-merge');
      if (m) m.onclick = () => { mergeImport(parsed); closeSheet(); go('today'); toast('تم الدمج ✓'); };
    } catch (err) {
      console.error(err);
      toast('تعذّرت قراءة الملف', 'تأكد أنه ملف Excel ‎(.xlsx)‎ صالح');
    }
  }

  function mergeImport(parsed) {
    const idMap = new Map();
    for (const h of parsed.habits) {
      const ex = state.habits.find((x) => x.id === h.id) || state.habits.find((x) => normH(x.name) === normH(h.name));
      if (ex) {
        idMap.set(h.id, ex.id);
        if (h.created < ex.created) ex.created = h.created;
        if (h.archived && !ex.archived) ex.archived = h.archived;
        if (h.off && !ex.off) ex.off = h.off;
        if (h.notes && !ex.notes) ex.notes = h.notes;
      } else {
        state.habits.push(h); idMap.set(h.id, h.id);
      }
    }
    for (const k in parsed.log) for (const id in parsed.log[k]) {
      const tid = idMap.get(id); if (!tid) continue;
      (state.log[k] = state.log[k] || {})[tid] = parsed.log[k][id];
    }
    save();
  }

  /* ================= ربط الأحداث ================= */
  function archiveHabit(id) {
    const h = habitById(id); if (!h || h.archived) return;
    h.archived = todayKey();
    ui.archOpen = true;
    save(); haptic(); render({ flip: true }); updateBadge();
    toast('أُرشفت العادة 🗄️', 'سجلها محفوظ في «المؤرشفة» أسفل صفحة العادات', { label: 'تراجع', fn: () => restoreHabit(id, true) });
  }
  function restoreHabit(id, undo = false) {
    const h = habitById(id); if (!h || !h.archived) return;
    // الأيام التي قضتها مؤرشفة لا تُحسب عليك ولا تكسر السلسلة
    if (h.archived < todayKey()) h.off = [...(h.off || []), [h.archived, todayKey()]];
    delete h.archived;
    save(); haptic(); render({ flip: true }); updateBadge();
    toast(undo ? 'تم التراجع' : 'عادت العادة إلى يومك 🌱', undo ? '' : 'أيام الأرشفة لا تُحسب عليك');
  }

  // ملخص الفترة الماضية في لافتة البداية الجديدة: تعزيز لما نجح، وانطلاقة لما بعده
  function recap(month) {
    const t = todayKey();
    const to = addDays(t, -1);
    let from = addDays(t, -7);
    if (month) { const d = fromKey(to); from = keyOf(new Date(d.getFullYear(), d.getMonth(), 1)); }
    const all = rangeStats(from, to, live());
    if (!all.total) return '';
    const pct = Math.round((all.done / all.total) * 100);
    let best = null;
    for (const h of live()) {
      const r = rangeStats(from, to, [h]);
      if (r.total >= 3 && (!best || r.done / r.total > best.p)) best = { h, p: r.done / r.total, r };
    }
    const b = best && best.p > 0 ? ` أفضل عاداتك: ${esc(best.h.name)} (${best.r.done}/${best.r.total}).` : '';
    return `${month ? 'الشهر' : 'الأسبوع'} الماضي أنجزت <b class="num">${pct}%</b>.${b} `;
  }

  function shiftWeek(dir) {
    const t = todayKey();
    if (dir === 'today') { ui.weekOff = 0; ui.weekAnim = ''; ui.date = t; haptic(); return render({ enter: true }); }
    if (dir === 'prev') {
      if (addDays(t, -7 * ui.weekOff - 6) <= earliestStart()) return;
      ui.weekOff++;
    } else {
      if (ui.weekOff === 0) return;
      ui.weekOff--;
    }
    // نختار نفس موضع اليوم في الأسبوع الجديد، فتتغير القائمة مع الشريط
    ui.date = addDays(ui.date, dir === 'prev' ? -7 : 7);
    if (ui.date > t) ui.date = t;
    ui.weekAnim = dir === 'prev' ? 'from-prev' : 'from-next';
    haptic();
    render();
    ui.weekAnim = '';
  }
  document.addEventListener('toggle', (e) => { if (e.target.matches?.('details.archive')) ui.archOpen = e.target.open; }, true);
  // ضغطة مطوّلة على عادة في «اليوم» تفتحها (الإعدادات والملاحظات) بدل تسجيلها
  let lp = null, lpFired = false;
  document.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('#view .habit[data-id]');
    if (!row || e.target.closest('.chip')) return;
    lpFired = false;
    lp = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
      lpFired = true; lp = null;
      const h = habitById(row.dataset.id); if (!h) return;
      haptic(); openForm(h, null, 'notes');
      if (!state.settings.lpUsed) { state.settings.lpUsed = true; save(); }
    }, 480) };
  });
  const lpCancel = (e) => { if (lp && (e.type !== 'pointermove' || Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10)) { clearTimeout(lp.t); lp = null; } };
  ['pointerup', 'pointercancel', 'pointermove'].forEach((t) => document.addEventListener(t, lpCancel));
  document.addEventListener('contextmenu', (e) => { if (e.target.closest('#view .habit')) e.preventDefault(); });

  // السحب على شريط الأيام: الأيام الأقدم على اليمين، فالسحب لليسار يكشفها
  let wkTouch = null;
  document.addEventListener('touchstart', (e) => {
    const w = e.target.closest('#week');
    wkTouch = w && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!wkTouch) return;
    const dx = e.changedTouches[0].clientX - wkTouch.x, dy = e.changedTouches[0].clientY - wkTouch.y;
    wkTouch = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    shiftWeek(dx < 0 ? 'prev' : 'next');
  }, { passive: true });

  function onAction(act, el, e) {
    switch (act) {
      case 'toggle': return toggle(el.dataset.id, 'done');
      case 'mini': return toggle(el.closest('.habit').dataset.id, 'mini');
      case 'week': return shiftWeek(el.dataset.dir);
      case 'cue-add': return openForm(habitById(el.dataset.id), null, 'stack');
      case 'cue-off': state.settings.tipsOff = [...(state.settings.tipsOff || []), el.dataset.id]; save(); return render({ flip: true });
      case 'date': if (ui.date === el.dataset.date) return; ui.date = el.dataset.date; return render({ enter: true });
      case 'streak': {
        const ps = perfectStreak(), best = bestPerfectStreak();
        const c = dayCounts(todayKey());
        const on = c.total > 0 && c.done >= c.total;
        haptic();
        return toast(ps ? `🔥 ${countDays(ps)} كاملة متتالية` : 'لا سلسلة بعد — ابدأها اليوم',
          on ? `أفضل سلسلة لك: ${countDays(best)}` : 'أكمل كل عادات اليوم ليشتعل اللهب ويكبر الرقم');
      }
      case 'add': return openForm(null);
      case 'tpl': return openForm(null, TEMPLATES[Number(el.dataset.i)]);
      case 'edit': return openForm(habitById(el.dataset.id));
      case 'restore': return restoreHabit(el.dataset.id);
      case 'delete': {
        const h = habitById(el.dataset.id);
        confirmSheet({
          title: `حذف «${esc(h.name)}»؟`, text: `سيُحذف سجلّها بالكامل (${totalDone(h)} إنجاز). لا يمكن التراجع — يمكنك تصدير نسخة Excel أولًا.`,
          ok: 'حذف', danger: true,
          extra: h.archived ? '' : `<button class="btn ghost block" id="c-archive" style="margin-top:4px">🗄️ أرشفها بدلًا من ذلك واحتفظ بسجلها</button>`,
          onOk: () => {
            state.habits = state.habits.filter((x) => x.id !== h.id);
            for (const k in state.log) { delete state.log[k][h.id]; if (!Object.keys(state.log[k]).length) delete state.log[k]; }
            save(); render({ flip: true }); toast('حُذفت العادة');
          },
        });
        if ($('#c-archive')) $('#c-archive').onclick = () => { closeSheet(); archiveHabit(h.id); };
        return;
      }
      case 'up': case 'down': {
        const i = state.habits.findIndex((x) => x.id === el.dataset.id);
        let j = act === 'up' ? i - 1 : i + 1;
        while (j >= 0 && j < state.habits.length && state.habits[j].archived) j += act === 'up' ? -1 : 1; // نتخطى المؤرشفة
        if (j < 0 || j >= state.habits.length) return;
        [state.habits[i], state.habits[j]] = [state.habits[j], state.habits[i]];
        save(); return render({ flip: true });
      }
      case 'period': ui.period = el.dataset.p; return render();
      case 'export': haptic(); return exportExcel();
      case 'shortcut-help': return shortcutHelp();
      case 'snooze': state.settings.snoozeUntil = addDays(todayKey(), 1); save(); toast('سأذكّرك غدًا 👍'); return render({ flip: true });
      case 'import': loadXLSX().catch(() => {}); return $('#file-input').click();
      case 'template': return downloadTemplate();
      case 'setting': {
        const k = el.dataset.k; let v = el.dataset.v;
        if (k === 'weekStart' || k === 'backupEvery') v = Number(v);
        state.settings[k] = v; save();
        if (k === 'theme') applyTheme();
        if (k === 'sound' && v === 'on') tone(2);
        haptic();
        render();
        if (k === 'saveMode' && v === 'shortcut' && !state.settings.shortcutSeen) { state.settings.shortcutSeen = true; save(); shortcutHelp(); }
        return;
      }
      case 'reset': {
        confirmSheet({
          title: 'مسح كل البيانات؟', text: 'ستُحذف كل العادات وسجلّها من هذا الجهاز نهائيًا.', ok: 'مسح نهائي', danger: true,
          extra: `<button class="btn ghost block" id="c-export" style="margin-top:4px">${ICON.download} تصدير نسخة أولًا</button>`,
          onOk: () => { state = defaultState(); save(); applyTheme(); go('today'); toast('تم مسح البيانات'); },
        });
        $('#c-export').onclick = () => exportExcel();
        return;
      }
    }
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeSheet();
    const tab = e.target.closest('.tab');
    if (tab) return go(tab.dataset.tab);
    if (e.target.closest('#sheet')) return;
    if (lpFired) { lpFired = false; if (e.target.closest('#view .habit')) return; }
    const el = e.target.closest('[data-act]');
    if (el && $('#view').contains(el)) { e.preventDefault(); onAction(el.dataset.act, el, e); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.habit[data-act]')) { e.preventDefault(); toggle(e.target.dataset.id, 'done'); }
    if (e.key === 'Enter' && e.target.matches?.('.manage[data-act]')) { e.preventDefault(); onAction('edit', e.target, e); }
  });
  $('#file-input').addEventListener('change', (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) importFile(f);
  });

  // تلميحات الرسم البياني
  let tipEl = null;
  function showTip(col) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl); }
    const r = col.getBoundingClientRect();
    tipEl.textContent = col.dataset.tip;
    tipEl.style.left = Math.min(innerWidth - 90, Math.max(90, r.left + r.width / 2)) + 'px';
    tipEl.style.top = r.top + 'px';
    tipEl.hidden = false;
  }
  const hideTip = () => { if (tipEl) tipEl.hidden = true; };
  document.addEventListener('pointerover', (e) => { const c = e.target.closest?.('.col[data-tip]'); c ? showTip(c) : hideTip(); });
  document.addEventListener('scroll', hideTip, { passive: true });

  // تحديث العدّاد وتغيّر اليوم
  setInterval(() => {
    const t = todayKey();
    if (t !== ui.lastToday) {
      if (ui.date === ui.lastToday && !ui.weekOff) ui.date = t;
      ui.lastToday = t;
      if ($('#sheet').hidden) render({ enter: true });
      return;
    }
    const c = $('#clock');
    if (c) { const ci = clockInfo(); c.lastElementChild.textContent = ci.txt; c.classList.toggle('urgent', ci.urgent); }
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && todayKey() !== ui.lastToday) { ui.lastToday = todayKey(); ui.date = ui.lastToday; ui.weekOff = 0; render({ enter: true }); }
  });

  /* ================= البدء ================= */
  applyTheme();
  const initial = location.hash.slice(1);
  ui.tab = ['today', 'progress', 'habits', 'more'].includes(initial) ? initial : 'today';
  render({ enter: true });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // للاختبار
  window.__adah = { get state() { return state; }, parseWorkbook, exportExcel, makeXlsx, buildExport, bytesToBase64, loadXLSX };
})();
