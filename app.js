/* عادة — متتبع عادات مبني على علم السلوك
 * كل البيانات تُحفظ في المتصفح (localStorage) وتُستورد/تُصدَّر كملف Excel.
 */
(() => {
  'use strict';

  /* ================= ثوابت ================= */
  const STORE = 'adah-habits-v1';
  const AUTOMATICITY_DAYS = 66; // Lally et al., 2010 — الوسيط
  const COLORS = ['#1F8A5B', '#2F6FDE', '#7C5CE0', '#D9467E', '#E07A2E', '#C9951A', '#12949B', '#5F6672'];
  const EMOJIS = ['📚', '📖', '🏃', '🚶', '💪', '🧘', '💧', '🥗', '🛌', '☀️', '✍️', '🧠', '🕌', '🙏', '🦷', '💊', '📵', '💻', '🎯', '🌱', '🧹', '💰', '🎸', '🗣️'];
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
  ];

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
  const hijri = (d) => { try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); } catch { return ''; } };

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
  const defaultState = () => ({ v: 1, habits: [], log: {}, settings: { weekStart: 6, theme: 'auto', sound: 'on', lastExport: null } });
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

  const ui = { tab: 'today', date: todayKey(), period: 'week', lastToday: todayKey(), pillOn: null, celebrated: new Set() };
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= منطق العادات ================= */
  const habitById = (id) => state.habits.find((h) => h.id === id);
  const statusOf = (h, k) => (state.log[k] && state.log[k][h.id]) || null;
  const isDone = (h, k) => !!statusOf(h, k);
  const scheduled = (h, k) => k >= h.created && h.days.includes(dowOf(k));

  function setStatus(h, k, st) {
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
        if (k === t) pending++; else missed++;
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
  function applyTheme() {
    const t = state.settings.theme;
    const dark = t === 'dark' || (t === 'auto' && mq.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    const meta = document.getElementById('meta-theme');
    if (meta) meta.setAttribute('content', dark ? '#0E0F10' : '#F5F4EF');
  }
  mq.addEventListener?.('change', applyTheme);

  /* ================= مكونات صغيرة ================= */
  const ICON = {
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4z"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
    up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    download: '<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>',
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

  function habitRow(h, k, isToday, i = 0) {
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

    if (!state.habits.length) return renderOnboarding(greet);

    const sched = state.habits.filter((h) => scheduled(h, k));
    const extra = state.habits.filter((h) => !scheduled(h, k) && k >= h.created);
    const open = sched.filter((h) => !isDone(h, k));
    const closed = sched.filter((h) => isDone(h, k));
    const done = closed.length, total = sched.length;
    const pct = total ? done / total : 0;
    const copy = heroCopy(done, total, isToday);
    const clock = clockInfo();

    // الأسبوع: آخر 7 أيام
    let week = '';
    for (let i = 6; i >= 0; i--) {
      const dk = addDays(t, -i);
      const c = dayCounts(dk);
      const p = c.total ? c.done / c.total : (c.extra ? 1 : 0);
      const full = c.total > 0 && c.done >= c.total;
      week += `<button class="day ${dk === k ? 'sel' : ''}" data-act="date" data-date="${dk}" aria-label="${DAY_LONG[dowOf(dk)]}">
        <span class="dn">${i === 0 ? 'اليوم' : DAY_SHORT[dowOf(dk)]}</span>
        <span class="mini-ring ${full ? 'full' : ''}">${ring(p, 'small', `<b class="num">${full ? '✓' : fromKey(dk).getDate()}</b>`)}</span>
      </button>`;
    }

    // لافتات
    let banners = '';
    if (isToday) {
      const y = addDays(t, -1);
      const missedY = state.habits.filter((h) => scheduled(h, y) && !isDone(h, y) && scheduled(h, t) && !isDone(h, t));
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
      const dd = fromKey(t);
      const freshWeek = dd.getDay() === Number(state.settings.weekStart);
      const freshMonth = dd.getDate() === 1;
      if (freshWeek || freshMonth) {
        banners += `<div class="banner fresh fade-in"><span class="bi">🌅</span><div>
          <strong>بداية ${freshMonth ? 'شهر' : 'أسبوع'} جديد</strong>
          <p>صفحة نظيفة. اجعل ${freshMonth ? 'هذا الشهر' : 'هذا الأسبوع'} أفضل ما مضى.</p>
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
      <header class="top fade-in">
        <div>
          <p class="eyebrow">${isToday ? greet : 'تسجيل متأخر'} · ${esc(hijri(d))}</p>
          <h1 class="h1">${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</h1>
        </div>
        <div class="top-actions">
          <button class="streak-pill ${pillOn ? 'on' : ''}" data-act="streak" aria-label="سلسلة الأيام الكاملة"><span class="fl">🔥</span><span class="num">${ps}</span></button>
          <button class="icon-btn" data-act="add" aria-label="إضافة عادة">${ICON.plus}</button>
        </div>
      </header>

      <section class="card hero fade-in">
        <div class="ring">${ring(pct, 'big', `<div class="ring-label"><div><div class="ring-big num">${done}/${total}</div><div class="ring-small">${Math.round(pct * 100)}%</div></div></div>`)}</div>
        <div class="hero-text">
          <p class="hero-title">${copy.title}</p>
          <p class="hero-desc">${desc}</p>
          ${isToday && total && done < total ? `<span class="clock ${clock.urgent ? 'urgent' : ''}" id="clock">${ICON.clock}<span>${clock.txt}</span></span>` : ''}
        </div>
      </section>

      <div class="week">${week}</div>
      ${banners}

      ${open.length ? `<h2 class="h2" data-flip="h-open">${isToday ? 'المتبقي' : 'لم تُنجز'} · <span class="num">${open.length}</span></h2>${list(open)}` : ''}
      ${closed.length ? `<div class="section-sep" data-flip="h-done">أُنجزت · <span class="num">${closed.length}</span></div>${list(closed)}` : ''}
      ${extra.length ? `<div class="section-sep" data-flip="h-extra">خارج الجدول اليوم · اختياري</div>${list(extra)}` : ''}
    `;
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
      <h2 class="h2">قوالب جاهزة (يمكنك تعديلها)</h2>
      <div class="templates">${TEMPLATES.map((t, i) => `<button class="tpl" style="--i:${i}" data-act="tpl" data-i="${i}"><span>${t.emoji}</span><span>${t.name}</span></button>`).join('')}</div>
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

    const cards = state.habits.map((h) => {
      const hs = rangeStats(from, to, [h]);
      const hp = hs.total ? Math.round((hs.done / hs.total) * 100) : 0;
      const tot = totalDone(h);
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
    const rows = state.habits.map((h, i) => {
      const days = h.days.length === 7 ? 'يوميًا' : orderedDays().filter((d) => h.days.includes(d)).map((d) => DAY_SHORT[d]).join('، ');
      return `<div class="manage" data-flip="${h.id}" style="--c:${h.color};--i:${i}">
        <div class="emoji">${esc(h.emoji)}</div>
        <div class="body"><div class="name">${esc(h.name)}</div><div class="cue">${days}${h.stack ? ` · بعد أن ${esc(h.stack)}` : ''}</div></div>
        <div class="acts">
          <button data-act="up" data-id="${h.id}" aria-label="أعلى" ${i === 0 ? 'disabled style="opacity:.3"' : ''}>${ICON.up}</button>
          <button data-act="down" data-id="${h.id}" aria-label="أسفل" ${i === state.habits.length - 1 ? 'disabled style="opacity:.3"' : ''}>${ICON.down}</button>
          <button data-act="edit" data-id="${h.id}" aria-label="تعديل">${ICON.edit}</button>
          <button data-act="delete" data-id="${h.id}" aria-label="حذف">${ICON.trash}</button>
        </div>
      </div>`;
    }).join('');
    const unused = TEMPLATES.map((t, i) => ({ t, i })).filter(({ t }) => !state.habits.some((h) => h.name === t.name));
    return `
      <header class="top fade-in">
        <div><p class="eyebrow">${state.habits.length ? countHabits(state.habits.length) : 'لا عادات بعد'}</p><h1 class="h1">عاداتي</h1></div>
        <button class="icon-btn" data-act="add" aria-label="إضافة عادة">${ICON.plus}</button>
      </header>
      ${state.habits.length ? `<div class="list">${rows}</div>` : ''}
      <button class="btn accent block" data-act="add" style="margin-top:14px">${ICON.plus} عادة جديدة</button>
      ${unused.length ? `<h2 class="h2">أو ابدأ من قالب</h2>
        <div class="templates">${unused.map(({ t, i }, n) => `<button class="tpl" style="--i:${n + state.habits.length}" data-act="tpl" data-i="${i}"><span>${t.emoji}</span><span>${t.name}</span></button>`).join('')}</div>` : ''}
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
        <button class="rowlink" data-act="export"><span class="ri">${ICON.download}</span><span><b>تصدير إلى Excel</b><small>${backup}</small></span></button>
        <button class="rowlink" data-act="import"><span class="ri">${ICON.upload}</span><span><b>استيراد من Excel</b><small>ملف ‎.xlsx‎ أو ‎.csv‎ — دمج أو استبدال</small></span></button>
        <button class="rowlink" data-act="template"><span class="ri">${ICON.sheet}</span><span><b>تحميل قالب فارغ</b><small>املأه بعاداتك ثم استورده</small></span></button>
        <div class="excel-note">
          يحتوي الملف على أوراق: <code>العادات</code> (التعريفات)، <code>السجل</code> (تاريخ · عادة · الحالة)، <code>الجدول</code> (عرض شهري بالعلامات ✓ ½ ✗)، و<code>الملخص</code>.
          للتعديل اليدوي عدّل ورقتي «العادات» و«السجل» ثم استورد. يمكنك أيضًا استيراد أي جدول بسيط فيه عمود «التاريخ» وعمود لكل عادة.
        </div>
      </div>

      <h2 class="h2">الإعدادات</h2>
      <div class="group">
        <div class="setting"><span>بداية الأسبوع</span>${seg('weekStart', [[6, 'السبت'], [0, 'الأحد'], [1, 'الاثنين']])}</div>
        <div class="setting"><span>المظهر</span>${seg('theme', [['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']])}</div>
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
    document.title = left && state.habits.length ? `(${left}) عادة` : 'عادة — متابعة العادات';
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
    const next = mode === 'mini' ? (prev === 'mini' ? null : 'mini') : (prev ? null : 'done');
    const beforeDay = dayCounts(k);
    setStatus(h, k, next);
    haptic();

    const row = $(`.habit[data-id="${id}"]`);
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
  function toast(msg, sub = '') {
    const el = $('#toast');
    el.innerHTML = `${esc(msg)}${sub ? `<small>${esc(sub)}</small>` : ''}`;
    el.hidden = false;
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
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
  function openForm(h, tpl) {
    const base = h || {
      id: null, name: '', emoji: EMOJIS[0], color: COLORS[state.habits.length % COLORS.length],
      days: [...ALL_DAYS], stack: '', cue: '', mini: '', identity: '',
    };
    draft = { ...base, ...(tpl || {}), days: [...(tpl?.days || base.days)] };
    const isEdit = !!h;
    const hasMore = !!(draft.cue || draft.mini || draft.identity);
    openSheet(`<form class="form" id="habit-form" autocomplete="off">
      <h2>${isEdit ? 'تعديل العادة' : 'عادة جديدة'}</h2>

      <div class="name-row">
        <span class="name-emoji" id="f-preview" style="--c:${draft.color}">${esc(draft.emoji)}</span>
        <input class="input" id="f-name" maxlength="60" required placeholder="ما العادة؟ مثل: القراءة" value="${esc(draft.name)}" enterkeyhint="done" />
      </div>

      <div class="emojis" role="listbox" aria-label="الرمز">${EMOJIS.map((e) => `<button type="button" data-emoji="${e}" class="${e === draft.emoji ? 'on' : ''}">${e}</button>`).join('')}</div>
      <div class="colors" aria-label="اللون">${COLORS.map((c) => `<button type="button" data-color="${c}" style="--c:${c}" class="${c === draft.color ? 'on' : ''}" aria-label="لون"></button>`).join('')}</div>

      <div class="field"><label>الأيام</label>
        <div class="days">${orderedDays().map((d) => `<button type="button" data-day="${d}" class="${draft.days.includes(d) ? 'on' : ''}" title="${DAY_LONG[d]}">${DAY_LETTER[d]}</button>`).join('')}</div>
      </div>

      <div class="field">
        <label for="f-stack">متى؟ اربطها بشيء تفعله كل يوم</label>
        <div class="input-prefix"><span>بعد أن</span><input class="input" id="f-stack" maxlength="80" placeholder="أصلّي الفجر" value="${esc(draft.stack)}" enterkeyhint="done" /></div>
        <p class="why">ربط العادة بإشارة ثابتة في يومك من أقوى طرق تثبيتها.</p>
      </div>

      <details class="more-fields" ${hasMore ? 'open' : ''}>
        <summary>اجعل الالتزام أسهل <small>اختياري</small></summary>
        <div class="field">
          <label for="f-cue">أين وفي أي وقت؟</label>
          <input class="input" id="f-cue" maxlength="80" placeholder="في غرفة المعيشة، 7:00 صباحًا" value="${esc(draft.cue)}" enterkeyhint="done" />
          <p class="why">تحديد «متى وأين» يحوّل النية إلى فعل.</p>
        </div>
        <div class="field">
          <label for="f-mini">النسخة المصغرة للأيام الصعبة</label>
          <input class="input" id="f-mini" maxlength="60" placeholder="اقرأ صفحة واحدة" value="${esc(draft.mini)}" enterkeyhint="done" />
          <p class="why">دقيقتان فقط — تحمي سلسلتك حين يضيق الوقت.</p>
        </div>
        <div class="field">
          <label for="f-id">من تريد أن تكون؟</label>
          <div class="input-prefix"><span>أنا شخص</span><input class="input" id="f-id" maxlength="60" placeholder="يقرأ كل يوم" value="${esc(draft.identity)}" enterkeyhint="done" /></div>
          <p class="why">كل إنجاز «صوت» لهذه الهوية.</p>
        </div>
      </details>

      <div class="form-actions">
        <button type="submit" class="btn accent">${isEdit ? 'حفظ' : 'إضافة العادة'}</button>
        <button type="button" class="btn ghost" data-close>إلغاء</button>
      </div>
    </form>`);

    const form = $('#habit-form');
    form.addEventListener('click', (e) => {
      const b = e.target.closest('button[type="button"]'); if (!b) return;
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
      const name = $('#f-name').value.trim();
      if (!name) { $('#f-name').focus(); return; }
      if (!draft.days.length) { toast('اختر يومًا واحدًا على الأقل'); return; }
      const data = {
        name, emoji: draft.emoji, color: draft.color, days: draft.days,
        stack: $('#f-stack').value.trim().replace(/^بعد\s+(أن\s+)?/, ''),
        cue: $('#f-cue').value.trim(),
        mini: $('#f-mini').value.trim(),
        identity: $('#f-id').value.trim().replace(/^أنا\s+(شخص\s+)?/, ''),
      };
      if (isEdit) {
        Object.assign(habitById(h.id), data);
        toast('تم حفظ التعديلات');
      } else {
        state.habits.push({ id: uid(), created: todayKey(), ...data });
        toast('أُضيفت العادة 🌱', data.stack ? `تذكّر: بعد أن ${data.stack}` : 'ابدأ بها اليوم');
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
    days: ['الأيام', 'days', 'schedule'],
    stack: ['بعد أن', 'stack', 'after'],
    cue: ['متى وأين', 'أين', 'cue', 'when', 'where'],
    mini: ['النسخة المصغرة', 'المصغرة', 'mini', 'tiny'],
    identity: ['الهوية', 'أنا شخص', 'identity'],
    created: ['تاريخ البدء', 'البدء', 'created', 'start'],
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
            register({
              id: (col.id && String(r[col.id]).trim()) || uid() + i,
              name,
              emoji: (col.emoji && String(r[col.emoji]).trim()) || '✨',
              color: /^#[0-9a-f]{6}$/i.test(color) ? color.toUpperCase() : COLORS[i % COLORS.length],
              days: parseDays(col.days ? r[col.days] : ''),
              stack: col.stack ? String(r[col.stack]).trim().replace(/^بعد\s+(أن\s+)?/, '') : '',
              cue: col.cue ? String(r[col.cue]).trim() : '',
              mini: col.mini ? String(r[col.mini]).trim() : '',
              identity: col.identity ? String(r[col.identity]).trim().replace(/^أنا\s+(شخص\s+)?/, '') : '',
              created: (col.created && parseDateCell(r[col.created])) || null,
            });
          });
        }
      }
    }

    const put = (k, h, st) => { if (k && h && st) (log[k] = log[k] || {})[h.id] = st; };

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
              h = { id: uid() + habits.length, name: String(r[c.name]).trim(), emoji: '✨', color: COLORS[habits.length % COLORS.length], days: [...ALL_DAYS], stack: '', cue: '', mini: '', identity: '', created: null };
              register(h);
            }
            put(k, h, c.status ? parseStatus(r[c.status]) : 'done');
          }
        }
      }
    }

    // 3) جدول عريض (تاريخ + عمود لكل عادة) — احتياطي
    if (!usedLog) {
      const order = ['الجدول', 'المتابعة', 'tracker'];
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
                h = { id: uid() + habits.length, name: m ? m[2].trim() : String(hc).trim(), emoji: m ? m[1] : '✨', color: COLORS[habits.length % COLORS.length], days: [...ALL_DAYS], stack: '', cue: '', mini: '', identity: '', created: null };
                register(h);
              }
              map.set(hc, h);
            });
            for (const r of rows) {
              const k = parseDateCell(r[dateCol]);
              for (const [hc, h] of map) put(k, h, parseStatus(r[hc]));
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

  function exportExcel() {
    if (typeof XLSX === 'undefined') return toast('تعذّر تحميل مكتبة Excel');
    const wb = XLSX.utils.book_new();
    const t = todayKey();
    const habits = state.habits;

    // الجدول
    const start = earliestStart();
    const grid = [['التاريخ', 'اليوم', ...habits.map(habitLabel), 'المنجز', 'النسبة']];
    for (let k = t; k >= start; k = addDays(k, -1)) {
      let d = 0, n = 0;
      const cells = habits.map((h) => {
        const st = statusOf(h, k);
        if (st) { d++; n++; return st === 'mini' ? '½' : '✓'; }
        if (!scheduled(h, k)) return '';
        n++;
        return k === t ? '' : '✗';
      });
      grid.push([k, DAY_LONG[dowOf(k)], ...cells, n ? `${d}/${n}` : '', n ? Math.round((d / n) * 100) / 100 : '']);
    }
    const wsG = XLSX.utils.aoa_to_sheet(grid);
    wsG['!cols'] = [{ wch: 12 }, { wch: 10 }, ...habits.map((h) => ({ wch: Math.max(10, h.name.length + 4) })), { wch: 8 }, { wch: 8 }];
    for (let r = 1; r < grid.length; r++) {
      const ref = XLSX.utils.encode_cell({ r, c: grid[0].length - 1 });
      if (wsG[ref] && typeof wsG[ref].v === 'number') wsG[ref].z = '0%';
    }

    // العادات
    const hRows = [['المعرف', 'العادة', 'الرمز', 'اللون', 'الأيام', 'بعد أن', 'متى وأين', 'النسخة المصغرة', 'الهوية (أنا شخص…)', 'تاريخ البدء']];
    habits.forEach((h) => hRows.push([h.id, h.name, h.emoji, h.color, daysText(h.days), h.stack, h.cue, h.mini, h.identity, h.created]));
    const wsH = XLSX.utils.aoa_to_sheet(hRows);
    wsH['!cols'] = [{ wch: 14 }, { wch: 18 }, { wch: 6 }, { wch: 9 }, { wch: 22 }, { wch: 20 }, { wch: 22 }, { wch: 22 }, { wch: 20 }, { wch: 12 }];

    // السجل
    const lRows = [['التاريخ', 'العادة', 'الحالة', 'المعرف']];
    Object.keys(state.log).sort().reverse().forEach((k) => {
      habits.forEach((h) => { const st = state.log[k][h.id]; if (st) lRows.push([k, h.name, st === 'mini' ? 'مصغرة' : 'تم', h.id]); });
    });
    const wsL = XLSX.utils.aoa_to_sheet(lRows);
    wsL['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 8 }, { wch: 14 }];

    // الملخص
    const sRows = [['العادة', 'مرات مجدولة', 'أنجزت', 'فاتتك', 'النسبة', 'السلسلة الحالية', 'أفضل سلسلة', `رحلة ${AUTOMATICITY_DAYS} يومًا`]];
    habits.forEach((h) => {
      const s = rangeStats(h.created, t, [h]);
      const tot = totalDone(h);
      sRows.push([h.name, s.total, s.done, s.missed, s.total ? Math.round((s.done / s.total) * 100) / 100 : 0, currentStreak(h), bestStreak(h), `${Math.min(tot, AUTOMATICITY_DAYS)}/${AUTOMATICITY_DAYS}`]);
    });
    const all = rangeStats(start, t);
    sRows.push([], ['الإجمالي', all.total, all.done, all.missed, all.total ? Math.round((all.done / all.total) * 100) / 100 : 0]);
    const wsS = XLSX.utils.aoa_to_sheet(sRows);
    wsS['!cols'] = [{ wch: 18 }, { wch: 12 }, { wch: 8 }, { wch: 8 }, { wch: 8 }, { wch: 14 }, { wch: 12 }, { wch: 14 }];
    for (let r = 1; r < sRows.length; r++) { const ref = XLSX.utils.encode_cell({ r, c: 4 }); if (wsS[ref] && typeof wsS[ref].v === 'number') wsS[ref].z = '0%'; }

    XLSX.utils.book_append_sheet(wb, wsG, 'الجدول');
    XLSX.utils.book_append_sheet(wb, wsH, 'العادات');
    XLSX.utils.book_append_sheet(wb, wsL, 'السجل');
    XLSX.utils.book_append_sheet(wb, wsS, 'الملخص');
    saveWorkbook(wb, `habits-${t}.xlsx`);
    state.settings.lastExport = new Date().toISOString();
    save();
    toast('تم التصدير ✓', 'احفظ الملف في مكان آمن');
    if (ui.tab === 'more') render();
  }

  function saveWorkbook(wb, filename) {
    wb.Workbook = { Views: [{ RTL: true }] };
    const data = XLSX.write(wb, { bookType: 'xlsx', type: 'array', compression: true });
    const blob = new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function downloadTemplate() {
    const wb = XLSX.utils.book_new();
    const hRows = [['المعرف', 'العادة', 'الرمز', 'اللون', 'الأيام', 'بعد أن', 'متى وأين', 'النسخة المصغرة', 'الهوية (أنا شخص…)', 'تاريخ البدء']];
    TEMPLATES.slice(0, 3).forEach((t, i) => hRows.push(['', t.name, t.emoji, t.color, i === 2 ? 'السبت، الاثنين، الأربعاء' : 'يوميًا', t.stack, t.cue, t.mini, t.identity, todayKey()]));
    const wsH = XLSX.utils.aoa_to_sheet(hRows);
    wsH['!cols'] = [{ wch: 10 }, { wch: 18 }, { wch: 6 }, { wch: 9 }, { wch: 26 }, { wch: 20 }, { wch: 22 }, { wch: 22 }, { wch: 20 }, { wch: 12 }];
    const wsL = XLSX.utils.aoa_to_sheet([['التاريخ', 'العادة', 'الحالة'], [todayKey(), TEMPLATES[0].name, 'تم']]);
    wsL['!cols'] = [{ wch: 12 }, { wch: 18 }, { wch: 8 }];
    const help = [
      ['كيف تستخدم هذا القالب'],
      ['1) ورقة «العادات»: سطر لكل عادة. العمود الوحيد الإلزامي هو «العادة». اترك «المعرف» فارغًا للعادات الجديدة.'],
      ['2) «الأيام»: اكتب «يوميًا» أو أسماء الأيام مفصولة بفاصلة (السبت، الأحد…).'],
      ['3) ورقة «السجل»: سطر لكل إنجاز — التاريخ بصيغة 2026-01-31، اسم العادة كما هو، والحالة «تم» أو «مصغرة».'],
      ['4) ثم من التطبيق: Excel ← استيراد من Excel.'],
      ['بديل سريع: أي جدول فيه عمود «التاريخ» وعمود لكل عادة (ضع ✓ أو 1 للإنجاز) يمكن استيراده مباشرة.'],
    ];
    const wsI = XLSX.utils.aoa_to_sheet(help);
    wsI['!cols'] = [{ wch: 100 }];
    XLSX.utils.book_append_sheet(wb, wsI, 'تعليمات');
    XLSX.utils.book_append_sheet(wb, wsH, 'العادات');
    XLSX.utils.book_append_sheet(wb, wsL, 'السجل');
    saveWorkbook(wb, 'habits-template.xlsx');
  }

  async function importFile(file) {
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { raw: true });
      const parsed = parseWorkbook(wb);
      if (!parsed.habits.length) {
        return confirmSheet({ title: 'لم أجد عادات في الملف', text: 'تأكد أن الملف يحتوي ورقة «العادات» بعمود «العادة»، أو جدولًا بعمود «التاريخ» وعمود لكل عادة. يمكنك تحميل القالب الفارغ كمثال.', ok: 'تحميل القالب', onOk: downloadTemplate });
      }
      const hasData = state.habits.length > 0;
      openSheet(`<div class="form">
        <h2>استيراد من Excel</h2>
        <p class="lead">وجدت <b>${countHabits(parsed.habits.length)}</b> و<b class="num">${parsed.logCount}</b> تسجيل إنجاز في «${esc(file.name)}».</p>
        <div class="list">${parsed.habits.slice(0, 8).map((h) => `<div class="manage" style="--c:${h.color}"><div class="emoji">${esc(h.emoji)}</div><div class="body"><div class="name">${esc(h.name)}</div><div class="cue">${daysText(h.days)}</div></div></div>`).join('')}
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
  function onAction(act, el, e) {
    switch (act) {
      case 'toggle': return toggle(el.dataset.id, 'done');
      case 'mini': return toggle(el.closest('.habit').dataset.id, 'mini');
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
      case 'delete': {
        const h = habitById(el.dataset.id);
        return confirmSheet({
          title: `حذف «${esc(h.name)}»؟`, text: `سيُحذف سجلّها بالكامل (${totalDone(h)} إنجاز). لا يمكن التراجع — يمكنك تصدير نسخة Excel أولًا.`,
          ok: 'حذف', danger: true,
          onOk: () => {
            state.habits = state.habits.filter((x) => x.id !== h.id);
            for (const k in state.log) { delete state.log[k][h.id]; if (!Object.keys(state.log[k]).length) delete state.log[k]; }
            save(); render({ flip: true }); toast('حُذفت العادة');
          },
        });
      }
      case 'up': case 'down': {
        const i = state.habits.findIndex((x) => x.id === el.dataset.id);
        const j = act === 'up' ? i - 1 : i + 1;
        if (j < 0 || j >= state.habits.length) return;
        [state.habits[i], state.habits[j]] = [state.habits[j], state.habits[i]];
        save(); return render({ flip: true });
      }
      case 'period': ui.period = el.dataset.p; return render();
      case 'export': return exportExcel();
      case 'import': return $('#file-input').click();
      case 'template': return downloadTemplate();
      case 'setting': {
        const k = el.dataset.k; let v = el.dataset.v;
        if (k === 'weekStart') v = Number(v);
        state.settings[k] = v; save();
        if (k === 'theme') applyTheme();
        if (k === 'sound' && v === 'on') tone(2);
        haptic();
        return render();
      }
      case 'reset': {
        confirmSheet({
          title: 'مسح كل البيانات؟', text: 'ستُحذف كل العادات وسجلّها من هذا الجهاز نهائيًا.', ok: 'مسح نهائي', danger: true,
          extra: `<button class="btn ghost block" id="c-export" style="margin-top:4px">${ICON.download} تصدير نسخة أولًا</button>`,
          onOk: () => { state = defaultState(); save(); applyTheme(); go('today'); toast('تم مسح البيانات'); },
        });
        $('#c-export').onclick = exportExcel;
        return;
      }
    }
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return closeSheet();
    const tab = e.target.closest('.tab');
    if (tab) return go(tab.dataset.tab);
    if (e.target.closest('#sheet')) return;
    const el = e.target.closest('[data-act]');
    if (el && $('#view').contains(el)) { e.preventDefault(); onAction(el.dataset.act, el, e); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.habit[data-act]')) { e.preventDefault(); toggle(e.target.dataset.id, 'done'); }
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
      if (ui.date === ui.lastToday) ui.date = t;
      ui.lastToday = t;
      if ($('#sheet').hidden) render({ enter: true });
      return;
    }
    const c = $('#clock');
    if (c) { const ci = clockInfo(); c.lastElementChild.textContent = ci.txt; c.classList.toggle('urgent', ci.urgent); }
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && todayKey() !== ui.lastToday) { ui.lastToday = todayKey(); ui.date = ui.lastToday; render({ enter: true }); }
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
  window.__adah = { get state() { return state; }, parseWorkbook, exportExcel };
})();
