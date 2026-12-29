import { delegateEvents, ref, effect, setAttribute, className, createComponent, insert, setStyleProperty, style, memo, template } from '@solidjs/web';
import { createUniqueId, createSignal, createMemo, createEffect, Show, For, flush } from 'solid-js';

// src/DumbCombobox.tsx
var done = /* @__PURE__ */ new Set();
function injectStyle(id, css) {
  if (typeof document === "undefined") return;
  if (done.has(id)) return;
  done.add(id);
  const was = document.querySelector(`style[data-dumb-kit="${id}"]`);
  if (was) {
    if (was.textContent !== css) was.textContent = css;
    return;
  }
  const el = document.createElement("style");
  el.setAttribute("data-dumb-kit", id);
  el.textContent = css;
  document.head.appendChild(el);
}
function moveIndex(key, args) {
  const { from, count } = args;
  if (count <= 0) return null;
  const cols = Math.max(1, args.columns ?? 1);
  const page = Math.max(1, args.page ?? 1) * cols;
  const cur = from < 0 ? key === "ArrowUp" || key === "End" ? count : -1 : from;
  const clamp2 = (i) => Math.max(0, Math.min(count - 1, i));
  switch (key) {
    case "ArrowRight":
      return clamp2(cur + 1);
    case "ArrowLeft":
      return clamp2(cur - 1);
    case "ArrowDown":
      return clamp2(cur + cols);
    case "ArrowUp":
      return clamp2(cur - cols);
    case "PageDown":
      return clamp2(cur + page);
    case "PageUp":
      return clamp2(cur - page);
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return null;
  }
}

// src/match.ts
function fold(text) {
  const lower = text.toLowerCase();
  return (lower.length === text.length ? lower : text).replace(/ё/g, "\u0435");
}
var wordsOf = (query) => fold(query).split(/\s+/).filter(Boolean);
var LETTER = /[\p{L}\p{N}]/u;
function wordStart(text, word) {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) {
    if (at === 0 || !LETTER.test(text[at - 1])) return at;
  }
  return -1;
}
var prepare = (options) => options.map((o) => ({ label: fold(o.label), hint: o.hint ? fold(o.hint) : "" }));
function matchOptions(options, query, prepared = prepare(options)) {
  const words = wordsOf(query);
  if (!words.length) return options;
  const whole = fold(query).trim();
  const ranks = [[], [], []];
  for (let i = 0; i < options.length; i++) {
    const { label, hint } = prepared[i];
    if (!words.every((w) => label.includes(w) || hint.includes(w))) continue;
    const rank = label.startsWith(whole) ? 0 : words.every((w) => wordStart(label, w) >= 0 || wordStart(hint, w) >= 0) ? 1 : 2;
    ranks[rank].push(options[i]);
  }
  return ranks[0].concat(ranks[1], ranks[2]);
}
function highlightParts(text, query) {
  const folded = fold(text);
  const hits = [];
  for (const word of wordsOf(query)) {
    const start = wordStart(folded, word);
    const at = start >= 0 ? start : folded.indexOf(word);
    if (at >= 0) hits.push([at, at + word.length]);
  }
  if (!hits.length) return [{ text, hit: false }];
  hits.sort((a, b) => a[0] - b[0]);
  const parts = [];
  let done2 = 0;
  for (const [from, to] of hits) {
    const start = Math.max(from, done2);
    if (to <= start) continue;
    if (start > done2) parts.push({ text: text.slice(done2, start), hit: false });
    parts.push({ text: text.slice(start, to), hit: true });
    done2 = to;
  }
  if (done2 < text.length) parts.push({ text: text.slice(done2), hit: false });
  return parts;
}

// src/rows.ts
var LIST_HEIGHT = 320;
var WINDOW_FROM = 120;
var OVERSCAN = 6;
var heightOf = (row) => row.kind === "group" ? 32 : row.option.hint ? 48 : 40;
function toRows(options) {
  const groups = /* @__PURE__ */ new Map([["", []]]);
  for (const option of options) {
    const title = option.group ?? "";
    const own = groups.get(title);
    if (own) own.push(option);
    else groups.set(title, [option]);
  }
  const rows = [];
  let index = 0;
  for (const [title, own] of groups) {
    if (title) rows.push({ kind: "group", key: `g:${title}`, title });
    own.forEach((option, i) => {
      rows.push({ kind: "option", key: `o:${option.value}`, option, index: index++, first: i === 0 });
    });
  }
  return rows;
}
function offsetsOf(rows) {
  const sums = new Float64Array(rows.length + 1);
  for (let i = 0; i < rows.length; i++) sums[i + 1] = sums[i] + heightOf(rows[i]);
  return sums;
}
function rowAt(sums, y) {
  let lo = 0;
  let hi = sums.length - 2;
  while (lo < hi) {
    const mid = lo + hi + 1 >> 1;
    if (sums[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}
function windowOf(sums, scrollTop) {
  const count = sums.length - 1;
  const start = Math.max(0, rowAt(sums, scrollTop) - OVERSCAN);
  const end = Math.min(count, rowAt(sums, scrollTop + LIST_HEIGHT) + 1 + OVERSCAN);
  return { start, end, before: sums[start], after: sums[count] - sums[end] };
}

// src/pin.ts
var GAP = 4;
var EDGE = 8;
var MIN_WIDTH = 256;
var hasAnchors = () => typeof CSS !== "undefined" && !!CSS.supports?.("position-area", "bottom span-right") && CSS.supports("width", "anchor-size(width)");
function pinToField(field, panel) {
  if (typeof IntersectionObserver === "undefined") return () => {
  };
  let observer;
  let frame = 0;
  panel.style.visibility = "hidden";
  const place = (entry) => {
    const at = entry.boundingClientRect;
    const screenW = entry.rootBounds?.width ?? window.innerWidth;
    const screenH = entry.rootBounds?.height ?? window.innerHeight;
    const below = screenH - at.bottom - GAP - EDGE;
    const above = at.top - GAP - EDGE;
    const up = below < LIST_HEIGHT && above > below;
    const width = Math.min(Math.max(at.width, MIN_WIDTH), screenW - EDGE * 2);
    Object.assign(panel.style, {
      width: `${width}px`,
      left: `${Math.max(EDGE, Math.min(at.left, screenW - width - EDGE))}px`,
      top: up ? "auto" : `${at.bottom + GAP}px`,
      bottom: up ? `${screenH - at.top + GAP}px` : "auto",
      maxHeight: `${Math.min(LIST_HEIGHT, up ? above : below)}px`,
      visibility: ""
    });
  };
  const look = () => {
    observer?.disconnect();
    observer = new IntersectionObserver((entries) => place(entries[entries.length - 1]));
    observer.observe(field);
  };
  const follow = (event) => {
    if (frame || event.target instanceof Node && panel.contains(event.target)) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      look();
    });
  };
  look();
  window.addEventListener("scroll", follow, { capture: true, passive: true });
  window.addEventListener("resize", follow);
  return () => {
    observer?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener("scroll", follow, { capture: true });
    window.removeEventListener("resize", follow);
  };
}

// src/DumbCombobox.tsx
var _tmpl$ = /* @__PURE__ */ template(`<mark class="bg-primary/25 rounded-xs text-inherit">`);
var _tmpl$2 = /* @__PURE__ */ template(`<input autocomplete=off role=combobox aria-autocomplete=list>`);
var _tmpl$3 = /* @__PURE__ */ template(`<li role=presentation aria-hidden=true>`);
var _tmpl$4 = /* @__PURE__ */ template(`<div popover=manual class="dumb-combo rounded-box bg-base-100 text-base-content border-base-300 border shadow-lg cursor-default text-left text-sm font-normal whitespace-normal"><div><ul role=listbox class="menu w-full flex-nowrap p-1"><!><!><!></ul></div><div role=status>`);
var _tmpl$5 = /* @__PURE__ */ template(`<li role=presentation class="menu-title text-base-content min-h-8 justify-center px-3 py-1 text-xs">`);
var _tmpl$6 = /* @__PURE__ */ template(`<span>`);
var _tmpl$7 = /* @__PURE__ */ template(`<svg class="size-[1em] shrink-0"viewBox="0 0 16 16"fill=none stroke=currentColor stroke-width=2.2 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path d="M3.5 8.5l3 3 6-7">`);
var _tmpl$8 = /* @__PURE__ */ template(`<li role=option><span><span class="flex min-w-0 grow flex-col"><span>`);
var PAGE = 8;
var STYLES = `
  /* \u0422\u043E\u043B\u044C\u043A\u043E \u043C\u0435\u0441\u0442\u043E \u0438 \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0430 \u2014 \u0432\u0438\u0434 \u0434\u0430\u0451\u0442 daisyUI (menu) \u0432 \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u0435. */
  .dumb-combo { position: fixed; inset: auto; margin: 0; padding: 0; overflow: hidden;
                max-height: ${LIST_HEIGHT}px }
  .dumb-combo:popover-open { display: flex; flex-direction: column }
  /* \u0441\u043F\u0438\u0441\u043E\u043A \u043A\u043E\u0440\u043E\u0447\u0435 \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438 \u043D\u0435 \u0442\u044F\u043D\u0435\u0442 \u0437\u0430 \u0441\u043E\u0431\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 */
  .dumb-combo-scroll { min-height: 0; overflow-y: auto; overscroll-behavior: contain }

  @supports (position-area: bottom span-right) and (width: anchor-size(width)) {
    /* \u0428\u0438\u0440\u0438\u043D\u0430 \u043E\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0433\u043E \u043D\u0435 \u0437\u0430\u0432\u0438\u0441\u0438\u0442: \u0438\u043D\u0430\u0447\u0435 \u0441\u043F\u0438\u0441\u043E\u043A \u043C\u0435\u043D\u044F\u043B \u0431\u044B \u0435\u0451 \u043D\u0430 \u043A\u0430\u0436\u0434\u0443\u044E \u0431\u0443\u043A\u0432\u0443 */
    .dumb-combo { position-area: bottom span-right; margin-block: 4px;
                  width: max(anchor-size(width), var(--dumb-combo-w, 16rem));
                  max-width: calc(100vw - 1rem);
                  position-visibility: anchors-visible;
                  position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline,
                                          --dumb-combo-below, --dumb-combo-above }
  }
  /* \u0426\u0435\u043B\u0438\u043A\u043E\u043C \u043D\u0435 \u0432\u0441\u0442\u0430\u0451\u0442 \u043D\u0438 \u0441\u043D\u0438\u0437\u0443, \u043D\u0438 \u0441\u0432\u0435\u0440\u0445\u0443 (\u043D\u0438\u0437\u043A\u0438\u0439 \u044D\u043A\u0440\u0430\u043D) \u2014 \u0443\u0436\u0438\u043C\u0430\u0435\u043C\u0441\u044F \u043F\u043E \u043C\u0435\u0441\u0442\u0443 */
  @position-try --dumb-combo-below { position-area: bottom span-right;
                                     max-height: calc(100% - 8px); min-height: 120px }
  @position-try --dumb-combo-above { position-area: top span-right;
                                     max-height: calc(100% - 8px); min-height: 120px }
`;
var NONE = [];
function Highlighted(props) {
  const parts = createMemo(() => highlightParts(props.text, props.query));
  return createComponent(For, {
    get each() {
      return parts();
    },
    keyed: false,
    children: (part) => createComponent(Show, {
      get when() {
        return part().hit;
      },
      get fallback() {
        return part().text;
      },
      get children() {
        var _el$ = _tmpl$();
        insert(_el$, () => part().text);
        return _el$;
      }
    })
  });
}
function DumbCombobox(props) {
  injectStyle("combobox", STYLES);
  const uid = createUniqueId();
  const listId = `dumb-combo-${uid}`;
  const optionId = (index) => `${listId}-${index}`;
  let field;
  let panel;
  const [wanted, setWanted] = createSignal(false);
  const [edited, setEdited] = createSignal(false);
  const [draft, setDraft] = createSignal("");
  const [activeKey, setActiveKey] = createSignal(null);
  const [scrollTop, setScrollTop] = createSignal(0);
  const chosen = createMemo((prev) => {
    if (!props.strict) return void 0;
    const value = props.value();
    if (value === null || value === void 0) return void 0;
    const option = props.options().find((o) => o.value === value);
    if (option) return {
      value,
      label: option.label
    };
    const label = props.valueLabel?.();
    if (label !== void 0) return {
      value,
      label
    };
    return prev?.value === value ? prev : void 0;
  });
  const text = () => props.strict ? edited() ? draft() : chosen()?.label ?? "" : props.text();
  const query = createMemo(() => {
    if (!wanted()) return "";
    const typed = text();
    if (edited()) return typed;
    return props.strict || props.options().some((o) => o.label === typed) ? "" : typed;
  });
  const loading = () => props.loading?.() ?? false;
  const source = createMemo((prev) => {
    if (!wanted()) return NONE;
    const options2 = props.options();
    return !options2.length && prev?.length && loading() ? prev : options2;
  });
  const prepared = createMemo(() => props.filter === void 0 ? prepare(source()) : NONE);
  const matched = createMemo(() => {
    const filter = props.filter;
    if (filter === false) return source();
    if (filter) return query() ? source().filter((option) => filter(option, query())) : source();
    return matchOptions(source(), query(), prepared());
  });
  const rows = createMemo(() => toRows(matched()));
  const options = createMemo(() => rows().flatMap((row) => row.kind === "option" ? [row.option] : []));
  const offsets = createMemo(() => rows().length > WINDOW_FROM ? offsetsOf(rows()) : null);
  const view = createMemo(() => {
    const sums = offsets();
    return sums ? windowOf(sums, scrollTop()) : {
      start: 0,
      end: rows().length,
      before: 0,
      after: 0
    };
  });
  const visible = createMemo(() => rows().slice(view().start, view().end));
  const empty = () => props.empty ?? (props.strict ? "\u041D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0430\u0448\u043B\u0438" : void 0);
  const status = () => {
    if (loading()) return props.loadingText ?? "\u0418\u0449\u0435\u043C\u2026";
    const count = options().length;
    if (!count) return empty();
    if (props.note !== void 0) return props.note;
    if (!props.loading) return void 0;
    return props.found ? props.found(count) : `\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u043E: ${count}`;
  };
  const open = createMemo(() => wanted() && !props.disabled?.() && (options().length > 0 || status() !== void 0));
  const activeIndex = createMemo(() => {
    if (!open()) return -1;
    const list = options();
    const key = activeKey();
    const at = key === null ? -1 : list.findIndex((o) => o.value === key);
    if (at >= 0 || !props.strict) return at;
    if (edited() && query().trim()) return list.findIndex((o) => !o.disabled);
    return list.findIndex((o) => o.value === chosen()?.value);
  });
  createEffect(() => open(), (now) => {
    if (!now || !panel) return;
    const box = field.closest(".input") ?? field;
    const name = `--${listId}`;
    box.style.setProperty("anchor-name", name);
    panel.style.setProperty("position-anchor", name);
    panel.showPopover?.();
    if (!hasAnchors()) return pinToField(box, panel);
  });
  const reveal = (index) => {
    if (index < 0) return;
    const sums = offsets();
    if (sums) {
      const row = rows().findIndex((r) => r.kind === "option" && r.index === index);
      if (row < view().start || row >= view().end) {
        setScrollTop(sums[row]);
        flush();
      }
    }
    document.getElementById(optionId(index))?.scrollIntoView?.({
      block: "nearest"
    });
  };
  const show = () => {
    setActiveKey(null);
    setScrollTop(0);
    setWanted(true);
    flush();
    reveal(activeIndex());
  };
  const hide = () => {
    setWanted(false);
    setEdited(false);
    setActiveKey(null);
  };
  const pick = (option) => {
    if (option.disabled) return;
    hide();
    if (props.strict || props.onPick) props.onPick(option);
    else props.onText(option.label);
  };
  const type = (value) => {
    setDraft(value);
    setEdited(true);
    setActiveKey(null);
    setWanted(true);
    if (scrollTop() > 0) {
      setScrollTop(0);
      if (panel) panel.firstElementChild.scrollTop = 0;
    }
    props.onText?.(value);
  };
  const leave = () => {
    const typed = fold(draft()).trim();
    const settle = props.strict && edited();
    const exact = settle && typed ? props.options().find((o) => !o.disabled && fold(o.label) === typed) : void 0;
    hide();
    if (!props.strict || !settle) return;
    if (exact) props.onPick(exact);
    else if (!typed && props.clearable) props.onPick(null);
  };
  const walk = (key) => {
    const list = options();
    let to = moveIndex(key, {
      from: activeIndex(),
      count: list.length,
      page: PAGE
    });
    if (to === null) return;
    const step = key === "ArrowUp" || key === "PageUp" || key === "End" ? -1 : 1;
    while (list[to]?.disabled) to += step;
    if (!list[to]) return;
    setActiveKey(list[to].value);
    flush();
    reveal(to);
  };
  const onKeyDown = (event) => {
    if (event.isComposing) return;
    const active = activeIndex();
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp":
        event.preventDefault();
        if (open()) walk(event.key);
        else show();
        return;
      case "PageDown":
      case "PageUp":
        if (!open()) return;
        event.preventDefault();
        walk(event.key);
        return;
      case "Home":
      case "End":
        if (!open() || active < 0 || event.shiftKey) return;
        event.preventDefault();
        walk(event.key);
        return;
      case "Enter": {
        if (!open()) return;
        const option = options()[active];
        if (option || props.strict) event.preventDefault();
        if (option) pick(option);
        else hide();
        return;
      }
      case "Escape":
        if (!open()) return;
        event.preventDefault();
        event.stopPropagation();
        hide();
        return;
    }
  };
  return [(() => {
    var _el$2 = _tmpl$2();
    _el$2.addEventListener("blur", leave);
    _el$2.$$mousedown = () => {
      if (!open()) show();
    };
    _el$2.$$keydown = onKeyDown;
    _el$2.$$input = (event) => type(event.currentTarget.value);
    ref(() => (el) => {
      field = el;
      props.inputRef?.(el);
    }, _el$2);
    effect(() => ({
      e: props.id,
      t: props.name,
      a: props.type ?? "text",
      o: props.class ?? "input",
      i: props.placeholder,
      n: props.required,
      s: props.disabled?.() ?? false,
      h: props.ariaLabel,
      r: open() ? "true" : "false",
      d: open() ? listId : void 0,
      l: activeIndex() >= 0 ? optionId(activeIndex()) : void 0,
      u: text()
    }), ({
      e,
      t,
      a,
      o,
      i,
      n,
      s,
      h,
      r,
      d,
      l,
      u
    }, _p$) => {
      e !== _p$?.e && setAttribute(_el$2, "id", e);
      t !== _p$?.t && setAttribute(_el$2, "name", t);
      a !== _p$?.a && setAttribute(_el$2, "type", a);
      className(_el$2, o, _p$?.o);
      i !== _p$?.i && setAttribute(_el$2, "placeholder", i);
      n !== _p$?.n && setAttribute(_el$2, "required", n);
      s !== _p$?.s && setAttribute(_el$2, "disabled", s);
      h !== _p$?.h && setAttribute(_el$2, "aria-label", h);
      r !== _p$?.r && setAttribute(_el$2, "aria-expanded", r);
      d !== _p$?.d && setAttribute(_el$2, "aria-controls", d);
      l !== _p$?.l && setAttribute(_el$2, "aria-activedescendant", l);
      _el$2.value = u ?? "";
    });
    return _el$2;
  })(), createComponent(Show, {
    get when() {
      return open();
    },
    get children() {
      var _el$3 = _tmpl$4(), _el$4 = _el$3.firstChild, _el$5 = _el$4.firstChild, _el$8 = _el$5.firstChild, _el$9 = _el$8.nextSibling, _el$0 = _el$9.nextSibling, _el$1 = _el$4.nextSibling;
      _el$3.$$click = (event) => {
        event.preventDefault();
        event.stopPropagation();
      };
      _el$3.$$mousedown = (event) => event.preventDefault();
      ref(() => (el) => {
        panel = el;
      }, _el$3);
      _el$4.addEventListener("scroll", (event) => setScrollTop(event.currentTarget.scrollTop));
      setAttribute(_el$5, "id", listId);
      insert(_el$5, createComponent(Show, {
        get when() {
          return view().before > 0;
        },
        get children() {
          var _el$6 = _tmpl$3();
          effect(() => `${view().before}px`, (_v$) => {
            setStyleProperty(_el$6, "height", _v$);
          });
          return _el$6;
        }
      }), _el$8);
      insert(_el$5, createComponent(For, {
        get each() {
          return visible();
        },
        keyed: (row) => row.key,
        children: (row) => createComponent(ListRow, {
          get row() {
            return row();
          }
        })
      }), _el$9);
      insert(_el$5, createComponent(Show, {
        get when() {
          return view().after > 0;
        },
        get children() {
          var _el$7 = _tmpl$3();
          effect(() => `${view().after}px`, (_v$) => {
            setStyleProperty(_el$7, "height", _v$);
          });
          return _el$7;
        }
      }), _el$0);
      insert(_el$1, status);
      effect(() => ({
        e: props.listWidth ? {
          "--dumb-combo-w": props.listWidth
        } : void 0,
        t: ["dumb-combo-scroll", !options().length && "hidden"],
        a: ["shrink-0 px-4 py-2 text-xs", status() === void 0 && "hidden", options().length > 0 && "border-base-300 border-t"]
      }), ({
        e,
        t,
        a
      }, _p$) => {
        style(_el$3, e, _p$?.e);
        className(_el$4, t, _p$?.t);
        className(_el$1, a, _p$?.a);
      });
      return _el$3;
    }
  })];
  function ListRow(own) {
    const fixed = () => offsets() ? {
      height: `${heightOf(own.row)}px`
    } : void 0;
    return createComponent(Show, {
      get when() {
        return memo(() => own.row.kind === "option")() ? own.row : void 0;
      },
      get fallback() {
        var _el$10 = _tmpl$5();
        insert(_el$10, (() => {
          var _c$ = memo(() => own.row.kind === "group");
          return () => _c$() ? own.row.title : void 0;
        })());
        effect(() => fixed(), (_v$, _$p) => {
          style(_el$10, _v$, _$p);
        });
        return _el$10;
      },
      children: (row) => {
        const option = () => row().option;
        const active = () => activeIndex() === row().index;
        var _el$11 = _tmpl$8(), _el$12 = _el$11.firstChild, _el$13 = _el$12.firstChild, _el$14 = _el$13.firstChild;
        _el$11.$$click = () => pick(option());
        insert(_el$14, createComponent(Highlighted, {
          get text() {
            return option().label;
          },
          get query() {
            return query();
          }
        }));
        insert(_el$13, createComponent(Show, {
          get when() {
            return option().hint;
          },
          get children() {
            var _el$15 = _tmpl$6();
            insert(_el$15, createComponent(Highlighted, {
              get text() {
                return option().hint;
              },
              get query() {
                return query();
              }
            }));
            effect(() => ["text-xs opacity-85", offsets() && "truncate"], (_v$, _$p) => {
              className(_el$15, _v$, _$p);
            });
            return _el$15;
          }
        }), null);
        insert(_el$12, createComponent(Show, {
          get when() {
            return memo(() => !!props.strict)() ? option().value === chosen()?.value : props.strict;
          },
          get children() {
            return _tmpl$7();
          }
        }), null);
        effect(() => ({
          e: optionId(row().index),
          t: (props.strict ? option().value === chosen()?.value : active()) ? "true" : "false",
          a: option().disabled ? "true" : void 0,
          o: options().length,
          i: row().index + 1,
          n: row().first ? "scroll-mt-8" : void 0,
          s: fixed(),
          h: [
            "flex grow items-center gap-2 py-1.5",
            option().hint ? "min-h-12" : "min-h-10",
            // не menu-active: он красит в neutral, а у тёмных тем это почти цвет
            // самого списка — строка под стрелками терялась
            active() && "bg-base-content/20",
            option().disabled && "opacity-50"
          ],
          r: offsets() ? "truncate" : "break-words"
        }), ({
          e,
          t,
          a,
          o,
          i,
          n,
          s,
          h,
          r
        }, _p$) => {
          e !== _p$?.e && setAttribute(_el$11, "id", e);
          t !== _p$?.t && setAttribute(_el$11, "aria-selected", t);
          a !== _p$?.a && setAttribute(_el$11, "aria-disabled", a);
          o !== _p$?.o && setAttribute(_el$11, "aria-setsize", o);
          i !== _p$?.i && setAttribute(_el$11, "aria-posinset", i);
          className(_el$11, n, _p$?.n);
          style(_el$11, s, _p$?.s);
          className(_el$12, h, _p$?.h);
          className(_el$14, r, _p$?.r);
        });
        return _el$11;
      }
    });
  }
}
delegateEvents(["input", "keydown", "mousedown", "click"]);

export { DumbCombobox, highlightParts, matchOptions };
