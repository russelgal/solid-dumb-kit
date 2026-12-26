// src/DumbEdgePanel.tsx
import { createSignal as createSignal2, onCleanup as onCleanup2, untrack } from "solid-js";

// ../shared/dist/index.js
import { onCleanup, createSignal, createEffect } from "solid-js";
function prefersReducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function shouldAnimate(explicit) {
  if (explicit !== void 0) return explicit;
  return !prefersReducedMotion();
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

// src/edgeCore.ts
var DEEP = 96;
var SHOW_DELAY = 120;
var HIDE_DELAY = 450;
var EDGE = 8;
var SCROLL_STEP = 12;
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
      if (near <= EDGE || !start) return at;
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
var noHover = () => typeof matchMedia === "function" ? matchMedia("(hover: none)") : void 0;
var startsShown = () => !!noHover()?.matches;
function createEdgeWatch(opts) {
  let root;
  const touch = noHover();
  let shown = startsShown();
  let arming;
  let hiding;
  let depth = Infinity;
  let keyboard = false;
  let tabbed = false;
  let width = window.innerWidth;
  let height = window.innerHeight;
  const exit = createExitPoint();
  const depthOf = (e) => {
    const side = opts.side();
    if (side === "top") return e.clientY;
    if (side === "left") return e.clientX;
    return side === "right" ? width - e.clientX : height - e.clientY;
  };
  const deep = () => opts.deep?.() ?? DEEP;
  const inUse = () => keyboard || !!opts.busy?.() || // открытое внутри панели живёт в top layer и может стоять далеко от неё
  !!root?.querySelector(":popover-open");
  const held = () => inUse() || depth < deep() || !!root?.matches(":hover");
  function hide() {
    if (!shown) return;
    shown = false;
    opts.onChange(false);
  }
  function watch() {
    clearTimeout(hiding);
    if (touch?.matches) return;
    hiding = setTimeout(() => {
      if (held()) return watch();
      hide();
    }, opts.hideDelay?.() ?? HIDE_DELAY);
  }
  function show() {
    disarm();
    if (!shown) {
      shown = true;
      opts.onChange(true);
    }
    watch();
  }
  function disarm() {
    clearTimeout(arming);
    arming = void 0;
  }
  let scroller = null;
  let turn = 0;
  const onScroll = (e) => {
    if (!touch?.matches) return;
    const el = e.target === document ? document.scrollingElement : e.target;
    if (!el || root?.contains(el)) return;
    const top = el.scrollTop;
    if (scroller !== e.target) {
      scroller = e.target;
      turn = top;
      return;
    }
    if (top <= 0) {
      turn = 0;
      return show();
    }
    turn = shown ? Math.min(turn, top) : Math.max(turn, top);
    if (shown && top - turn >= SCROLL_STEP) {
      turn = top;
      if (!inUse()) hide();
    } else if (!shown && turn - top >= SCROLL_STEP) {
      turn = top;
      show();
    }
  };
  const onHover = () => show();
  const onMouse = (e) => {
    if (touch?.matches) return;
    const left = e.type === "mouseleave";
    if (!left) exit.move(e);
    depth = depthOf(left ? exit.leave(e, width, height) : e);
    if (shown || e.buttons) return;
    if (depth > EDGE) return disarm();
    arming ??= setTimeout(show, opts.showDelay?.() ?? SHOW_DELAY);
  };
  const onResize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
  };
  const onKey = (e) => {
    tabbed = e.key === "Tab";
  };
  const onPointer = () => {
    tabbed = false;
  };
  const onFocus = () => {
    if (!tabbed) return;
    keyboard = true;
    show();
  };
  const onBlur = () => {
    keyboard = false;
  };
  const page = document.documentElement;
  page.addEventListener("mousemove", onMouse, { passive: true });
  page.addEventListener("mouseleave", onMouse);
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
  touch?.addEventListener?.("change", onHover);
  window.addEventListener("resize", onResize);
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("pointerdown", onPointer, true);
  return {
    attach(el) {
      root = el;
      el.addEventListener("focusin", onFocus);
      el.addEventListener("focusout", onBlur);
      return () => {
        el.removeEventListener("focusin", onFocus);
        el.removeEventListener("focusout", onBlur);
        if (root === el) root = void 0;
        keyboard = false;
      };
    },
    show,
    destroy() {
      disarm();
      clearTimeout(hiding);
      page.removeEventListener("mousemove", onMouse);
      page.removeEventListener("mouseleave", onMouse);
      document.removeEventListener("scroll", onScroll, true);
      touch?.removeEventListener?.("change", onHover);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("pointerdown", onPointer, true);
    }
  };
}

// src/DumbEdgePanel.tsx
var STYLES = `
@layer theme, base, components, utilities;
@layer components {
  :where(.dumb-edge) { position: fixed; z-index: 40 }
  :where(.dumb-edge[data-side=top]) { inset: 0 0 auto }
  :where(.dumb-edge[data-side=bottom]) { inset: auto 0 0 }
  :where(.dumb-edge[data-side=left]) { inset: 0 auto 0 0 }
  :where(.dumb-edge[data-side=right]) { inset: 0 0 0 auto }
  .dumb-edge[data-animate] { transition: transform var(--dumb-edge-show, 260ms) cubic-bezier(.16, 1, .3, 1) }
  .dumb-edge[data-animate][data-away] { transition: transform var(--dumb-edge-hide, 390ms) cubic-bezier(.4, 0, .2, 1) }
  .dumb-edge[data-away][data-side=top] { transform: translateY(calc(-100% - var(--dumb-edge-away, 3.5rem))) }
  .dumb-edge[data-away][data-side=bottom] { transform: translateY(calc(100% + var(--dumb-edge-away, 3.5rem))) }
  .dumb-edge[data-away][data-side=left] { transform: translateX(calc(-100% - var(--dumb-edge-away, 3.5rem))) }
  .dumb-edge[data-away][data-side=right] { transform: translateX(calc(100% + var(--dumb-edge-away, 3.5rem))) }
}
`;
var ms = (value) => value === void 0 ? void 0 : `${value}ms`;
function DumbEdgePanel(props) {
  injectStyle("edge-panel", STYLES);
  const side = () => props.side ?? "bottom";
  const [out, setOut] = createSignal2(startsShown());
  const pinned = () => props.pinned === true;
  const shown = () => pinned() || out();
  const watch = typeof window === "undefined" ? void 0 : createEdgeWatch({
    side: () => untrack(side),
    busy: () => untrack(() => !!props.busy?.()),
    deep: () => untrack(() => props.deep),
    showDelay: () => untrack(() => props.showDelay),
    hideDelay: () => untrack(() => props.hideDelay),
    onChange: (value) => {
      setOut(value);
      if (!untrack(pinned)) props.onToggle?.(value);
    }
  });
  onCleanup2(() => watch?.destroy());
  const root = refCleanup((el) => watch?.attach(el));
  const toggle = () => {
    if (pinned()) watch?.show();
    props.onPinnedChange?.(!pinned());
  };
  const api = { shown, pinned, toggle };
  const label = () => pinned() ? props.labels?.unpin ?? "\u0421\u043A\u0440\u044B\u0432\u0430\u0442\u044C, \u043F\u043E\u043A\u0430 \u043D\u0435 \u043D\u0443\u0436\u043D\u0430" : props.labels?.pin ?? "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C";
  const icon = () => pinned() ? props.icons?.unpin : props.icons?.pin;
  const content = () => typeof props.children === "function" ? props.children(api) : props.children;
  return <div
    ref={root}
    role={props.role}
    aria-label={props["aria-label"]}
    class={["dumb-edge", props.class]}
    style={{ "--dumb-edge-show": ms(props.showDuration), "--dumb-edge-hide": ms(props.hideDuration), ...props.style }}
    data-side={side()}
    data-pinned={pinned() ? "" : void 0}
    data-away={shown() ? void 0 : ""}
    data-animate={shouldAnimate(props.animate) ? "" : void 0}
  >
      {content()}
      {props.onPinnedChange ? <button
    type="button"
    class="dumb-edge-pin btn btn-ghost btn-sm btn-square"
    aria-pressed={pinned() ? "true" : "false"}
    aria-label={label()}
    title={label()}
    onClick={toggle}
  >
          {icon() ? <span class={["size-4", icon()]} aria-hidden="true" /> : <span aria-hidden="true">{pinned() ? "\u{1F4CD}" : "\u{1F4CC}"}</span>}
        </button> : null}
    </div>;
}
export {
  DumbEdgePanel,
  createEdgeWatch,
  createExitPoint
};
