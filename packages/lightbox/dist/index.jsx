// src/DumbLightbox.tsx
import { createEffect as createEffect2, createMemo, createSignal as createSignal2, For, onCleanup as onCleanup2, Show, untrack } from "solid-js";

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

// src/DumbLightbox.tsx
var FIT_W = 0.92;
var FIT_H = 0.8;
var AHEAD = 2;
var STYLES = `
  /* \u0422\u043E\u043B\u044C\u043A\u043E \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u0438 \u043C\u0435\u0445\u0430\u043D\u0438\u043A\u0430 \u0436\u0435\u0441\u0442\u0430. \u0412\u0441\u0451, \u0447\u0442\u043E \u0432\u0438\u0434\u043D\u043E \u2014 \u043A\u043D\u043E\u043F\u043A\u0438, \u0437\u043D\u0430\u0447\u043A\u0438,
     \u043A\u0440\u0443\u0442\u0438\u043B\u043A\u0430 \u2014 daisyUI-\u043A\u043B\u0430\u0441\u0441\u0430\u043C\u0438 \u0432 \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u0435; \u043D\u0430\u0434 \u0442\u0451\u043C\u043D\u043E\u0439 \u0441\u0446\u0435\u043D\u043E\u0439 \u043E\u043D\u0438 \u0438\u0434\u0443\u0442 \u0432
     btn-neutral, \u0447\u0442\u043E\u0431\u044B \u0447\u0438\u0442\u0430\u0442\u044C\u0441\u044F \u043D\u0430 \u043B\u044E\u0431\u043E\u0439 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0435. */
  .dumb-lightbox { border: 0; padding: 0; max-width: 100vw; max-height: 100vh;
                   width: 100vw; height: 100vh; background: transparent; overflow: hidden }

  /* \u043D\u0435 \u043F\u043B\u043E\u0441\u043A\u0430\u044F \u0437\u0430\u043B\u0438\u0432\u043A\u0430, \u0430 \u0432\u0438\u043D\u044C\u0435\u0442\u043A\u0430: \u043A\u0440\u0430\u0439 \u0442\u0435\u043C\u043D\u0435\u0435 \u0446\u0435\u043D\u0442\u0440\u0430, \u0438 \u043A\u0430\u0434\u0440 \u0441\u0430\u043C \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442
     \u043D\u0430 \u0441\u0435\u0431\u044F \u0432\u0437\u0433\u043B\u044F\u0434 */
  .dumb-lightbox::backdrop { background:
    radial-gradient(120% 90% at 50% 42%, rgb(12 12 14 / .88), rgb(0 0 0 / .97)) }

  /* \u043B\u0435\u043D\u0442\u0430 \u043A\u0430\u0434\u0440\u043E\u0432: \u043B\u0438\u0441\u0442\u0430\u043D\u0438\u0435 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u043D\u0430 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0435 \u2014 \u0441\u043D\u0430\u043F, \u0438\u043D\u0435\u0440\u0446\u0438\u044F, \u0434\u043E\u0432\u043E\u0434\u043A\u0430.
     touch-action: pan-x \u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u043F\u0430\u043B\u044C\u0446\u0443 \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u0445\u043E\u0434 \u0438 \u0437\u0430\u0431\u0438\u0440\u0430\u0435\u0442 \u0443
     \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0430 \u0449\u0438\u043F\u043E\u043A: \u043C\u0430\u0441\u0448\u0442\u0430\u0431 \u043D\u0430\u0448. */
  .dumb-lightbox-stage { position: absolute; inset: 0; display: flex;
                         overflow-x: auto; overflow-y: hidden; cursor: grab;
                         scroll-snap-type: x mandatory; overscroll-behavior: contain;
                         scrollbar-width: none; touch-action: pan-x }
  .dumb-lightbox-stage::-webkit-scrollbar { display: none }
  .dumb-lightbox-stage[data-drag="1"] { cursor: grabbing }
  /* \u041F\u043E\u043A\u0430 \u043B\u0435\u043D\u0442\u0443 \u0442\u044F\u043D\u0443\u0442 \u043C\u044B\u0448\u044C\u044E, \u0441\u043D\u0430\u043F \u0441\u043D\u044F\u0442. \u0421 mandatory \u0431\u0440\u0430\u0443\u0437\u0435\u0440 \u043F\u0440\u0438\u0442\u044F\u0433\u0438\u0432\u0430\u0435\u0442 \u043E\u0431\u0440\u0430\u0442\u043D\u043E
     \u041A\u0410\u0416\u0414\u0423\u042E \u0437\u0430\u043F\u0438\u0441\u044C scrollLeft, \u0438 \u043F\u0440\u043E\u0442\u044F\u0436\u043A\u0430 \u0437\u0430\u043B\u0438\u043F\u0430\u0435\u0442 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435 \u0432\u043C\u0435\u0441\u0442\u043E \u0442\u043E\u0433\u043E, \u0447\u0442\u043E\u0431\u044B
     \u0438\u0434\u0442\u0438 \u0437\u0430 \u043A\u0443\u0440\u0441\u043E\u0440\u043E\u043C. \u0412\u043E\u0437\u0432\u0440\u0430\u0449\u0430\u0435\u043C \u0441\u043D\u0430\u043F, \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u043E\u0433\u0434\u0430 \u043B\u0435\u043D\u0442\u0430 \u0434\u043E\u0435\u0445\u0430\u043B\u0430. */
  .dumb-lightbox-stage[data-free="1"] { scroll-snap-type: none }
  /* \u0443\u0432\u0435\u043B\u0438\u0447\u0435\u043D\u043D\u044B\u0439 \u043A\u0430\u0434\u0440 \u043B\u0438\u0441\u0442\u0430\u0442\u044C \u043D\u0435\u043B\u044C\u0437\u044F: \u0442\u043E\u0442 \u0436\u0435 \u0436\u0435\u0441\u0442 \u0442\u0435\u043F\u0435\u0440\u044C \u0432\u043E\u0437\u0438\u0442 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 */
  .dumb-lightbox-stage[data-zoomed="1"] { overflow: hidden; touch-action: none;
                                          scroll-snap-type: none }

  .dumb-lightbox-slide { flex: none; width: 100%; height: 100%; display: grid;
                         place-items: center; scroll-snap-align: center;
                         scroll-snap-stop: always }

  /* \u043E\u0431\u0435 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 \u2014 \u043F\u0440\u0435\u0432\u044C\u044E \u0438 \u0431\u043E\u043B\u044C\u0448\u0430\u044F \u2014 \u0432 \u043E\u0434\u043D\u043E\u0439 \u044F\u0447\u0435\u0439\u043A\u0435 \u0433\u0440\u0438\u0434\u0430, \u0434\u0440\u0443\u0433 \u043F\u043E\u0432\u0435\u0440\u0445 \u0434\u0440\u0443\u0433\u0430 */
  .dumb-lightbox-img { grid-area: 1 / 1; max-width: ${FIT_W * 100}vw; max-height: ${FIT_H * 100}vh;
                       display: block; will-change: transform;
                       user-select: none; -webkit-user-drag: none }
  .dumb-lightbox-img[data-role="preview"] { filter: blur(12px); transform: scale(1.02) }
  .dumb-lightbox[data-animate="1"] .dumb-lightbox-img { transition: transform .12s ease-out }
  .dumb-lightbox[data-drag="1"] .dumb-lightbox-img { transition: none }

  /* \u043F\u0430\u043D\u0435\u043B\u0438 \u043F\u043E\u0432\u0435\u0440\u0445 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438: \u043F\u043E\u0434\u043B\u043E\u0436\u043A\u0430-\u0433\u0440\u0430\u0434\u0438\u0435\u043D\u0442, \u0447\u0442\u043E\u0431\u044B \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u0447\u0438\u0442\u0430\u043B\u0438\u0441\u044C */
  .dumb-lightbox-bar { position: absolute; left: 0; right: 0 }
  .dumb-lightbox-bar[data-at="top"] { top: 0;
    background: linear-gradient(rgb(0 0 0 / .62), transparent) }
  .dumb-lightbox-bar[data-at="bottom"] { bottom: 0;
    background: linear-gradient(transparent, rgb(0 0 0 / .62)) }
  .dumb-lightbox-nav { position: absolute; top: 50%; transform: translateY(-50%) }
  .dumb-lightbox-nav[data-side="prev"] { left: 12px }
  .dumb-lightbox-nav[data-side="next"] { right: 12px }

  /* \u043F\u043E\u043A\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 \u0442\u0430\u0449\u0430\u0442 \u0438\u043B\u0438 \u0449\u0438\u043F\u043B\u044E\u0442, \u0445\u0440\u043E\u043C \u0443\u0445\u043E\u0434\u0438\u0442 \u0441 \u0434\u043E\u0440\u043E\u0433\u0438: \u0441\u043C\u043E\u0442\u0440\u044F\u0442 \u043A\u0430\u0434\u0440, \u0430 \u043D\u0435
     \u043E\u0440\u0433\u0430\u043D\u044B \u0443\u043F\u0440\u0430\u0432\u043B\u0435\u043D\u0438\u044F */
  .dumb-lightbox-chrome { transition: opacity .15s ease-out }
  .dumb-lightbox[data-drag="1"] .dumb-lightbox-chrome { opacity: 0; pointer-events: none }

  /* \u043F\u043E\u043B\u043E\u0441\u0430 \u043C\u0438\u043D\u0438\u0430\u0442\u044E\u0440: \u0432\u0438\u0434\u043D\u043E, \u0447\u0442\u043E \u0440\u044F\u0434\u043E\u043C, \u0438 \u043C\u043E\u0436\u043D\u043E \u043F\u0440\u044B\u0433\u043D\u0443\u0442\u044C \u043C\u0438\u043C\u043E \u043B\u0438\u0441\u0442\u0430\u043D\u0438\u044F */
  .dumb-lightbox-strip { position: absolute; left: 0; right: 0; bottom: 0;
                         display: flex; gap: 6px; padding: 10px 12px; overflow-x: auto;
                         scrollbar-width: none; background: rgb(0 0 0 / .55) }
  .dumb-lightbox-strip::-webkit-scrollbar { display: none }
  .dumb-lightbox-thumb { flex: none; height: 56px; border-radius: 6px; overflow: hidden;
                         opacity: .55; transition: opacity .15s ease-out }
  .dumb-lightbox-thumb[data-active="1"], .dumb-lightbox-thumb:hover { opacity: 1 }
  .dumb-lightbox-thumb img { height: 100%; width: auto; display: block; pointer-events: none }

  .dumb-lightbox-wait { grid-area: 1 / 1; display: grid; place-items: center;
                        pointer-events: none }

  .dumb-lightbox[data-animate="1"] { animation: dumb-lightbox-in .16s ease-out }
  @keyframes dumb-lightbox-in { from { opacity: 0; transform: scale(.985) } }
`;
function Slide(props) {
  const [ready, setReady] = createSignal2(false);
  const done2 = (el) => {
    props.onSize(el);
    setReady(true);
  };
  return <div
    class="dumb-lightbox-slide"
    data-i={props.index}
    data-active={props.active ? "1" : void 0}
    ref={props.observe}
  >
      <Show when={props.load}>
        <Show when={!ready() && props.item.preview}>
          {(src) => <img class="dumb-lightbox-img" data-role="preview" src={src()} alt="" aria-hidden="true" draggable="false" />}
        </Show>

        <img
    class="dumb-lightbox-img"
    src={props.item.url}
    alt={props.item.title ?? ""}
    draggable="false"
    style={{
      transform: props.transform,
      opacity: ready() || !props.item.preview ? void 0 : "0"
    }}
    ref={(el) => el.complete && el.naturalWidth && done2(el)}
    onLoad={(ev) => done2(ev.currentTarget)}
    onDblClick={props.onZoom}
  />

        <Show when={!ready()}>
          <div class="dumb-lightbox-wait">
            <span class="loading loading-spinner loading-lg text-white" />
          </div>
        </Show>
      </Show>
    </div>;
}
function DumbLightbox(props) {
  injectStyle("lightbox", STYLES);
  let dialog;
  let stage;
  let strip;
  const [zoom, setZoom] = createSignal2(1);
  const [pan, setPan] = createSignal2({ x: 0, y: 0 });
  const [busy, setBusy] = createSignal2(false);
  const [free, setFree] = createSignal2(false);
  const [dims, setDims] = createSignal2({});
  const at = () => props.index();
  const item = createMemo(() => {
    const i = at();
    return i === null ? null : props.items[i] ?? null;
  });
  const reset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  const close = () => {
    reset();
    props.onIndexChange(null);
  };
  const frame = () => window.innerWidth;
  let from = null;
  let dragged = false;
  let scrub = false;
  let settling = null;
  const settle = (on) => {
    if (settling) clearTimeout(settling);
    settling = on ? setTimeout(() => {
      settling = null;
      setFree(false);
    }, 900) : null;
    if (!on) setFree(false);
  };
  onCleanup2(() => {
    if (settling) clearTimeout(settling);
  });
  const io = new IntersectionObserver(
    (entries) => {
      if (untrack(at) === null || settling) return;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const i = Number(e.target.dataset.i);
        if (i !== untrack(at)) {
          reset();
          props.onIndexChange(i);
        }
      }
    },
    { threshold: 0.55 }
  );
  onCleanup2(() => io.disconnect());
  const scrollToIndex = (i, smooth) => {
    if (!stage || from) return;
    const left = i * frame();
    if (Math.abs(stage.scrollLeft - left) < 2) return;
    settle(smooth);
    stage.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  };
  const go = (delta) => {
    const i = at();
    if (i === null || !props.items.length) return;
    reset();
    props.onIndexChange((i + delta + props.items.length) % props.items.length);
  };
  const fit = createMemo(() => {
    const cur = item();
    const d = cur ? dims()[cur.url] : null;
    if (!d) return { w: 0, h: 0, max: 1 };
    const k = Math.min(1, window.innerWidth * FIT_W / d.w, window.innerHeight * FIT_H / d.h);
    return { w: d.w * k, h: d.h * k, max: 1 / k };
  });
  const limit = () => props.maxZoom ?? Math.min(8, Math.max(2, fit().max));
  const hold = (p, z) => {
    const { w, h } = fit();
    const mx = Math.max(0, (w * z - window.innerWidth) / 2);
    const my = Math.max(0, (h * z - window.innerHeight) / 2);
    return { x: Math.min(mx, Math.max(-mx, p.x)), y: Math.min(my, Math.max(-my, p.y)) };
  };
  const zoomTo = (z, focus) => {
    const next = Math.min(limit(), Math.max(1, z));
    if (next === 1) {
      setPan({ x: 0, y: 0 });
      setZoom(1);
      return;
    }
    const k = next / zoom();
    const vx = (focus?.x ?? window.innerWidth / 2) - window.innerWidth / 2;
    const vy = (focus?.y ?? window.innerHeight / 2) - window.innerHeight / 2;
    const p = pan();
    setPan(hold({ x: vx - (vx - p.x) * k, y: vy - (vy - p.y) * k }, next));
    setZoom(next);
  };
  const side = () => resolveCloseSide(props.closeSide);
  const closeButton = () => <button type="button" class="btn btn-sm btn-circle btn-neutral" title="закрыть (Esc)" onClick={close}>
      ✕
    </button>;
  createEffect2(
    () => at(),
    (i) => {
      if (i === null) {
        if (dialog.open) dialog.close();
        return;
      }
      if (!dialog.open) {
        dialog.showModal();
        scrollToIndex(i, false);
        return;
      }
      scrollToIndex(i, !scrub && shouldAnimate(props.animate));
    }
  );
  createEffect2(
    () => at(),
    () => {
      if (scrub) return;
      strip?.querySelector('[data-active="1"]')?.scrollIntoView({
        block: "nearest",
        inline: "center",
        behavior: shouldAnimate(props.animate) ? "smooth" : "auto"
      });
    }
  );
  function onKey(ev) {
    if (at() === null) return;
    if (ev.key === "ArrowRight") return void (ev.preventDefault(), go(1));
    if (ev.key === "ArrowLeft") return void (ev.preventDefault(), go(-1));
    if (ev.key === "0") return reset();
    if (ev.key === "+" || ev.key === "=") return zoomTo(zoom() * 1.25);
    if (ev.key === "-") return zoomTo(zoom() / 1.25);
  }
  window.addEventListener("keydown", onKey);
  onCleanup2(() => window.removeEventListener("keydown", onKey));
  function onWheel(ev) {
    if (Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    ev.preventDefault();
    const perUnit = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? 400 : 1;
    const d = Math.max(-120, Math.min(120, ev.deltaY * perUnit));
    zoomTo(zoom() * Math.exp(-d * 1e-3), { x: ev.clientX, y: ev.clientY });
  }
  function onMove(ev) {
    if (ev.pointerType !== "mouse") return;
    if (!(ev.buttons & 1)) {
      if (from && zoom() === 1) snap();
      from = null;
      if (busy()) setBusy(false);
      return;
    }
    if (!from) {
      settle(false);
      from = { x: ev.clientX, y: ev.clientY, sl: stage?.scrollLeft ?? 0, px: pan().x, py: pan().y };
      if (zoom() === 1) setFree(true);
      setBusy(true);
      return;
    }
    const dx = ev.clientX - from.x;
    const dy = ev.clientY - from.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragged = true;
    if (zoom() > 1) {
      setPan(hold({ x: from.px + dx, y: from.py + dy }, zoom()));
      return;
    }
    if (stage) stage.scrollLeft = from.sl - dx;
  }
  const snap = () => {
    if (!stage) return;
    const left = Math.round(stage.scrollLeft / frame()) * frame();
    if (Math.abs(stage.scrollLeft - left) < 2) return settle(false);
    settle(true);
    stage.scrollTo({ left, behavior: shouldAnimate(props.animate) ? "smooth" : "auto" });
  };
  let pinch = null;
  let touch = null;
  function onTouchMove(ev) {
    const t = ev.touches;
    if (t.length === 2) {
      touch = null;
      ev.preventDefault();
      const dist = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      const mid = { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 };
      if (!pinch) {
        pinch = { dist, zoom: zoom() };
        setBusy(true);
        return;
      }
      zoomTo(pinch.zoom * (dist / pinch.dist), mid);
      return;
    }
    pinch = null;
    if (t.length !== 1 || zoom() === 1) {
      touch = null;
      if (busy()) setBusy(false);
      return;
    }
    const p = t[0];
    if (!touch) {
      touch = { x: p.clientX, y: p.clientY, px: pan().x, py: pan().y };
      setBusy(true);
      return;
    }
    ev.preventDefault();
    setPan(hold({ x: touch.px + (p.clientX - touch.x), y: touch.py + (p.clientY - touch.y) }, zoom()));
  }
  const loaded = (i) => {
    const a = at();
    if (a === null) return false;
    const last = props.items.length - 1;
    const d = Math.abs(i - a);
    return Math.min(d, last + 1 - d) <= AHEAD;
  };
  return <dialog
    ref={dialog}
    class={["dumb-lightbox", props.class]}
    data-animate={shouldAnimate(props.animate) ? "1" : void 0}
    data-drag={busy() ? "1" : void 0}
    onClose={() => at() !== null && close()}
    onCancel={(ev) => {
      ev.preventDefault();
      close();
    }}
  >
      <Show when={at() !== null}>
        <div
    class="dumb-lightbox-stage"
    ref={(el) => stage = el}
    onScrollEnd={() => settle(false)}
    data-zoomed={zoom() > 1 ? "1" : void 0}
    data-drag={busy() ? "1" : void 0}
    data-free={free() ? "1" : void 0}
    onWheel={onWheel}
    onPointerMove={onMove}
    onTouchMove={onTouchMove}
    onClick={(ev) => {
      if (dragged) return void (dragged = false);
      if (ev.target !== ev.currentTarget && !ev.target.matches(".dumb-lightbox-slide")) return;
      close();
    }}
  >
          <For each={props.items}>
            {(it, i) => <Slide
    item={it}
    index={i()}
    active={i() === at()}
    load={loaded(i())}
    transform={i() === at() ? `translate(${pan().x}px, ${pan().y}px) scale(${zoom()})` : "none"}
    observe={(el) => io.observe(el)}
    onSize={(el) => setDims(
      (d) => d[it.url] ? d : { ...d, [it.url]: { w: el.naturalWidth, h: el.naturalHeight } }
    )}
    onZoom={(ev) => zoom() === 1 ? zoomTo(limit(), { x: ev.clientX, y: ev.clientY }) : reset()}
  />}
          </For>
        </div>

        <Show when={item()}>
          {(cur) => <>
              <div
    class="dumb-lightbox-bar dumb-lightbox-chrome flex items-center gap-3 p-3 text-sm text-white"
    data-at="top"
  >
                <Show when={side() === "left"}>{closeButton()}</Show>
                <span class="dumb-lightbox-title min-w-0 flex-1 truncate">{cur().title}</span>
                <Show when={props.items.length > 1}>
                  <span class="dumb-lightbox-count badge badge-neutral tabular-nums">
                    {(at() ?? 0) + 1} / {props.items.length}
                  </span>
                </Show>
                <Show when={zoom() !== 1}>
                  <button
    type="button"
    class="btn btn-sm btn-neutral tabular-nums"
    title="вернуть исходный масштаб (0)"
    onClick={reset}
  >
                    {Math.round(zoom() * 100)}%
                  </button>
                </Show>
                <Show when={side() === "right"}>{closeButton()}</Show>
              </div>

              <Show when={props.items.length > 1}>
                <button
    type="button"
    class="dumb-lightbox-nav dumb-lightbox-chrome btn btn-circle btn-neutral text-xl"
    data-side="prev"
    title="предыдущая (←)"
    onClick={() => go(-1)}
  >
                  ‹
                </button>
                <button
    type="button"
    class="dumb-lightbox-nav dumb-lightbox-chrome btn btn-circle btn-neutral text-xl"
    data-side="next"
    title="следующая (→)"
    onClick={() => go(1)}
  >
                  ›
                </button>
              </Show>

              <Show when={props.actions}>
                <div
    class="dumb-lightbox-bar dumb-lightbox-chrome flex items-center justify-center gap-3 p-3 text-sm text-white"
    data-at="bottom"
    style={{ bottom: props.strip ?? props.items.length > 1 ? "76px" : "0" }}
  >
                  {props.actions(cur(), at() ?? 0)}
                </div>
              </Show>
            </>}
        </Show>

        <Show when={props.strip ?? props.items.length > 1}>
          <div
    class="dumb-lightbox-strip dumb-lightbox-chrome"
    ref={strip}
    onPointerLeave={() => scrub = false}
  >
            <For each={props.items}>
              {(it, i) => <button
    type="button"
    class={["dumb-lightbox-thumb", i() === at() && "ring-2 ring-primary"]}
    data-active={i() === at() ? "1" : void 0}
    title={it.title}
    onPointerOver={(ev) => {
      if (ev.pointerType !== "mouse" || i() === at()) return;
      if (!(props.hoverStrip ?? true)) return;
      scrub = true;
      reset();
      props.onIndexChange(i());
    }}
    onClick={() => {
      scrub = false;
      reset();
      props.onIndexChange(i());
    }}
  >
                  <img src={it.preview ?? it.url} alt="" loading="lazy" />
                </button>}
            </For>
          </div>
        </Show>
      </Show>
    </dialog>;
}
export {
  DumbLightbox
};
