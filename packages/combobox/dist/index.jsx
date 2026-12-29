// src/DumbCombobox.tsx
import { createEffect as createEffect2, createMemo, createSignal as createSignal2, createUniqueId, flush, For, Show } from "solid-js";

// ../shared/dist/index.js
import { onCleanup, createSignal, createEffect } from "solid-js";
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
  return <For each={parts()} keyed={false}>
      {(part) => <Show when={part().hit} fallback={part().text}>
          <mark class="bg-primary/25 rounded-xs text-inherit">{part().text}</mark>
        </Show>}
    </For>;
}
function DumbCombobox(props) {
  injectStyle("combobox", STYLES);
  const uid = createUniqueId();
  const listId = `dumb-combo-${uid}`;
  const optionId = (index) => `${listId}-${index}`;
  let field;
  let panel;
  const [wanted, setWanted] = createSignal2(false);
  const [edited, setEdited] = createSignal2(false);
  const [draft, setDraft] = createSignal2("");
  const [activeKey, setActiveKey] = createSignal2(null);
  const [scrollTop, setScrollTop] = createSignal2(0);
  const chosen = createMemo((prev) => {
    if (!props.strict) return void 0;
    const value = props.value();
    if (value === null || value === void 0) return void 0;
    const option = props.options().find((o) => o.value === value);
    if (option) return { value, label: option.label };
    const label = props.valueLabel?.();
    if (label !== void 0) return { value, label };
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
  const options = createMemo(
    () => rows().flatMap((row) => row.kind === "option" ? [row.option] : [])
  );
  const offsets = createMemo(() => rows().length > WINDOW_FROM ? offsetsOf(rows()) : null);
  const view = createMemo(() => {
    const sums = offsets();
    return sums ? windowOf(sums, scrollTop()) : { start: 0, end: rows().length, before: 0, after: 0 };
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
  const open = createMemo(
    () => wanted() && !props.disabled?.() && (options().length > 0 || status() !== void 0)
  );
  const activeIndex = createMemo(() => {
    if (!open()) return -1;
    const list = options();
    const key = activeKey();
    const at = key === null ? -1 : list.findIndex((o) => o.value === key);
    if (at >= 0 || !props.strict) return at;
    if (edited() && query().trim()) return list.findIndex((o) => !o.disabled);
    return list.findIndex((o) => o.value === chosen()?.value);
  });
  createEffect2(
    () => open(),
    (now) => {
      if (!now || !panel) return;
      const box = field.closest(".input") ?? field;
      const name = `--${listId}`;
      box.style.setProperty("anchor-name", name);
      panel.style.setProperty("position-anchor", name);
      panel.showPopover?.();
      if (!hasAnchors()) return pinToField(box, panel);
    }
  );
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
    document.getElementById(optionId(index))?.scrollIntoView?.({ block: "nearest" });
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
    let to = moveIndex(key, { from: activeIndex(), count: list.length, page: PAGE });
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
  return <>
      <input
    ref={(el) => {
      field = el;
      props.inputRef?.(el);
    }}
    id={props.id}
    name={props.name}
    type={props.type ?? "text"}
    class={props.class ?? "input"}
    placeholder={props.placeholder}
    required={props.required}
    disabled={props.disabled?.() ?? false}
    autocomplete="off"
    role="combobox"
    aria-label={props.ariaLabel}
    aria-autocomplete="list"
    aria-expanded={open() ? "true" : "false"}
    aria-controls={open() ? listId : void 0}
    aria-activedescendant={activeIndex() >= 0 ? optionId(activeIndex()) : void 0}
    value={text()}
    onInput={(event) => type(event.currentTarget.value)}
    onKeyDown={onKeyDown}
    onMouseDown={() => {
      if (!open()) show();
    }}
    onBlur={leave}
  />
      <Show when={open()}>
        <div
    ref={(el) => {
      panel = el;
    }}
    popover="manual"
    class="dumb-combo rounded-box bg-base-100 text-base-content border-base-300 border shadow-lg cursor-default text-left text-sm font-normal whitespace-normal"
    style={props.listWidth ? { "--dumb-combo-w": props.listWidth } : void 0}
    onMouseDown={(event) => event.preventDefault()}
    onClick={(event) => {
      event.preventDefault();
      event.stopPropagation();
    }}
  >
          <div
    class={["dumb-combo-scroll", !options().length && "hidden"]}
    onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
  >
            <ul id={listId} role="listbox" class="menu w-full flex-nowrap p-1">
              <Show when={view().before > 0}>
                <li role="presentation" aria-hidden="true" style={{ height: `${view().before}px` }} />
              </Show>
              <For each={visible()} keyed={(row) => row.key}>
                {(row) => <ListRow row={row()} />}
              </For>
              <Show when={view().after > 0}>
                <li role="presentation" aria-hidden="true" style={{ height: `${view().after}px` }} />
              </Show>
            </ul>
          </div>
          <div
    role="status"
    class={[
      "shrink-0 px-4 py-2 text-xs",
      status() === void 0 && "hidden",
      options().length > 0 && "border-base-300 border-t"
    ]}
  >
            {status()}
          </div>
        </div>
      </Show>
    </>;
  function ListRow(own) {
    const fixed = () => offsets() ? { height: `${heightOf(own.row)}px` } : void 0;
    return <Show
      when={own.row.kind === "option" ? own.row : void 0}
      fallback={<li role="presentation" class="menu-title text-base-content min-h-8 justify-center px-3 py-1 text-xs" style={fixed()}>
            {own.row.kind === "group" ? own.row.title : void 0}
          </li>}
    >
        {(row) => {
      const option = () => row().option;
      const active = () => activeIndex() === row().index;
      return <li
        id={optionId(row().index)}
        role="option"
        aria-selected={(props.strict ? option().value === chosen()?.value : active()) ? "true" : "false"}
        aria-disabled={option().disabled ? "true" : void 0}
        aria-setsize={options().length}
        aria-posinset={row().index + 1}
        class={row().first ? "scroll-mt-8" : void 0}
        style={fixed()}
        onClick={() => pick(option())}
      >
              <span
        class={[
          "flex grow items-center gap-2 py-1.5",
          option().hint ? "min-h-12" : "min-h-10",
          // не menu-active: он красит в neutral, а у тёмных тем это почти цвет
          // самого списка — строка под стрелками терялась
          active() && "bg-base-content/20",
          option().disabled && "opacity-50"
        ]}
      >
                <span class="flex min-w-0 grow flex-col">
                  <span class={offsets() ? "truncate" : "break-words"}>
                    <Highlighted text={option().label} query={query()} />
                  </span>
                  <Show when={option().hint}>
                    <span class={["text-xs opacity-85", offsets() && "truncate"]}>
                      <Highlighted text={option().hint} query={query()} />
                    </span>
                  </Show>
                </span>
                <Show when={props.strict && option().value === chosen()?.value}>
                  <svg class="size-[1em] shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3.5 8.5l3 3 6-7" />
                  </svg>
                </Show>
              </span>
            </li>;
    }}
      </Show>;
  }
}
export {
  DumbCombobox,
  highlightParts,
  matchOptions
};
