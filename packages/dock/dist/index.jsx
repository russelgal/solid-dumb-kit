// src/DumbDock.tsx
import { createEffect as createEffect3, createMemo as createMemo2, createSignal as createSignal4, createUniqueId, For as For2, onCleanup as onCleanup4, Show as Show2, untrack as untrack3 } from "solid-js";
import { Dynamic as Dynamic2 } from "@solidjs/web";

// ../shared/dist/index.js
import { onCleanup, createSignal, createEffect } from "solid-js";
function prefersReducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function shouldAnimate(explicit) {
  if (explicit !== void 0) return explicit;
  return !prefersReducedMotion();
}
var configured = "auto";
var apple = null;
function isApplePlatform() {
  if (apple !== null) return apple;
  const nav = typeof navigator === "undefined" ? null : navigator;
  if (!nav) return apple = false;
  const uaData = nav.userAgentData;
  const src = uaData?.platform || nav.platform || nav.userAgent || "";
  apple = /mac|iphone|ipad|ipod/i.test(src);
  return apple;
}
function resolveCloseSide(explicit) {
  const pick = explicit && explicit !== "auto" ? explicit : configured;
  if (pick !== "auto") return pick;
  const nav = typeof navigator === "undefined" ? null : navigator;
  if (!nav) return "left";
  return isApplePlatform() ? "left" : "right";
}
function refCleanup(attach) {
  let release;
  onCleanup(() => release?.());
  return (el) => {
    release?.();
    release = attach(el);
  };
}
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
function suppressTextSelection() {
  if (typeof document === "undefined") return;
  const s = document.body.style;
  s.userSelect = "none";
  s.webkitUserSelect = "none";
  const sel = window.getSelection?.();
  if (sel && !sel.isCollapsed) sel.removeAllRanges();
}
function restoreTextSelection() {
  if (typeof document === "undefined") return;
  const s = document.body.style;
  s.userSelect = "";
  s.webkitUserSelect = "";
}

// src/DockFolder.tsx
import { createMemo, createSignal as createSignal2, flush, For, onCleanup as onCleanup2, Show, untrack } from "solid-js";
import { Dynamic } from "@solidjs/web";

// src/dockMath.ts
var grow = (d, zoom, reach) => Math.abs(d) >= reach ? 0 : (zoom - 1) * (1 + Math.cos(Math.PI * d / reach)) / 2;
var spread = (d, zoom, reach) => {
  const near = Math.max(-reach, Math.min(reach, d));
  return (zoom - 1) * (near + reach / Math.PI * Math.sin(Math.PI * near / reach)) / 2;
};
var lengthOf = ({ sizes, gap, pad }) => pad * 2 + sizes.reduce((sum, s) => sum + s, 0) + gap * Math.max(0, sizes.length - 1);
function centersOf({ sizes, gap, pad }, held = -1, to) {
  const out = [];
  let at = pad;
  let k = 0;
  const hole = () => {
    if (to !== k || held < 0) return;
    out[held] = at + sizes[held] / 2;
    at += sizes[held] + gap;
  };
  for (let i = 0; i < sizes.length; i++) {
    if (i === held) continue;
    hole();
    out[i] = at + sizes[i] / 2;
    at += sizes[i] + gap;
    k++;
  }
  hole();
  return out;
}
function nearestSlot(track, held, slots, x) {
  const others = track.sizes.filter((_, i) => i !== held);
  let best = slots[0] ?? held;
  let least = Infinity;
  let at = track.pad + track.sizes[held] / 2;
  for (let k = 0; k <= others.length; k++) {
    const d = Math.abs(at - x);
    if (d < least && slots.includes(k)) {
      least = d;
      best = k;
    }
    at += (others[k] ?? 0) + track.gap;
  }
  return best;
}
function slotsFor(seq, from, into, groups) {
  const own = seq[from]?.group;
  if (own == null) return [];
  const rest = seq.filter((_, i) => i !== from);
  const slots = /* @__PURE__ */ new Set([from]);
  for (const id of groups) {
    if (!into(id) || id === own && seq[from].fixed) continue;
    let lo = rest.findIndex((e) => e.group === id);
    if (lo < 0) {
      if (id === own) lo = from;
      else {
        const before = groups.indexOf(id);
        const next = rest.findIndex((e) => e.group !== null && groups.indexOf(e.group) > before);
        lo = next < 0 ? rest.length : next && rest[next - 1].group === null ? next - 1 : next;
      }
      slots.add(lo);
      continue;
    }
    let hi = lo;
    while (hi < rest.length && rest[hi].group === id) hi++;
    for (let i = lo; i < hi; i++) {
      if (!rest[i].fixed) continue;
      if (id === own && i >= from) {
        hi = i;
        break;
      }
      lo = i + 1;
    }
    for (let k = lo; k <= hi; k++) slots.add(k);
  }
  return [...slots].sort((a, b) => a - b);
}
function fitGroups(groups, gap, room) {
  const left = groups.map((g) => [...g.items]);
  const extent = (items) => items.reduce((sum, i) => sum + i.size + gap, 0);
  let total = left.reduce((sum, g) => sum + extent(g), 0);
  while (total > room) {
    const [longest] = left.filter((g) => g.some((i) => !i.keep)).sort((a, b) => extent(b) - extent(a));
    if (!longest) break;
    const at = longest.findLastIndex((i) => !i.keep);
    total -= longest[at].size + gap;
    longest.splice(at, 1);
  }
  return new Set(left.flatMap((g) => g.map((i) => i.id)));
}
var EDGE = 8;
var TAIL = 12;
function folderPlace(side, face, dock, folder, screen) {
  const inside = (at2, size, room) => Math.max(EDGE, Math.min(at2 - size / 2, room - size - EDGE));
  if (side === "left" || side === "right") {
    const at2 = face.top + face.height / 2;
    const top2 = inside(at2, folder.height, screen.height);
    const left2 = side === "left" ? Math.max(face.right, dock.right, dock.width + EDGE) + TAIL : Math.min(face.left, dock.left, screen.width - dock.width - EDGE) - TAIL - folder.width;
    return { left: left2, top: top2, tail: at2 - top2 };
  }
  const at = face.left + face.width / 2;
  const left = inside(at, folder.width, screen.width);
  const top = side === "top" ? Math.max(face.bottom, dock.bottom, dock.height + EDGE) + TAIL : Math.min(face.top, dock.top, screen.height - dock.height - EDGE) - TAIL - folder.height;
  return { left, top, tail: at - left };
}

// src/DockFolder.tsx
var STACK_MAX = 5;
var NO_ITEMS = [];
var layersOf = (items) => Math.min(Math.max(items - 1, 1), STACK_MAX);
var layer = (at) => {
  const nth = `min(${at}, var(--dumb-dock-stack))`;
  const shift = `${nth} * (min(3.5px, var(--dumb-dock-peek) / var(--dumb-dock-stack)) + 1.3px)`;
  const shadow = (more, color) => `calc(var(--dumb-dock-x) * (${shift} + ${more})) calc(var(--dumb-dock-y) * (${shift} + ${more})) 0 calc(${nth} * -1.3px + ${more}) ${color}`;
  const tone = `color-mix(in oklab, var(--dumb-dock-tone, var(--color-neutral, #555)) calc(85% - 40% * (${nth} - 1) / var(--dumb-dock-stack)), white)`;
  return `${shadow("0px", tone)}, ${shadow(".5px", "#fffb")}`;
};
var FOLDER_STYLES = `
  .dumb-dock { --dumb-dock-x: 0; --dumb-dock-y: -1; --dumb-dock-peek: 12px }
  .dumb-dock[data-side=top] { --dumb-dock-y: 1 }
  .dumb-dock[data-side=left] { --dumb-dock-x: 1; --dumb-dock-y: 0; --dumb-dock-peek: 10px }
  .dumb-dock[data-side=right] { --dumb-dock-x: -1; --dumb-dock-y: 0; --dumb-dock-peek: 10px }
  .dumb-dock[data-view=icons] [data-stack] > .dumb-dock-face { box-shadow: 0 0 0 1px #fffb, ${Array.from({ length: STACK_MAX }, (_, i) => layer(i + 1)).join(", ")}, 0 4px 6px -1px #0002 }
  .dumb-dock-folder { inset: auto; margin: 0; border: 0; padding: 1rem; overflow: visible; width: min(var(--dumb-dock-cols) * 6rem + 2rem, 100vw - 1rem); border-radius: 1.75rem; transition: opacity .15s ease-out }
  @starting-style { .dumb-dock-folder:popover-open { opacity: 0 } }
  @media (prefers-reduced-motion: reduce) { .dumb-dock-folder { transition: none } }
  .dumb-dock-folder-title { padding-bottom: .75rem; text-align: center; font-size: 1rem; line-height: 1.5; font-weight: 600 }
  .dumb-dock-folder ul { display: grid; grid-template-columns: repeat(auto-fill, 6rem); justify-content: center; row-gap: .25rem; max-height: calc(100dvh - 12rem); margin: 0; padding: 0; list-style: none }
  .dumb-dock-leaf { display: flex; flex-direction: column; align-items: center; gap: .375rem; box-sizing: border-box; width: 100%; height: 100%; padding: .375rem .25rem; border-radius: 1rem; outline: none; cursor: pointer; text-align: center; font-size: .75rem; line-height: 1.35; font-weight: 500 }
  .dumb-dock-leaf:hover, [data-aimed] > .dumb-dock-leaf { background: color-mix(in oklab, currentColor 10%, transparent) }
  .dumb-dock-leaf-tile { display: grid; place-items: center; flex: none; width: 3.5rem; height: 3.5rem }
  .dumb-dock-leaf-tile > * { width: 1.875rem; height: 1.875rem }
  .dumb-dock-leaf:is(:focus-visible, [aria-current=page]) > .dumb-dock-leaf-tile { outline: 2px solid currentColor; outline-offset: 2px }
  .dumb-dock-folder li { position: relative }
  .dumb-dock-leaf-action { position: absolute; top: 0; right: .5rem; display: grid; place-items: center; width: 1.5rem; height: 1.5rem; border-radius: 50%; cursor: pointer; opacity: 0; color: var(--color-base-content, currentColor); background: var(--color-base-100, #fff); box-shadow: 0 1px 4px #0004; transition: opacity .15s }
  .dumb-dock-leaf-action > span { width: 1rem; height: 1rem }
  .dumb-dock-folder li:hover > .dumb-dock-leaf-action, .dumb-dock-leaf-action:is([aria-pressed=true], :focus-visible) { opacity: 1 }
  .dumb-dock-leaf-action:focus-visible { outline: 2px solid currentColor; outline-offset: 1px }
  @media (hover: none) { .dumb-dock-leaf-action { opacity: 1 } }
  .dumb-dock-leaf-name { width: 100%; text-wrap: balance; overflow-wrap: break-word }
  .dumb-dock-tail { position: absolute; top: 100%; left: var(--dumb-dock-tail); width: 1.5rem; height: ${TAIL}px; translate: -50% 0; background: inherit; clip-path: polygon(0 0, 100% 0, 50% 100%) }
  [data-side=top] > .dumb-dock-tail { top: auto; bottom: 100%; clip-path: polygon(0 100%, 100% 100%, 50% 0) }
  :is([data-side=left], [data-side=right]) > .dumb-dock-tail { top: var(--dumb-dock-tail); left: auto; right: 100%; width: ${TAIL}px; height: 1.5rem; translate: 0 -50%; clip-path: polygon(100% 0, 100% 100%, 0 50%) }
  [data-side=right] > .dumb-dock-tail { right: auto; left: 100%; clip-path: polygon(0 0, 0 100%, 100% 50%) }
`;
var AWAY = { bottom: "ArrowUp", top: "ArrowDown", left: "ArrowRight", right: "ArrowLeft" };
function DockBody(props) {
  const [place, setPlace] = createSignal2({ left: 0, top: 0, tail: 0 });
  const [aimed, setAimed] = createSignal2();
  const items = createMemo(() => props.items ?? NO_ITEMS);
  let body;
  let panel;
  let pressed;
  let wasOpen = false;
  const open = () => {
    if (!body || !panel?.isConnected || props.shown) return;
    panel.showPopover();
    if (pressed !== void 0) panel.setPointerCapture(pressed);
    pressed = void 0;
    flush();
    const face = body.getBoundingClientRect();
    const dock = body.closest(".dumb-dock")?.getBoundingClientRect() ?? face;
    setPlace(folderPlace(props.side, face, dock, { width: panel.offsetWidth, height: panel.offsetHeight }, { width: window.innerWidth, height: window.innerHeight }));
  };
  const id = untrack(() => props.id);
  const { folders, onToggle } = untrack(() => ({ folders: props.folders, onToggle: props.onToggle }));
  folders.set(id, open);
  onCleanup2(() => {
    folders.delete(id);
    queueMicrotask(() => onToggle(false));
  });
  const enter = () => panel?.querySelector("a, button")?.focus();
  const onClick = (e) => {
    const target = e.target;
    if (!items().length || target.closest("[data-dock-nodrag]")) return;
    if ((e.metaKey || e.ctrlKey || e.shiftKey) && target.closest("a")) return;
    e.preventDefault();
    if (!wasOpen) open();
    wasOpen = false;
    if (!e.detail) enter();
  };
  const attach = refCleanup((el) => {
    body = el;
    el.addEventListener("click", onClick, true);
    return () => el.removeEventListener("click", onClick, true);
  });
  const release = () => {
    pressed = void 0;
  };
  const leafAt = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-leaf]");
  return <>
      <div
    ref={attach}
    class={["dumb-dock-body", props.class]}
    data-stack={props.stack && items().length ? "" : void 0}
    style={{ "--dumb-dock-stack": props.stack && items().length ? layersOf(items().length) : void 0 }}
    onPointerDown={(e) => {
      pressed = e.pointerId;
      wasOpen = props.shown;
    }}
    onPointerUp={release}
    onPointerCancel={release}
    onContextMenu={(e) => {
      if (!props.shown) return;
      e.preventDefault();
      e.stopPropagation();
    }}
    onKeyDown={(e) => {
      if (!items().length || e.altKey || e.key !== AWAY[props.side]) return;
      e.preventDefault();
      release();
      open();
      enter();
    }}
  >
        {props.children}
      </div>
      <Show when={items().length}>
        <div
    ref={(el) => {
      panel = el;
    }}
    popover="auto"
    role="dialog"
    aria-label={props.title}
    data-dock-nodrag=""
    data-dock-folder=""
    data-side={props.side}
    class={["dumb-dock-folder", props.classes.folder]}
    style={{
      left: `${place().left}px`,
      top: `${place().top}px`,
      "--dumb-dock-tail": `${place().tail}px`,
      // До дюжины — по четыре в ряд, больше — по семь: растёт вширь, а не во всю высоту окна
      "--dumb-dock-cols": Math.min(items().length, items().length > 12 ? 7 : 4)
    }}
    onContextMenu={(e) => e.stopPropagation()}
    onKeyDown={(e) => e.stopPropagation()}
    onPointerMove={(e) => {
      if (panel?.hasPointerCapture(e.pointerId)) setAimed(leafAt(e)?.dataset.leaf);
    }}
    onPointerUp={(e) => {
      if (!panel?.hasPointerCapture(e.pointerId)) return;
      const under = document.elementFromPoint(e.clientX, e.clientY);
      const leaf = leafAt(e)?.querySelector("a, button");
      if (leaf) leaf.click();
      else if (!panel.contains(under) && !body?.contains(under)) panel.hidePopover();
    }}
    onLostPointerCapture={() => setAimed(void 0)}
    onBeforeToggle={(e) => props.onToggle(e.newState === "open")}
  >
          <Show when={props.shown}>
            <div class="dumb-dock-folder-title">{props.title}</div>
            <ul>
              <For each={items()} keyed={(item) => item.id}>
                {(item) => <li
    data-leaf={item().id}
    data-aimed={aimed() === item().id ? "" : void 0}
    onClick={(e) => {
      panel?.hidePopover();
      if (!e.target.closest(".dumb-dock-leaf-action")) props.onOpen?.(item(), e);
    }}
  >
                    <Dynamic component={props.face} item={item()} view="icons" class="dumb-dock-leaf" aria-label={item().label}>
                      <span class={["dumb-dock-leaf-tile", props.classes.leaf, item().tone ?? "bg-neutral text-neutral-content"]} aria-hidden="true">
                        <Show when={item().image} fallback={<span class={item().icon} />}>
                          {(src) => <img src={src()} alt="" draggable="false" />}
                        </Show>
                      </span>
                      <span class="dumb-dock-leaf-name">{item().label}</span>
                    </Dynamic>
                    <Show when={props.action(item())}>
                      {(action) => <button
    type="button"
    class="dumb-dock-leaf-action"
    title={action().label}
    aria-label={`${action().label}: ${item().label}`}
    aria-pressed={action().pressed ? "true" : "false"}
    onClick={() => action().onClick()}
  >
                          <span class={action().icon} aria-hidden="true" />
                        </button>}
                    </Show>
                  </li>}
              </For>
            </ul>
            <span class="dumb-dock-tail" aria-hidden="true" />
          </Show>
        </div>
      </Show>
    </>;
}

// ../edge-panel/dist/index.jsx
import { createSignal as createSignal22, onCleanup as onCleanup22, untrack as untrack2 } from "solid-js";
import { onCleanup as onCleanup3, createSignal as createSignal3, createEffect as createEffect2 } from "solid-js";
var EDGE2 = 8;
function createExitPoint() {
  let from;
  let last;
  const move = (e) => {
    if (last && last.clientX === e.clientX && last.clientY === e.clientY) return;
    from = last;
    last = { clientX: e.clientX, clientY: e.clientY };
  };
  return {
    /** каждое движение внутри окна */
    move,
    /** событие выхода → точка на границе; не дотянуться — место из события */
    leave(e, width, height) {
      move(e);
      const at = { clientX: e.clientX, clientY: e.clientY };
      const near = Math.min(e.clientX, e.clientY, width - e.clientX, height - e.clientY);
      const start = from;
      from = last = void 0;
      if (near <= EDGE2 || !start) return at;
      const dx = e.clientX - start.clientX;
      const dy = e.clientY - start.clientY;
      const steps = Math.min(
        dx > 0 ? (width - e.clientX) / dx : dx < 0 ? -e.clientX / dx : Infinity,
        dy > 0 ? (height - e.clientY) / dy : dy < 0 ? -e.clientY / dy : Infinity
      );
      return steps > 2 ? at : { clientX: e.clientX + dx * steps, clientY: e.clientY + dy * steps };
    }
  };
}

// src/dockCore.ts
var EASE = 110;
var GLIDE = 90;
var GRAB = 5;
var LONG = 400;
var OUT = 40;
var BACK = 20;
var LIFT = 0.15;
var SEP = 9;
function createDockEngine(o) {
  let root;
  let plate;
  let list = [];
  let track = { sizes: [], gap: 0, pad: 0 };
  let rest = [];
  let length = 0;
  let side = "bottom";
  let upright = false;
  let from;
  let brim = 0;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let seen;
  let near = false;
  let paused = false;
  let frozen;
  let now = 0;
  let goal = 0;
  let frame = 0;
  let last = 0;
  let real = 0;
  let lag = 0;
  let gone = false;
  let shown;
  const at = /* @__PURE__ */ new WeakMap();
  const measuredSize = /* @__PURE__ */ new WeakMap();
  let seeming;
  let rise = 0;
  let lift = 0;
  let top;
  let press;
  const held = () => press?.held ? press : void 0;
  const calm = () => o.animate() === false || o.animate() === void 0 && prefersReducedMotion();
  const reach = () => (o.size() + o.gap()) * 2.6;
  const along = (e) => upright ? e.clientY : e.clientX;
  const depthOf = (e) => side === "bottom" ? height - e.clientY : side === "top" ? e.clientY : side === "left" ? e.clientX : width - e.clientX;
  const awayOf = depthOf;
  const outward = () => side === "bottom" || side === "right" ? -1 : 1;
  const written = /* @__PURE__ */ new WeakMap();
  const write = (el, value) => {
    if (!el || (written.get(el) ?? "") === value) return;
    written.set(el, value);
    el.style.transform = value;
  };
  const shiftBy = (a, c) => {
    const [x, y] = upright ? [c, a] : [a, c];
    return x || y ? `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)` : "";
  };
  const wave = () => {
    if (from === void 0 || !rest.length) return void 0;
    return Math.max(rest[0], Math.min(rest[rest.length - 1], (frozen ?? real + lag) - from));
  };
  function paint() {
    const m = wave();
    const force = m === void 0 ? 0 : now;
    const mouse = m ?? 0;
    const [zoom, far, size] = [o.zoom(), reach(), o.size()];
    const shift = (x) => force ? force * spread(x - mouse, zoom, far) : 0;
    const hand = held();
    let label;
    let closest = Infinity;
    for (const [i, el] of list.entries()) {
      const x = at.get(el) ?? rest[i];
      const sep = el.dataset.dock === "sep";
      const swell = force && !sep ? force * grow(x - mouse, zoom, far) : 0;
      const up = el === top ? Math.max(swell, lift) : swell;
      write(el, shiftBy((el === hand?.el ? 0 : shift(x)) + x - rest[i], el === top ? outward() * rise : 0));
      if (sep) continue;
      write(el.children[1], up ? `scale(${(1 + up).toFixed(4)})` : "");
      write(el.children[0], up ? shiftBy(0, outward() * up * size) : "");
      const d = Math.abs(rest[i] - mouse) - track.sizes[i] / 2;
      if (d < closest) [closest, label] = [d, el.children[0]];
    }
    if (plate) {
      const slack = (length - (seeming ?? length)) / 2;
      const edges = `${(shift(0) + slack).toFixed(2)}px ${(slack - shift(length)).toFixed(2)}px`;
      if (written.get(plate) !== edges) {
        written.set(plate, edges);
        plate.style.inset = upright ? `${edges.replace(" ", " 0px ")} 0px` : `0px ${edges.split(" ")[1]} 0px ${edges.split(" ")[0]}`;
      }
    }
    const next = near && !paused && !hand && m !== void 0 && o.named() ? label : void 0;
    if (next !== shown) {
      shown?.removeAttribute("data-shown");
      next?.setAttribute("data-shown", "");
      shown = next;
    }
  }
  function glide(keep) {
    const hand = held();
    let busy = false;
    const near0 = (value, target, eps) => {
      const next = target + (value - target) * keep;
      if (Math.abs(next - target) < eps) return target;
      busy = true;
      return next;
    };
    const size = hand ? track.sizes[hand.from] + track.gap : 0;
    const goals = hand ? centersOf(track, hand.from, hand.out ? void 0 : hand.to) : rest;
    list.forEach((el, i) => {
      if (el === hand?.el) return;
      if (el.hasAttribute("data-fresh")) return;
      const target = goals[i] + (hand?.out ? size / 2 : 0);
      at.set(el, near0(at.get(el) ?? target, target, 0.3));
    });
    lift = near0(lift, hand ? LIFT : 0, 4e-3);
    seeming = near0(seeming ?? length, hand?.out ? length - size : length, 0.3);
    if (hand) rise = Math.max(0, hand.away - hand.y0);
    else if (rise) rise = near0(rise, 0, 0.5);
    if (hand && from !== void 0) {
      const own = track.sizes[hand.from];
      const x = hand.x - from + hand.grip * own * (1 + lift);
      const lo = centersOf(track, hand.from, hand.slots[0])[hand.from];
      const hi = centersOf(track, hand.from, hand.slots[hand.slots.length - 1])[hand.from];
      at.set(hand.el, hand.out ? x : Math.max(lo, Math.min(hi, x)));
    } else if (top && !busy) {
      top.removeAttribute("data-held");
      top = void 0;
    }
    return busy;
  }
  function step(time) {
    const passed = Math.max(0, Math.min(50, time - last));
    const keep = Math.exp(-passed / EASE);
    last = time;
    now = goal + (now - goal) * keep;
    if (Math.abs(goal - now) < 4e-3) now = goal;
    lag = Math.abs(lag) < 0.5 ? 0 : lag * keep;
    const busy = glide(calm() ? 0 : Math.exp(-passed / GLIDE));
    paint();
    frame = now === goal && !lag && !busy ? 0 : requestAnimationFrame(step);
  }
  function draw() {
    goal = (frozen !== void 0 || near && !paused) && !held() && o.zoom() > 1 && !calm() ? 1 : 0;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
  function locate() {
    seen?.disconnect();
    if (!root) return;
    seen = new IntersectionObserver(([entry], self) => {
      self.disconnect();
      if (!entry) return;
      const box = entry.boundingClientRect;
      from = upright ? box.top : box.left;
      brim = side === "bottom" ? height - box.top : side === "top" ? box.bottom : side === "left" ? box.right : width - box.left;
      draw();
    });
    seen.observe(root);
  }
  function layout() {
    const measured = o.measured();
    const sizes = list.map((el) => el.dataset.dock === "sep" ? SEP : measured ? measuredSize.get(el) : o.size());
    if (!rest.length && sizes.includes(void 0)) return;
    list.forEach((el, i) => el.toggleAttribute("data-fresh", sizes[i] === void 0));
    const was = rest.length ? length : void 0;
    track = { sizes: sizes.map((s) => s ?? -o.gap()), gap: o.gap(), pad: o.pad() };
    rest = centersOf(track);
    length = lengthOf(track);
    const moved = was === void 0 ? 0 : (length - was) / 2;
    if (moved && from !== void 0) from -= moved;
    list.forEach((el, i) => {
      if (sizes[i] === void 0) return;
      const old = at.get(el);
      if (old !== void 0) at.set(el, old + moved);
      else {
        at.set(el, rest[i]);
        if (was !== void 0 && !calm())
          el.animate?.([{ opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1 }], { duration: 180, easing: "ease-out" });
      }
    });
    if (moved && near) locate();
    paint();
    draw();
  }
  const measure = new ResizeObserver((entries) => {
    const fresh = [];
    for (const { target, borderBoxSize } of entries) {
      const box = borderBoxSize[0];
      if (!box) continue;
      const size = upright ? box.blockSize : box.inlineSize;
      if (measuredSize.get(target) === size) continue;
      measuredSize.set(target, size);
      fresh.push([target, size]);
    }
    if (!fresh.length || !o.measured()) return;
    layout();
    o.onMeasure?.(fresh);
  });
  function sync() {
    if (!root) return;
    const next = [...root.children].slice(1);
    const same = next.length === list.length && next.every((el) => list.includes(el));
    const turned = side !== o.side();
    side = o.side();
    upright = side === "left" || side === "right";
    if (!same || turned) letGo();
    for (const el of list) if (!next.includes(el)) measure.unobserve(el);
    for (const el of next) if (!list.includes(el)) measure.observe(el);
    list = next;
    if (turned) {
      from = void 0;
      near = false;
      rest = [];
      seeming = void 0;
      for (const el of list) at.delete(el);
    }
    layout();
  }
  function letGo(to) {
    const hand = held();
    press = void 0;
    if (!hand) return;
    restoreTextSelection();
    hand.el.removeAttribute("data-out");
    root?.removeAttribute("data-dragging");
    const x = at.get(hand.el);
    const m = wave();
    if (x !== void 0 && m !== void 0) at.set(hand.el, x - now * spread(x - m, o.zoom(), reach()));
    o.onHold(null);
    if (to !== void 0 && to !== hand.from) o.onMove(hand.from, to);
    draw();
  }
  function leave(hand) {
    hand.leaving = true;
    const done2 = () => {
      o.onRemove(hand.from);
      setTimeout(() => {
        fade?.cancel();
        if (press === hand) letGo();
      }, 500);
    };
    const fade = calm() ? void 0 : hand.el.animate?.([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.4 }], { duration: 140, easing: "ease-in", fill: "forwards" });
    if (fade) fade.onfinish = done2;
    else done2();
  }
  let long;
  let taken;
  const noLong = () => {
    clearTimeout(long?.timer);
    long = void 0;
  };
  const waitLong = (index, e) => {
    noLong();
    const el = list[index];
    const timer = window.setTimeout(() => {
      long = void 0;
      const now2 = el ? list.indexOf(el) : -1;
      if (held() || now2 < 0 || !o.onLong(now2, e)) return;
      taken = e.pointerId;
      letGo();
    }, LONG);
    long = { timer, id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onDown = (e) => {
    taken = void 0;
    const target = e.target;
    if (e.button || !e.isPrimary || press?.leaving || target.closest("[data-dock-nodrag]")) return;
    const el = target.closest("[data-dock]");
    const index = el ? list.indexOf(el) : -1;
    if (!el || index < 0) return;
    waitLong(index, e);
    const slots = o.slots(index);
    if (!slots.length) return;
    press = {
      el,
      id: e.pointerId,
      x: along(e),
      x0: along(e),
      away: awayOf(e),
      y0: awayOf(e),
      from: index,
      to: index,
      slots,
      grip: 0,
      held: false,
      out: false,
      leaving: false
    };
    locate();
  };
  function drag(e) {
    if (!press || press.leaving || e.pointerId !== press.id) return;
    if (!e.buttons) return letGo();
    press.x = along(e);
    press.away = awayOf(e);
    const own = track.sizes[press.from];
    if (!press.held) {
      if (Math.hypot(press.x - press.x0, press.away - press.y0) < GRAB || from === void 0 || !root) return;
      const m = wave();
      const x = at.get(press.el) ?? rest[press.from];
      const up = m === void 0 ? 0 : now * grow(x - m, o.zoom(), reach());
      const centre = from + x + (m === void 0 ? 0 : now * spread(x - m, o.zoom(), reach()));
      press.grip = Math.max(-0.5, Math.min(0.5, (centre - press.x0) / (own * (1 + up))));
      press.held = true;
      lift = up;
      top?.removeAttribute("data-held");
      top = press.el;
      top.setAttribute("data-held", "");
      root.setAttribute("data-dragging", "");
      suppressTextSelection();
      root.setPointerCapture?.(e.pointerId);
      o.onHold(press.from);
    }
    press.out = o.removable(press.from) && press.away - brim > (press.out ? BACK : OUT);
    press.el.toggleAttribute("data-out", press.out);
    press.to = nearestSlot(track, press.from, press.slots, press.x - from + press.grip * own);
    draw();
  }
  const swallow = (e) => {
    if (e.target.closest?.("[data-dock-nodrag]")) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const noClick = () => {
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true));
  };
  const onUp = (e) => {
    noLong();
    if (taken === e.pointerId) {
      taken = void 0;
      return noClick();
    }
    if (!press || press.leaving || e.pointerId !== press.id) return;
    if (press.held) noClick();
    if (press.held && press.out) leave(press);
    else letGo(press.to);
  };
  const onCancel = () => {
    noLong();
    taken = void 0;
    if (!press?.leaving) letGo();
  };
  const onKey = (e) => {
    if (e.key === "Escape" && held()) onCancel();
  };
  const exit = createExitPoint();
  const follow = (e) => {
    if (e.type === "pointermove") {
      if (long?.id === e.pointerId && Math.hypot(e.clientX - long.x, e.clientY - long.y) >= GRAB) noLong();
      drag(e);
    }
    if (e.pointerType !== "mouse" || o.zoom() <= 1 && !o.named()) return;
    const left = e.type === "pointerleave";
    if (!left) exit.move(e);
    const place = left ? exit.leave(e, width, height) : e;
    const deep = (o.size() + o.pad() * 2) * (near ? 3 : 2);
    const target = e.target;
    const inside = depthOf(place) < deep || !left && !!root?.contains(target) && !root.contains(target.closest("[popover]"));
    if (inside && !near) locate();
    if (inside) {
      if ((gone || !near) && now > 0) lag += real - along(place);
      real = along(place);
    }
    gone = left;
    if (!inside && !near) return;
    near = inside;
    draw();
  };
  const onResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    near = false;
    frozen = void 0;
    from = void 0;
    letGo();
    draw();
  };
  const page = document.documentElement;
  page.addEventListener("pointermove", follow, { passive: true });
  page.addEventListener("pointerleave", follow);
  page.addEventListener("pointerup", onUp);
  page.addEventListener("pointercancel", onCancel);
  document.addEventListener("keydown", onKey);
  window.addEventListener("resize", onResize);
  const noNative = (e) => e.preventDefault();
  return {
    attach(el) {
      root = el;
      plate = el.children[0];
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("dragstart", noNative);
      return () => {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("dragstart", noNative);
        if (root === el) root = void 0;
      };
    },
    sync,
    still(value) {
      if (paused === value) return;
      paused = value;
      if (value === "hold") {
        if (near) frozen = real + lag;
      } else if (frozen !== void 0) {
        if (near) lag = frozen - real;
        else [real, lag] = [frozen, 0];
        frozen = void 0;
      }
      draw();
    },
    destroy() {
      noLong();
      cancelAnimationFrame(frame);
      seen?.disconnect();
      measure.disconnect();
      if (held()) restoreTextSelection();
      page.removeEventListener("pointermove", follow);
      page.removeEventListener("pointerleave", follow);
      page.removeEventListener("pointerup", onUp);
      page.removeEventListener("pointercancel", onCancel);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    }
  };
}

// src/DumbDock.tsx
var GUESS = 140;
var MORE = "#more";
var OPENS = { bottom: "dropdown-top", top: "dropdown-bottom", left: "dropdown-right", right: "dropdown-left" };
var STYLES = `
  .dumb-dock { position: relative; display: flex; align-items: center; box-sizing: border-box; width: max-content; height: max-content; gap: var(--dumb-dock-gap); padding: var(--dumb-dock-pad); -webkit-user-select: none; user-select: none; -webkit-touch-callout: none }
  .dumb-dock:is([data-side=left], [data-side=right]) { flex-direction: column }
  .dumb-dock[data-view=labels]:is([data-side=left], [data-side=right]) { align-items: stretch }
  .dumb-dock-plate { position: absolute; inset: 0 }
  .dumb-dock-hint { margin-left: .5em; opacity: .75; font-variant-numeric: tabular-nums }
  .dumb-dock-tile { position: relative; flex: none; height: var(--dumb-dock-size); touch-action: none }
  .dumb-dock[data-view=icons] .dumb-dock-tile { width: var(--dumb-dock-size) }
  .dumb-dock-tile[data-fresh] { position: absolute; width: max-content; visibility: hidden }
  .dumb-dock-tile[data-held] { z-index: 2 }
  .dumb-dock[data-dragging], .dumb-dock[data-dragging] * { cursor: grabbing }
  .dumb-dock-body { position: relative; display: flex; align-items: center; width: 100%; height: 100%; transform-origin: bottom }
  .dumb-dock[data-side=top] .dumb-dock-body { transform-origin: top }
  .dumb-dock[data-side=left] .dumb-dock-body { transform-origin: left }
  .dumb-dock[data-side=right] .dumb-dock-body { transform-origin: right }
  .dumb-dock-face { position: relative; display: flex; align-items: center; min-width: 0; height: 100% }
  .dumb-dock[data-view=icons] .dumb-dock-face { flex-direction: column; justify-content: center; width: 100% }
  .dumb-dock[data-view=icons] .dumb-dock-face::after { content: ''; position: absolute; inset: 100% 0 auto; height: var(--dumb-dock-edge, 1rem) }
  .dumb-dock[data-view=icons][data-side=top] .dumb-dock-face::after { inset: auto 0 100% }
  .dumb-dock[data-view=icons][data-side=left] .dumb-dock-face::after { inset: 0 100% 0 auto; width: var(--dumb-dock-edge, 1rem); height: auto }
  .dumb-dock[data-view=icons][data-side=right] .dumb-dock-face::after { inset: 0 auto 0 100%; width: var(--dumb-dock-edge, 1rem); height: auto }
  .dumb-dock-label { position: absolute; z-index: 1; bottom: calc(100% + .5rem); left: 50%; translate: -50% 0; white-space: nowrap; pointer-events: none; opacity: 0; transition: opacity .15s }
  .dumb-dock[data-side=top] .dumb-dock-label { inset: calc(100% + .5rem) auto auto 50% }
  .dumb-dock[data-side=left] .dumb-dock-label { inset: 50% auto auto calc(100% + .5rem); translate: 0 -50% }
  .dumb-dock[data-side=right] .dumb-dock-label { inset: 50% calc(100% + .5rem) auto auto; translate: 0 -50% }
  .dumb-dock-label[data-shown], .dumb-dock[data-view=icons]:not([data-dragging]) .dumb-dock-tile:has(:is(.dumb-dock-face, .dumb-dock-close):focus-visible) .dumb-dock-label, .dumb-dock-tile[data-out] .dumb-dock-label { opacity: 1 }
  .dumb-dock-bye, .dumb-dock-tile[data-out] .dumb-dock-name { display: none }
  .dumb-dock-tile[data-out] .dumb-dock-bye { display: inline }
  .dumb-dock-close { opacity: 0; transition: opacity .15s }
  .dumb-dock[data-view=icons] .dumb-dock-close { position: absolute; z-index: 1; top: -4px; left: -4px; pointer-events: none }
  .dumb-dock[data-view=icons][data-close=right] .dumb-dock-close { left: auto; right: -4px }
  .dumb-dock[data-view=labels][data-close=left] .dumb-dock-close { order: -1 }
  .dumb-dock:not([data-dragging]) .dumb-dock-tile:hover .dumb-dock-close, .dumb-dock-close:focus-visible { opacity: 1; pointer-events: auto }
  .dumb-dock-dot { position: absolute; bottom: calc(var(--dumb-dock-pad) * -.5 - 2px); left: calc(50% - 2px); width: 4px; height: 4px; border-radius: 50%; background: currentColor; pointer-events: none }
  .dumb-dock[data-side=top] .dumb-dock-dot { inset: calc(var(--dumb-dock-pad) * -.5 - 2px) auto auto calc(50% - 2px) }
  .dumb-dock[data-side=left] .dumb-dock-dot { inset: calc(50% - 2px) auto auto calc(var(--dumb-dock-pad) * -.5 - 2px) }
  .dumb-dock[data-side=right] .dumb-dock-dot { inset: calc(50% - 2px) calc(var(--dumb-dock-pad) * -.5 - 2px) auto auto }
  .dumb-dock:not([data-side=left], [data-side=right]) [data-active] > .dumb-dock-dot { width: 14px; left: calc(50% - 7px) }
  .dumb-dock:is([data-side=left], [data-side=right]) [data-active] > .dumb-dock-dot { height: 14px; top: calc(50% - 7px) }
  [data-active] > .dumb-dock-dot { border-radius: 2px; background: var(--color-primary, currentColor) }
  .dumb-dock-sep { position: relative; flex: none; display: grid; place-items: center; width: ${SEP}px; height: var(--dumb-dock-size) }
  .dumb-dock-sep::before { content: ''; width: 1px; height: 70% ; background: currentColor; opacity: .35 }
  .dumb-dock:is([data-side=left], [data-side=right]) .dumb-dock-sep { width: var(--dumb-dock-size); height: ${SEP}px }
  .dumb-dock:is([data-side=left], [data-side=right]) .dumb-dock-sep::before { width: 70%; height: 1px }
  .dumb-dock[data-animate] [data-attention] .dumb-dock-face { animation: dumb-dock-hop 1.1s cubic-bezier(.3, 0, .4, 1) infinite }
  @keyframes dumb-dock-hop { 0%, 60%, 100% { translate: 0 0 } 25% { translate: var(--dumb-dock-hop, 0 -40%) } }
  .dumb-dock[data-side=top] { --dumb-dock-hop: 0 40% }
  .dumb-dock[data-side=left] { --dumb-dock-hop: 40% 0 }
  .dumb-dock[data-side=right] { --dumb-dock-hop: -40% 0 }
${FOLDER_STYLES}`;
var FOLDER_LOOK = {
  folder: "bg-base-200 text-base-content shadow-xl",
  leaf: "rounded-xl bg-linear-to-b from-white/25 to-black/10 shadow-md"
};
var LOOK = {
  icons: {
    root: "text-base-content",
    plate: "rounded-2xl border border-base-300 bg-base-100/85 shadow-lg backdrop-blur",
    tile: "",
    body: "",
    face: "cursor-pointer rounded-xl bg-linear-to-b from-white/25 to-black/10 shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-content",
    icon: "size-[62%]",
    name: "",
    label: "rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm text-base-content shadow-md",
    close: "grid size-4 cursor-pointer place-items-center rounded-full bg-base-content text-base-100 focus-visible:outline-2",
    badge: "badge badge-error badge-xs absolute -top-1 -right-1 z-1 font-semibold",
    sep: "",
    tool: "bg-base-300 text-base-content",
    ...FOLDER_LOOK
  },
  labels: {
    root: "text-base-content",
    plate: "rounded-box border border-base-300 bg-base-100/90 shadow-lg backdrop-blur",
    tile: "",
    body: "gap-1 rounded-field px-2 hover:bg-base-content/10 [[data-active]>&]:bg-primary/20 [[data-held]>&]:bg-base-100 [[data-held]>&]:shadow-lg",
    face: "cursor-pointer gap-2 rounded-sm text-sm focus-visible:outline-2 focus-visible:outline-primary",
    icon: "size-4 shrink-0",
    name: "max-w-48 truncate",
    label: "rounded-field border border-base-300 bg-base-100 px-2.5 py-1 text-sm text-base-content shadow-md",
    close: "grid size-5 cursor-pointer place-items-center rounded-full hover:bg-base-content/15 focus-visible:outline-2",
    badge: "badge badge-error badge-xs font-semibold",
    sep: "",
    tool: "",
    ...FOLDER_LOOK
  }
};
var sameItem = (a, b) => {
  const keys = /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...keys].every((key) => a[key] === b[key]);
};
var sameEntry = (a, b) => {
  if (a.kind === "tile") return b.kind === "tile" && a.group === b.group && sameItem(a.item, b.item);
  if (a.kind === "sep") return b.kind === "sep" && a.label === b.label;
  if (a.kind === "tool") return b.kind === "tool" && sameItem(a.tool, b.tool);
  return b.kind === "more";
};
var DefaultFace = (p) => <Show2
  when={p.item.href}
  fallback={<button type="button" class={p.class} aria-label={p["aria-label"]} aria-haspopup={p["aria-haspopup"]} aria-expanded={p["aria-expanded"]} title={p.title}>
        {p.children}
      </button>}
>
    {(href) => <a href={href()} class={p.class} aria-label={p["aria-label"]} aria-haspopup={p["aria-haspopup"]} aria-expanded={p["aria-expanded"]} title={p.title} draggable="false">
        {p.children}
      </a>}
  </Show2>;
function DumbDock(props) {
  injectStyle("dock", STYLES);
  const uid = createUniqueId();
  const side = () => props.side ?? "bottom";
  const upright = () => side() === "left" || side() === "right";
  const gap = () => props.gap ?? 8;
  const closable = (item) => !item.pinned && !item.fixed && !!props.onClose && item.closable !== false;
  const leaves = (item) => item.pinned ? !item.fixed && !!props.onUnpin : closable(item);
  const byGroup = createMemo2(() => new Map(props.groups.map((g) => [g.id, g])));
  const [known, setKnown] = createSignal4({});
  const extent = () => typeof window === "undefined" ? { width: Infinity, height: Infinity } : { width: window.innerWidth, height: window.innerHeight };
  const [page, setPage] = createSignal4(extent());
  const screen = () => upright() ? page().height : page().width;
  if (typeof window !== "undefined") {
    const onResize = () => {
      setPage(extent());
    };
    window.addEventListener("resize", onResize);
    onCleanup4(() => window.removeEventListener("resize", onResize));
  }
  const customMore = () => typeof props.more === "function";
  const room = () => typeof props.room === "function" ? props.room(screen()) : props.room ?? screen() - 128;
  const zoomOf = (view2) => props.zoom ?? (view2 === "icons" ? 1.85 : 1);
  const size = createMemo2(() => {
    const full = props.size ?? 48;
    const least = Math.min(props.minSize ?? full, full);
    if (least === full) return full;
    const count = props.groups.reduce((sum, g) => sum + g.items.length, 0) + (props.tools?.length ?? 0) + (customMore() ? 1 : 0);
    const cells = count + Math.max(0, zoomOf("icons") - 1) * 2.6;
    const fits = Math.floor((room() - gap() - props.groups.length * (SEP + gap())) / cells - gap());
    return Math.max(least, Math.min(full, fits));
  });
  const roomFor = (view2, more) => {
    const own = (id) => view2 === "icons" ? size() : known()[id] ?? size();
    const extra = (props.tools ?? []).reduce((sum, t) => sum + own(t.id) + gap(), 0) + (more ? own(MORE) + gap() : 0);
    const swell = Math.max(0, zoomOf(view2) - 1) * (size() + gap()) * 2.6;
    return room() - gap() - extra - swell - props.groups.length * (SEP + gap());
  };
  const fit = (view2, more) => fitGroups(
    props.groups.map((g) => ({
      items: g.items.map((i) => ({
        id: i.id,
        size: view2 === "icons" || upright() ? size() : known()[i.id] ?? GUESS,
        keep: i.fixed || i.id === props.active
      }))
    })),
    gap(),
    roomFor(view2, more)
  );
  const total = () => props.groups.reduce((sum, g) => sum + g.items.length, 0);
  const fitted = (view2) => {
    const all = fit(view2, customMore());
    return all.size === total() || customMore() || props.more === false ? all : fit(view2, true);
  };
  const view = createMemo2(() => {
    if (props.view !== "auto") return props.view ?? "icons";
    return fitted("labels").size === total() ? "labels" : "icons";
  });
  const visible = createMemo2(() => fitted(view()), {
    equals: (a, b) => a.size === b.size && [...a].every((id) => b.has(id))
  });
  const hidden = createMemo2(() => props.groups.flatMap((g) => g.items.filter((i) => !visible().has(i.id))), {
    equals: (a, b) => a.length === b.length && a.every((item, i) => sameItem(item, b[i]))
  });
  const entries = createMemo2((prev) => {
    const out = [];
    const line = (id, label) => {
      if (out.length) out.push({ kind: "sep", id: `#sep:${id}`, label });
    };
    for (const g of props.groups) {
      const items = g.items.filter((i) => visible().has(i.id));
      if (!items.length && !g.accepts) continue;
      line(g.id, g.label);
      for (const item of items) out.push({ kind: "tile", id: item.id, item, group: g.id });
    }
    const more = customMore() || props.more !== false && hidden().length > 0;
    const tools = props.tools ?? [];
    if (more || tools.length) line("tools");
    if (more) out.push({ kind: "more", id: MORE });
    for (const tool of tools) out.push({ kind: "tool", id: tool.id, tool });
    if (!prev) return out;
    const old = new Map(prev.map((e) => [e.id, e]));
    const next = out.map((e) => {
      const was = old.get(e.id);
      return was && sameEntry(was, e) ? was : e;
    });
    return next.length === prev.length && next.every((e, i) => e === prev[i]) ? prev : next;
  });
  const slots = (index) => untrack3(() => {
    const list = entries();
    const e = list[index];
    if (e?.kind !== "tile") return [];
    const seq = list.map((x) => x.kind === "tile" ? { group: x.group, fixed: x.item.fixed } : { group: null });
    const end = list.findIndex((x) => x.kind === "more" || x.kind === "tool");
    const limit = end < 0 ? list.length - 1 : end - 2;
    const into = (id) => {
      if (!props.onMove) return false;
      const g = byGroup().get(id);
      if (id === e.group) return g?.sortable !== false;
      return g?.accepts === true || Array.isArray(g?.accepts) && g.accepts.includes(e.group);
    };
    const found = slotsFor(seq, index, into, props.groups.map((g) => g.id)).filter((k) => k === index || k <= limit);
    return found.length > 1 || leaves(e.item) ? found : [];
  });
  const move = (from, to) => {
    const list = entries();
    const e = list[from];
    if (e?.kind !== "tile") return;
    const rest = list.filter((_, i) => i !== from);
    const before = rest[to - 1];
    const after = rest[to];
    const own = (x) => x?.kind === "tile" ? x.group : void 0;
    const sepOf = (x) => x?.kind === "sep" ? x.id.slice(5) : void 0;
    const target = own(before) ?? own(after) ?? (byGroup().has(sepOf(before) ?? "") ? sepOf(before) : props.groups.find((g) => g.accepts && !g.items.length)?.id) ?? e.group;
    const order = (byGroup().get(target)?.items ?? []).map((i) => i.id).filter((id) => id !== e.id);
    const at = before?.kind === "tile" && before.group === target ? order.indexOf(before.id) + 1 : after?.kind === "tile" && after.group === target ? order.indexOf(after.id) : order.length;
    order.splice(at, 0, e.id);
    props.onMove?.({ id: e.id, from: e.group, to: target, order });
  };
  const close = (index) => {
    const e = entries()[index];
    if (e?.kind !== "tile" || !leaves(e.item)) return;
    if (e.item.pinned) props.onUnpin?.(e.item);
    else props.onClose?.(e.item);
  };
  const [listOpen, setListOpen] = createSignal4(false);
  const [folder, setFolder] = createSignal4(null);
  let opened = null;
  const onFolder = (id, open) => {
    if (open ? opened === id : opened !== id) return;
    opened = open ? id : null;
    setFolder(opened);
    props.onFolder?.(opened);
  };
  const expanded = (id) => folder() === id ? "true" : "false";
  const folders = /* @__PURE__ */ new Map();
  const engine = typeof window === "undefined" ? void 0 : createDockEngine({
    side: () => untrack3(side),
    size: () => untrack3(size),
    gap: () => untrack3(gap),
    pad: () => untrack3(gap),
    zoom: () => untrack3(() => zoomOf(view())),
    measured: () => untrack3(() => view() === "labels" && !upright()),
    named: () => untrack3(() => view() === "icons"),
    animate: () => untrack3(() => props.animate),
    slots,
    removable: (i) => untrack3(() => {
      const e = entries()[i];
      return e?.kind === "tile" && leaves(e.item);
    }),
    onLong: (i, event) => untrack3(() => {
      const e = entries()[i];
      if (e?.kind !== "tile") return false;
      if (props.onLongPress?.(e.item, event) === true) return true;
      if (!e.item.items?.length) return false;
      folders.get(e.id)?.();
      return true;
    }),
    onHold: (i) => props.onDrag?.(i === null ? null : entries()[i]?.id ?? null),
    onMove: move,
    onRemove: close,
    onMeasure: (fresh) => {
      setKnown((was) => ({ ...was, ...Object.fromEntries(fresh.map(([el, px]) => [el.dataset.id ?? "", px])) }));
    }
  });
  onCleanup4(() => engine?.destroy());
  const root = refCleanup((el) => engine?.attach(el));
  createEffect3(
    () => [entries().map((e) => e.id), view(), side(), size(), gap(), zoomOf(view())],
    () => {
      engine?.sync();
    }
  );
  createEffect3(
    () => folder() !== null ? "hold" : listOpen() || (props.still ?? false),
    (value) => {
      engine?.still(value);
    }
  );
  const cls = (part) => props.classes?.[part] ?? LOOK[view()][part];
  const animated = () => shouldAnimate(props.animate);
  const hintOf = (item) => item.hint ?? (item.items?.length ? String(item.items.length) : void 0);
  const title = (item) => [item.label, hintOf(item)].filter(Boolean).join(" \xB7 ");
  const onKey = (index, e) => {
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      return close(index);
    }
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!e.altKey || !step) return;
    e.preventDefault();
    const places = slots(index);
    const to = places[places.indexOf(index) + step];
    if (to === void 0) return;
    move(index, to);
    const own = e.currentTarget;
    const focused = document.activeElement;
    requestAnimationFrame(() => {
      if (focused && own.contains(focused)) focused.focus();
    });
  };
  const Tip = (p) => <span class={["dumb-dock-label", cls("label")]} aria-hidden="true">
      <span class="dumb-dock-name">
        {p.label}
        <Show2 when={p.hint}>
          <span class="dumb-dock-hint">{p.hint}</span>
        </Show2>
      </span>
      <span class="dumb-dock-bye">{p.pinned ? props.labels?.unpin ?? "\u041E\u0442\u043A\u0440\u0435\u043F\u0438\u0442\u044C" : props.labels?.close ?? "\u0417\u0430\u043A\u0440\u044B\u0442\u044C"}</span>
    </span>;
  const Body = (p) => <DockBody
    id={p.id}
    title={p.title}
    side={side()}
    class={p.class}
    items={p.items}
    stack={p.stack}
    shown={folder() === p.id}
    folders={folders}
    onToggle={(open) => onFolder(p.id, open)}
    onOpen={(item, e) => props.onOpen?.(item, e)}
    action={(item) => props.leafAction?.(item)}
    face={props.face ?? DefaultFace}
    classes={{ folder: cls("folder"), leaf: cls("leaf") }}
  >
      {p.children}
    </DockBody>;
  const Tile = (p) => {
    const active = () => p.item.id === props.active;
    return <div
      class={["dumb-dock-tile group", cls("tile")]}
      data-dock="tile"
      data-id={p.item.id}
      data-active={active() ? "" : void 0}
      data-pinned={p.item.pinned ? "" : void 0}
      data-attention={p.item.attention ? "" : void 0}
      aria-current={active() ? "page" : void 0}
      onClick={(e) => {
        if (!p.item.items?.length && !e.target.closest("[data-dock-nodrag]")) props.onOpen?.(p.item, e);
      }}
      onAuxClick={(e) => {
        if (e.button !== 1) return;
        e.preventDefault();
        close(p.index);
      }}
      onContextMenu={(e) => props.onContextMenu?.(p.item, e)}
      onKeyDown={(e) => onKey(p.index, e)}
    >
        <Tip label={p.item.label} hint={hintOf(p.item)} pinned={p.item.pinned} />
        <Body id={p.item.id} title={p.item.label} class={cls("body")} items={p.item.items} stack={view() === "icons"}>
          <Dynamic2
      component={props.face ?? DefaultFace}
      item={p.item}
      view={view()}
      class={`dumb-dock-face ${cls("face")} ${view() === "icons" ? p.item.tone ?? "bg-neutral text-neutral-content" : ""}`}
      aria-label={title(p.item)}
      aria-haspopup={p.item.items?.length ? "dialog" : void 0}
      aria-expanded={p.item.items?.length ? expanded(p.item.id) : void 0}
      title={view() === "labels" ? title(p.item) : void 0}
    >
            <Show2
      when={p.item.image}
      fallback={<Show2 when={p.item.icon}><span class={[cls("icon"), p.item.icon, { "scale-80": view() === "icons" && !!p.item.caption }]} aria-hidden="true" /></Show2>}
    >
              {(src) => <img src={src()} alt="" class={cls("icon")} draggable="false" />}
            </Show2>
            <Show2 when={view() === "labels"} fallback={<Show2 when={p.item.caption}><span class="text-[10px] leading-none font-semibold tabular-nums">{p.item.caption}</span></Show2>}>
              {
      /* Без значка сжимать не до чего */
    }
              <Show2 when={!props.compactPinned || !p.item.pinned || !(p.item.icon || p.item.image)} fallback={p.item.caption}>
                <span class={cls("name")}>{p.item.label}</span>
              </Show2>
            </Show2>
            <Show2 when={p.item.badge !== void 0 && p.item.badge !== ""}>
              <span class={cls("badge")}>{p.item.badge}</span>
            </Show2>
          </Dynamic2>
          <Show2 when={closable(p.item)}>
            <button
      type="button"
      class={["dumb-dock-close", cls("close")]}
      data-dock-nodrag=""
      title={props.labels?.close ?? "\u0417\u0430\u043A\u0440\u044B\u0442\u044C"}
      aria-label={`${props.labels?.close ?? "\u0417\u0430\u043A\u0440\u044B\u0442\u044C"}: ${p.item.label}`}
      onClick={() => close(p.index)}
    >
              <svg viewBox="0 0 10 10" class="size-2.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
                <path d="M2 2l6 6M8 2l-6 6" />
              </svg>
            </button>
          </Show2>
        </Body>
        <Show2 when={p.item.open ?? active()}>
          <span class="dumb-dock-dot" aria-hidden="true" />
        </Show2>
      </div>;
  };
  const Fixed = (p) => <div class={["dumb-dock-tile group", cls("tile")]} data-dock="tool" data-id={p.id}>
      <Tip label={p.label} />
      <Body id={p.id} title={p.label} items={p.items}>{p.children}</Body>
    </div>;
  const toolFace = () => `dumb-dock-face ${cls("face")} ${cls("tool")} ${view() === "labels" ? "px-2" : ""}`;
  const MoreFolder = () => <button type="button" class={toolFace()} aria-label={`${props.labels?.more ?? "\u0415\u0449\u0451"}: ${hidden().length}`} aria-haspopup="dialog" aria-expanded={expanded(MORE)}>
      <span class="text-sm font-semibold tabular-nums">+{hidden().length}</span>
    </button>;
  const More = () => <>
      <button
    type="button"
    class={toolFace()}
    popovertarget={`dock-${uid}`}
    style={{ "anchor-name": `--dock-${uid}` }}
    aria-label={`${props.labels?.more ?? "\u0415\u0449\u0451"}: ${hidden().length}`}
  >
        <span class="text-sm font-semibold tabular-nums">+{hidden().length}</span>
      </button>
      <ul
    id={`dock-${uid}`}
    popover
    class={`dropdown ${OPENS[side()]} dropdown-center max-h-[60vh] w-64 overflow-y-auto rounded-box border border-base-300 bg-base-100 p-1 text-base-content shadow-lg`}
    style={{ "position-anchor": `--dock-${uid}` }}
    onToggle={(e) => {
      setListOpen(e.newState === "open");
    }}
    onClick={(e) => e.currentTarget.hidePopover?.()}
  >
        <For2 each={hidden()} keyed={(i) => i.id}>
          {(item) => <li onClick={(e) => props.onOpen?.(item(), e)}>
              <Dynamic2 component={props.face ?? DefaultFace} item={item()} view="labels" class="flex w-full cursor-pointer items-center gap-2 rounded-field px-3 py-2 text-left text-sm hover:bg-base-content/10 focus-visible:outline-2 focus-visible:outline-primary" aria-label={title(item())}>
                <Show2 when={item().icon}>
                  <span class={["size-4 shrink-0", item().icon]} aria-hidden="true" />
                </Show2>
                <span class="truncate">{item().label}</span>
              </Dynamic2>
            </li>}
        </For2>
      </ul>
    </>;
  return <div
    ref={root}
    role="toolbar"
    aria-label={props["aria-label"]}
    aria-orientation={upright() ? "vertical" : "horizontal"}
    class={["dumb-dock", cls("root"), props.class]}
    style={{ "--dumb-dock-size": `${size()}px`, "--dumb-dock-gap": `${gap()}px`, "--dumb-dock-pad": `${gap()}px` }}
    data-side={side()}
    data-view={view()}
    data-close={resolveCloseSide(props.closeSide)}
    data-animate={animated() ? "" : void 0}
  >
      <div class={["dumb-dock-plate", cls("plate")]} aria-hidden="true" />
      <For2 each={entries()} keyed={(e) => e.id}>
        {(entry, index) => {
    const is = (kind) => entry().kind === kind;
    const tool = () => entry().tool;
    return <>
              <Show2 when={is("tile")}>
                <Tile item={entry().item} index={index()} />
              </Show2>
              <Show2 when={is("sep")}>
                <div
      class={["dumb-dock-sep", cls("sep")]}
      data-dock="sep"
      role="separator"
      aria-label={entry().label}
    />
              </Show2>
              <Show2 when={is("more")}>
                <Fixed id={MORE} label={props.moreLabel ?? `${props.labels?.more ?? "\u0415\u0449\u0451"}: ${hidden().length}`} items={props.more === "folder" ? hidden() : void 0}>
                  {typeof props.more === "function" ? props.more(hidden) : props.more === "folder" ? <MoreFolder /> : <More />}
                </Fixed>
              </Show2>
              <Show2 when={is("tool")}>
                <Fixed id={entry().id} label={tool().label}>
                  <Show2 when={!tool().render} fallback={untrack3(() => tool().render?.())}>
                    <button
      type="button"
      class={toolFace()}
      aria-label={tool().label}
      title={tool().label}
      aria-pressed={tool().pressed === void 0 ? void 0 : tool().pressed ? "true" : "false"}
      onClick={() => tool().onClick?.()}
    >
                      <span class={[cls("icon"), tool().icon]} aria-hidden="true" />
                    </button>
                  </Show2>
                </Fixed>
              </Show2>
            </>;
  }}
      </For2>
    </div>;
}
export {
  DumbDock,
  centersOf,
  createDockEngine,
  fitGroups,
  grow,
  lengthOf,
  nearestSlot,
  slotsFor,
  spread
};
