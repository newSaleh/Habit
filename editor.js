/* محرّر الكتابة: نص عادي، عربي وإنجليزي معًا، بلا قفز ولا تبديل جهات.
 *
 * لكل فقرة جهة واحدة تختارها عند أول كلمة ثم تثبت، كما في «الملاحظات»:
 *   - تبدأ بالعربية: يمين. تبدأ بالإنجليزية: يسار.
 *   - «iPhone جهاز ممتاز»: جملة عربية بدأت باسم أجنبي (كلمة أو كلمتان)، فهي يمين.
 *   - سطر فارغ أو أرقام فقط: يبقى على جهة الفقرة التي قبله.
 * القاعدة تعتمد على النص وحده، فتظهر الفقرة عند فتحها غدًا كما كُتبت تمامًا.
 *
 * كل فقرة <div> مستقلة، فلا نلمس أثناء الكتابة إلا الفقرة التي يكتب فيها المستخدم.
 */
(() => {
  'use strict';
  const AR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/, LETTER = /\p{L}/u;
  const BLOCK = /^(DIV|P|LI|H[1-6]|BLOCKQUOTE|PRE)$/;
  const LIST = /^(\s*)(?:([-•*–])|(\d{1,3}|[٠-٩]{1,3})([.)-]))\s/;

  const FOREIGN = 2; // كلمات أجنبية في أول الجملة العربية لا تغيّر جهتها
  function dirOf(text, prev = 'rtl') {
    let latin = 0;
    for (const m of text.matchAll(/\S+/g)) {
      if (AR.test(m[0])) return 'rtl';
      if (LETTER.test(m[0]) && ++latin > FOREIGN) return 'ltr';
    }
    return latin ? 'ltr' : prev;
  }

  // قراءة النص من الصفحة: كل كتلة سطر، و<br> سطر جديد إلا إن كان مجرد حارس لسطر فارغ
  function read(root) {
    const lines = []; let open = false;
    const add = (s) => { if (!open) { lines.push(''); open = true; } lines[lines.length - 1] += s; };
    const walk = (n) => {
      for (let c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) c.data.split('\n').forEach((s, i) => { if (i) { add(''); open = false; } add(s); });
        else if (c.nodeName === 'BR') { add(''); if (c.nextSibling) open = false; }
        else if (BLOCK.test(c.nodeName)) { open = false; walk(c); if (!open) add(''); open = false; }
        else walk(c);
      }
    };
    walk(root);
    return lines.join('\n').replace(/\u00a0/g, ' ');
  }

  window.AdahEditor = function (root, { onInput = () => {} } = {}) {
    let composing = false;
    root.contentEditable = 'true';
    root.spellcheck = true;
    root.setAttribute('role', 'textbox'); root.setAttribute('aria-multiline', 'true');
    root.setAttribute('autocapitalize', 'sentences'); root.setAttribute('autocorrect', 'on');

    const line = (text, prev) => {
      const d = document.createElement('div');
      if (text) d.textContent = text; else d.appendChild(document.createElement('br'));
      d.dir = dirOf(text, prev);
      return d;
    };
    const build = (lines, prev) => lines.map((x) => { const d = line(x, prev); prev = d.dir; return d; });
    // يضبط الفقرة، وما بعدها من أسطر فارغة تتبعها
    const fixDir = (el) => {
      for (let n = el; n; n = n.nextElementSibling) {
        const d = dirOf(n.textContent, n.previousElementSibling?.dir || 'rtl');
        if (n.dir === d && n !== el) break;
        if (n.dir !== d) n.dir = d;
      }
    };
    const fixAll = () => { for (const el of root.children) { const d = dirOf(el.textContent, el.previousElementSibling?.dir || 'rtl'); if (el.dir !== d) el.dir = d; } };
    const empty = () => !root.textContent && root.children.length <= 1;
    const mark = () => { const e = empty(); if (root.hasAttribute('data-empty') !== e) root.toggleAttribute('data-empty', e); };
    const caret = (node, off) => { const s = getSelection(); s.collapse(node, off); };
    const current = () => {
      let n = getSelection().anchorNode;
      while (n && n.parentNode !== root) n = n.parentNode;
      return n && n.nodeType === 1 ? n : null;
    };

    // يبقى دائمًا سطر <div> واحد على الأقل، حتى بعد «تحديد الكل» ثم الحذف
    function ensure() {
      if (composing) return;
      if (!root.firstElementChild || (root.children.length === 1 && root.firstElementChild.nodeName === 'BR')) {
        if (root.textContent) { document.execCommand('formatBlock', false, 'div'); return; }
        const d = line('', 'rtl');
        root.replaceChildren(d);
        if (document.activeElement === root) caret(d, 0);
      }
    }

    // القوائم: Enter بعد «- كذا» أو «1. كذا» يكمل القائمة، وEnter على بند فارغ ينهيها
    function continueList() {
      const el = current(), prev = el && el.previousElementSibling;
      if (!prev || el.textContent) return;
      const m = prev.textContent.replace(/\u00a0/g, ' ').match(LIST);
      if (!m) return;
      if (prev.textContent.replace(/\u00a0/g, ' ').trim() === m[0].trim()) {
        const r = document.createRange(); r.setStart(prev, 0); r.setEnd(el, 0);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        document.execCommand('delete');
        return;
      }
      let next = m[2];
      if (m[3]) {
        const ar = /[٠-٩]/.test(m[3]);
        const n = String(Number(m[3].replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632)) + 1);
        next = (ar ? n.replace(/\d/g, (d) => String.fromCharCode(1632 + Number(d))) : n) + m[4];
      }
      el.dir = prev.dir;
      document.execCommand('insertText', false, `${m[1]}${next} `);
    }

    let nested = false;
    root.addEventListener('input', (e) => {
      if (nested) return;
      ensure();
      if (e.inputType === 'insertParagraph') { nested = true; continueList(); nested = false; }
      const el = current();
      if (el) { fixDir(el); if (el.previousElementSibling && e.inputType === 'insertParagraph') fixDir(el.previousElementSibling); } else fixAll();
      if (/^(delete|history|insertFrom)/.test(e.inputType || '')) fixAll();
      mark(); onInput();
      requestAnimationFrame(reveal);
    });
    root.addEventListener('compositionstart', () => { composing = true; });
    root.addEventListener('compositionend', () => { composing = false; });
    // نص عادي فقط: بلا خط عريض أو ألوان ملصقة من مواقع أخرى
    root.addEventListener('beforeinput', (e) => {
      if (/^format/.test(e.inputType)) e.preventDefault();
      if (e.inputType === 'insertLineBreak') { e.preventDefault(); document.execCommand('insertParagraph'); }
    });
    const insert = (text) => {
      const lines = text.replace(/\r\n?/g, '\n').split('\n');
      if (lines.length === 1) return document.execCommand('insertText', false, lines[0]);
      nested = true;
      if (lines.length <= 300) {
        lines.forEach((s, i) => { if (i) document.execCommand('insertParagraph'); if (s) document.execCommand('insertText', false, s); });
      } else { // لصق طويل جدًا: نبنيه دفعة واحدة
        getSelection().deleteFromDocument(); ensure();
        const at = current() || root.lastElementChild, f = document.createDocumentFragment();
        f.append(...build(lines, at.dir)); const last = f.lastChild;
        at.after(f); if (!at.textContent) at.remove(); caret(last, last.childNodes.length);
      }
      nested = false;
      ensure(); fixAll(); mark(); onInput(); requestAnimationFrame(reveal);
    };
    root.addEventListener('paste', (e) => { e.preventDefault(); insert(e.clipboardData.getData('text/plain')); });
    root.addEventListener('drop', (e) => { const t = e.dataTransfer?.getData('text/plain'); e.preventDefault(); if (t) insert(t); });

    // المؤشر دائمًا ظاهر: نحرّك الصفحة فقط إن خرج عنها فعلًا
    function reveal() {
      const s = getSelection(), box = root.closest('[data-scroll]');
      if (!box || !s.rangeCount || !s.isCollapsed || !root.contains(s.anchorNode)) return;
      let r = s.getRangeAt(0).getBoundingClientRect();
      if (!r.height) { const el = current(); if (!el) return; r = el.getBoundingClientRect(); }
      const b = box.getBoundingClientRect(), low = r.bottom - (b.bottom - 28), high = r.top - (b.top + 8);
      if (low > 0) box.scrollTop += Math.ceil(low); else if (high < 0) box.scrollTop += Math.floor(high);
    }

    return {
      get text() { const t = read(root); return t.trim() ? t : ''; },
      load(text) { root.replaceChildren(...build(text.split('\n'), 'rtl')); mark(); },
      focus() {
        root.focus({ preventScroll: true });
        const last = root.lastElementChild; if (last) caret(last, last.textContent ? last.childNodes.length : 0);
      },
      reveal,
    };
  };
  window.AdahEditor.dirOf = dirOf;
})();
