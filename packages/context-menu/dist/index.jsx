// src/DumbContextMenu.tsx
import { createEffect as createEffect2, createSignal as createSignal2, For, onCleanup as onCleanup2, Show } from "solid-js";

// ../shared/dist/index.js
import { onCleanup, createSignal, createEffect } from "solid-js";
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

// src/DumbContextMenu.tsx
var STYLES = `
  /* \u044F\u043A\u043E\u0440\u044C: \u043F\u0438\u043A\u0441\u0435\u043B\u044C \u0432 \u0442\u043E\u0447\u043A\u0435 \u043A\u043B\u0438\u043A\u0430, \u043A \u043D\u0435\u043C\u0443 \u043F\u0440\u0438\u0432\u044F\u0437\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u043C\u0435\u043D\u044E */
  .dumb-menu-anchor { position: fixed; width: 1px; height: 1px; pointer-events: none;
                      anchor-name: --dumb-menu-at }
  /* \u0412\u0438\u0434 \u043F\u0430\u043D\u0435\u043B\u0438 \u2014 daisyUI (menu, bg-base-100, rounded-box, shadow) \u0432 \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u0435.
     \u0417\u0434\u0435\u0441\u044C \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0440\u043E\u0432\u043D\u043E \u0442\u043E, \u0447\u0435\u0433\u043E daisyUI \u043D\u0435 \u0443\u043C\u0435\u0435\u0442: \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u043A \u0442\u043E\u0447\u043A\u0435 \u043A\u043B\u0438\u043A\u0430
     \u0447\u0435\u0440\u0435\u0437 anchor positioning \u0438 \u0436\u0438\u0437\u043D\u044C \u0432 top layer. */
  .dumb-menu { position: fixed; margin: 0; min-width: 190px;
               /* \u0432 top layer: \u043D\u0438 z-index, \u043D\u0438 overflow \u043F\u0440\u0435\u0434\u043A\u043E\u0432 \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0435 \u0432\u0430\u0436\u043D\u044B */
               overflow: visible;
               /* \u043B\u0438\u0441\u0442\u0430\u044E\u0442 \u0434\u043B\u0438\u043D\u043D\u043E\u0435 \u043C\u0435\u043D\u044E \u2014 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \u043F\u043E\u0434 \u043D\u0438\u043C \u0441\u0442\u043E\u0438\u0442 */
               overscroll-behavior: contain;
               /* \u0421\u0411\u0420\u041E\u0421 UA-\u0421\u0422\u0418\u041B\u042F POPOVER. \u0411\u0440\u0430\u0443\u0437\u0435\u0440 \u0434\u0430\u0451\u0442 [popover] inset: 0, \u0438
                  right/bottom \u043E\u0441\u0442\u0430\u044E\u0442\u0441\u044F \u043D\u0443\u043B\u044F\u043C\u0438, \u0434\u0430\u0436\u0435 \u043A\u043E\u0433\u0434\u0430 \u043C\u044B \u0437\u0430\u0434\u0430\u043B\u0438 top/left.
                  \u041F\u043E\u043A\u0430 \u043C\u0435\u043D\u044E \u0440\u0430\u0441\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0432\u043F\u0440\u0430\u0432\u043E-\u0432\u043D\u0438\u0437, \u044D\u0442\u043E \u043D\u0435\u0437\u0430\u043C\u0435\u0442\u043D\u043E (\u0432 \u0441\u043F\u043E\u0440\u0435
                  left \u043F\u043E\u0431\u0435\u0436\u0434\u0430\u0435\u0442 right). \u0410 \u0432\u043E\u0442 flip-inline \u0443 \u043F\u0440\u0430\u0432\u043E\u0433\u043E \u043A\u0440\u0430\u044F \u043C\u0435\u043D\u044F\u0435\u0442
                  \u043C\u0435\u0441\u0442\u0430\u043C\u0438 \u041B\u0415\u0412\u041E\u0415 \u0438 \u041F\u0420\u0410\u0412\u041E\u0415 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F: \u043D\u0430\u0448\u0435 anchor() \u0443\u0435\u0437\u0436\u0430\u0435\u0442 \u0432
                  right, \u0430 \u0432 left \u043F\u0440\u0438\u0445\u043E\u0434\u0438\u0442 \u043D\u043E\u043B\u044C \u043E\u0442 UA \u2014 \u0438 \u043C\u0435\u043D\u044E \u043F\u0440\u044B\u0433\u0430\u0435\u0442 \u043A \u043B\u0435\u0432\u043E\u043C\u0443
                  \u043A\u0440\u0430\u044E \u044D\u043A\u0440\u0430\u043D\u0430. \u042F\u0432\u043D\u044B\u0435 auto \u0443\u0431\u0438\u0440\u0430\u044E\u0442 \u044D\u0442\u043E\u0442 \u043D\u043E\u043B\u044C. */
               right: auto; bottom: auto;
               /* \u043C\u0435\u0441\u0442\u043E \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u0431\u0440\u0430\u0443\u0437\u0435\u0440: \u0433\u0434\u0435 \u043D\u0435 \u0432\u043B\u0435\u0437\u0430\u0435\u0442 \u2014 \u0440\u0430\u0441\u043A\u0440\u044B\u0432\u0430\u0435\u0442\u0441\u044F \u0432 \u0434\u0440\u0443\u0433\u0443\u044E
                  \u0441\u0442\u043E\u0440\u043E\u043D\u0443. \u041D\u0438 \u043E\u0434\u043D\u043E\u0433\u043E \u0437\u0430\u043C\u0435\u0440\u0430 \u0441 \u043D\u0430\u0448\u0435\u0439 \u0441\u0442\u043E\u0440\u043E\u043D\u044B */
               position-anchor: --dumb-menu-at;
               /* \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u0447\u0435\u0440\u0435\u0437 anchor(), \u0430 \u043D\u0435 position-area: \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u0432\u0438\u0434\u0430
                  bottom span-inline-end Chrome \u043E\u0442\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0435\u0442 \u043A\u0430\u043A \u043D\u0435\u0432\u0430\u043B\u0438\u0434\u043D\u043E\u0435, \u0438
                  \u043C\u0435\u043D\u044E \u043C\u043E\u043B\u0447\u0430 \u0443\u0435\u0437\u0436\u0430\u0435\u0442 \u0432 \u043B\u0435\u0432\u044B\u0439 \u0432\u0435\u0440\u0445\u043D\u0438\u0439 \u0443\u0433\u043E\u043B */
               top: anchor(--dumb-menu-at bottom);
               left: anchor(--dumb-menu-at right);
               /* \u0443 \u043A\u0440\u0430\u044F \u043E\u043A\u043D\u0430 \u0431\u0440\u0430\u0443\u0437\u0435\u0440 \u0441\u0430\u043C \u043F\u0435\u0440\u0435\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u0435\u0442: \u0432\u0432\u0435\u0440\u0445 \u0438/\u0438\u043B\u0438 \u0432\u043B\u0435\u0432\u043E */
               position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline }
  .dumb-menu:popover-open { display: block }
  /* \u043F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0443 \u0441 \u043A\u043B\u0430\u0432\u0438\u0430\u0442\u0443\u0440\u044B \u0434\u0430\u0451\u043C \u0442\u0435\u043C \u0436\u0435 \u043A\u043B\u0430\u0441\u0441\u043E\u043C, \u0447\u0442\u043E \u0434\u0430\u0451\u0442 daisyUI \u043D\u0430\u0432\u0435\u0434\u0435\u043D\u0438\u044E */
  .dumb-menu-item[data-active="1"] { background: var(--dumb-menu-active, rgb(0 0 0 / .07)) }
  .dumb-menu-item[disabled] { cursor: default }

  /* \u041F\u043E\u0434\u043C\u0435\u043D\u044E. \u0422\u043E\u0442 \u0436\u0435 popover, \u0442\u043E\u0442 \u0436\u0435 top layer \u2014 \u0437\u043D\u0430\u0447\u0438\u0442 \u0435\u0433\u043E \u0442\u0430\u043A \u0436\u0435 \u043D\u0435 \u0440\u0435\u0436\u0435\u0442 \u043D\u0438
     overflow, \u043D\u0438 clip-path \u043F\u0440\u0435\u0434\u043A\u043E\u0432, \u0438 z-index \u0435\u043C\u0443 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D.

     \u042F\u043A\u043E\u0440\u0435\u0439 \u0443 \u043D\u0435\u0433\u043E \u0414\u0412\u0410, \u0438 \u043E\u0431\u0430 \u0437\u0430\u0434\u0430\u043D\u044B \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u043E\u0439 (\u0441\u043C. place()): \u043F\u043E \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u0438 \u2014
     \u0441\u0430\u043C \u043F\u0443\u043D\u043A\u0442-\u0432\u0435\u0442\u043A\u0430 (\u043F\u0435\u0440\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u043F\u043E\u0434\u043C\u0435\u043D\u044E \u0432\u0441\u0442\u0430\u0451\u0442 \u043D\u0430 \u0435\u0433\u043E \u0443\u0440\u043E\u0432\u0435\u043D\u044C), \u043F\u043E
     \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u0438 \u2014 \u041F\u0410\u041D\u0415\u041B\u042C \u0446\u0435\u043B\u0438\u043A\u043E\u043C (\u043F\u043E\u0434\u043C\u0435\u043D\u044E \u043F\u0440\u0438\u043B\u0435\u0433\u0430\u0435\u0442 \u043A \u0435\u0451 \u043A\u0440\u0430\u044E \u0438 \u043D\u0435 \u043D\u0430\u043F\u043E\u043B\u0437\u0430\u0435\u0442
     \u043D\u0430 \u0442\u0435\u043A\u0441\u0442 \u043F\u0443\u043D\u043A\u0442\u043E\u0432). \u0420\u0430\u043D\u044C\u0448\u0435 \u044F\u043A\u043E\u0440\u0435\u043C \u0431\u044B\u043B\u0430 \u0442\u043E\u0447\u043A\u0430 \u043A\u0443\u0440\u0441\u043E\u0440\u0430 \u2014 \u043E\u0442\u0442\u043E\u0433\u043E \u043F\u043E\u0434\u043C\u0435\u043D\u044E \u0438
     \u0440\u0430\u0441\u043A\u0440\u044B\u0432\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0441\u0440\u0435\u0434\u0438 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044F, \u043D\u0430\u043A\u0440\u044B\u0432\u0430\u044F \u043F\u043E\u043B\u043E\u0432\u0438\u043D\u0443 \u043D\u0430\u0434\u043F\u0438\u0441\u0438.

     \u041E\u0431\u0430 \u044F\u043A\u043E\u0440\u044F \u043B\u0435\u0436\u0430\u0442 \u0432\u043D\u0443\u0442\u0440\u0438 \u0440\u043E\u0434\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E popover, \u0438 \u044D\u0442\u043E \u0437\u0430\u043A\u043E\u043D\u043D\u043E: \u043E\u043D \u043F\u043E\u043A\u0430\u0437\u0430\u043D
     \u0440\u0430\u043D\u044C\u0448\u0435 \u043F\u043E\u0434\u043C\u0435\u043D\u044E, \u0430 \u0437\u043D\u0430\u0447\u0438\u0442 \u0434\u043B\u044F anchor() \u0432\u0438\u0434\u0435\u043D.

     \u0421\u0442\u043E\u0440\u043E\u043D\u0443 \u0432\u044B\u0431\u0438\u0440\u0430\u0435\u0442 \u0431\u0440\u0430\u0443\u0437\u0435\u0440: flip-inline \u0443 \u043F\u0440\u0430\u0432\u043E\u0433\u043E \u043A\u0440\u0430\u044F \u043E\u0442\u0440\u0430\u0436\u0430\u0435\u0442 \u0438 inset, \u0438
     margin \u2014 \u043F\u043E\u0434\u043C\u0435\u043D\u044E \u0443\u0445\u043E\u0434\u0438\u0442 \u0432\u043B\u0435\u0432\u043E \u043E\u0442 \u043F\u0430\u043D\u0435\u043B\u0438 \u0442\u0435\u043C \u0436\u0435 \u0437\u0430\u0437\u043E\u0440\u043E\u043C. \u0417\u0430\u043C\u0435\u0440\u043E\u0432 \u043D\u043E\u043B\u044C. */
  .dumb-menu-sub { /* -5px = padding \u043F\u0430\u043D\u0435\u043B\u0438 (p-1) + \u0435\u0451 \u0440\u0430\u043C\u043A\u0430: \u0431\u0435\u0437 \u043D\u0438\u0445 \u043F\u0435\u0440\u0432\u0430\u044F
                      \u0441\u0442\u0440\u043E\u043A\u0430 \u043F\u043E\u0434\u043C\u0435\u043D\u044E \u0432\u0441\u0442\u0430\u043B\u0430 \u0431\u044B \u043D\u0430 5px \u043D\u0438\u0436\u0435 \u0441\u0432\u043E\u0435\u0433\u043E \u043F\u0443\u043D\u043A\u0442\u0430 */
                   margin-top: -5px; margin-left: 2px;
                   position-try-fallbacks: flip-inline, flip-block, flip-inline flip-block }
`;
function Panel(props) {
  const [active, setActive] = createSignal2(-1);
  const [sub, setSub] = createSignal2(null);
  const [box, setBox] = createSignal2(null);
  let el;
  const panelAnchor = `--dumb-menu-p${props.depth}`;
  const itemAnchor = `--dumb-menu-i${props.depth}`;
  const isItem = (it) => it.kind !== "separator";
  const asItem = (it) => it;
  const branch = (it) => isItem(it) ? (asItem(it).items?.length ?? 0) > 0 : false;
  const pickable = () => props.items.map((it, i) => ({ it, i })).filter(({ it }) => isItem(it) && !asItem(it).disabled);
  const highlight = (i, x, y, spread = true) => {
    setActive(i);
    const it = props.items[i];
    if (it && branch(it) && spread) setSub({ i, x, y });
    else setSub(null);
  };
  const hold = refCleanup((node) => {
    el = node;
    queueMicrotask(() => {
      if (!node.matches(":popover-open")) node.showPopover?.();
      if (props.depth === 0) node.focus();
    });
    const io = new IntersectionObserver((entries) => {
      const r = entries[entries.length - 1].boundingClientRect;
      if (!r.width) return;
      setBox({ left: r.left, right: r.right });
      io.disconnect();
    });
    io.observe(node);
    return () => {
      io.disconnect();
      if (node.matches(":popover-open")) node.hidePopover();
    };
  });
  const side = () => {
    const b = box();
    if (!b) return props.side ?? "right";
    const from = props.depth === 0 ? props.at.x : props.parentBox?.()?.left ?? props.at.x;
    return b.left < from ? "left" : "right";
  };
  {
    const api = {
      depth: props.depth,
      get el() {
        return el;
      },
      move: (step) => {
        const list = pickable();
        if (!list.length) return;
        const cur = list.findIndex(({ i: i2 }) => i2 === active());
        const next = (cur + step + list.length) % list.length;
        const i = list[cur < 0 && step < 0 ? list.length - 1 : next].i;
        highlight(i, props.at.x, props.at.y, false);
      },
      focusItem: (btn) => {
        const rows = Array.from(el?.querySelectorAll(":scope > ul > li") ?? []);
        const i = rows.findIndex((li) => li.contains(btn));
        if (i >= 0 && i !== active()) highlight(i, props.at.x, props.at.y);
      },
      openSub: () => {
        const it = props.items[active()];
        if (!it || !branch(it)) return false;
        setSub({ i: active(), x: props.at.x, y: props.at.y });
        return true;
      },
      closeSub: () => setSub(null),
      runActive: () => {
        const it = props.items[active()];
        if (!it || !isItem(it) || branch(it) || asItem(it).disabled) return false;
        asItem(it).run?.();
        return true;
      }
    };
    onCleanup2(props.register(api));
  }
  const place = () => {
    const own = { "anchor-name": panelAnchor };
    const anchored = window.CSS?.supports?.("anchor-name: --x");
    if (anchored) {
      if (props.depth === 0) return own;
      const up = props.depth - 1;
      const at = `--dumb-menu-p${up}`;
      return {
        ...own,
        "position-anchor": at,
        top: `anchor(--dumb-menu-i${up} top)`,
        ...props.side === "left" ? { left: "auto", right: `anchor(${at} left)`, "margin-left": "0", "margin-right": "2px" } : { left: `anchor(${at} right)` }
      };
    }
    const p = props.at;
    const flipX = props.side === "left" || p.x > window.innerWidth / 2;
    const flipY = p.y > window.innerHeight / 2;
    return {
      ...own,
      left: flipX ? "auto" : `${p.x}px`,
      right: flipX ? `${window.innerWidth - p.x}px` : "auto",
      top: flipY ? "auto" : `${p.y}px`,
      bottom: flipY ? `${window.innerHeight - p.y}px` : "auto"
    };
  };
  return <>
      <div
    ref={hold}
    class={`dumb-menu menu menu-sm rounded-box bg-base-100 border border-base-300 p-1 shadow-lg ${props.depth > 0 ? "dumb-menu-sub" : ""} ${props.class ?? ""}`}
    popover="manual"
    style={place()}
    tabindex={-1}
    role="menu"
    data-depth={props.depth}
  >
        <ul>
          <For each={props.items}>
            {(it, i) => <Show
    when={isItem(it)}
    fallback={<li class="dumb-menu-sep" role="separator" />}
  >
                <li>
                  <button
    type="button"
    role={asItem(it).checked === void 0 ? "menuitem" : "menuitemcheckbox"}
    aria-checked={asItem(it).checked === void 0 ? void 0 : asItem(it).checked ? "true" : "false"}
    class={`dumb-menu-item flex w-full items-center gap-2 text-left ${asItem(it).danger ? "text-error" : ""}`}
    data-active={active() === i() ? "1" : void 0}
    data-danger={asItem(it).danger ? "1" : void 0}
    data-sub={branch(it) ? "1" : void 0}
    aria-haspopup={branch(it) ? "menu" : void 0}
    aria-expanded={branch(it) ? sub()?.i === i() ? "true" : "false" : void 0}
    disabled={asItem(it).disabled}
    style={sub()?.i === i() ? { "anchor-name": itemAnchor } : void 0}
    onMouseEnter={(ev) => highlight(i(), ev.clientX, ev.clientY)}
    onClick={(ev) => {
      if (branch(it)) return void highlight(i(), ev.clientX, ev.clientY);
      asItem(it).run?.();
      props.onRun();
    }}
  >
                    <Show when={asItem(it).checked !== void 0}>
                      <svg class="dumb-menu-check size-[1em] shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <Show when={asItem(it).checked}>
                          <path d="M3.5 8.5l3 3 6-7" />
                        </Show>
                      </svg>
                    </Show>
                    <Show when={asItem(it).icon}>
                      <span class={`dumb-menu-icon size-[1.1em] shrink-0 ${asItem(it).icon}`} />
                    </Show>
                    <span class="dumb-menu-label flex-1 truncate">{asItem(it).label}</span>
                    <Show when={asItem(it).hint}>
                      {
    /* подсказка тусклее текста, но читаемо: base-content/60
       и прочая блёклость правилом репы запрещены */
  }
                      <span class="dumb-menu-hint text-xs opacity-90">{asItem(it).hint}</span>
                    </Show>
                    <Show when={branch(it)}>
                      <span class="dumb-menu-more text-sm" aria-hidden="true">
                        ▸
                      </span>
                    </Show>
                  </button>
                </li>
              </Show>}
          </For>
        </ul>
      </div>

      {
    /* Подменю — соседний popover, а не потомок панели: в top layer каждый
       сам по себе, и порядок показа решает, кто выше. */
  }
      <Show when={sub()}>
        {(s) => <Panel
    items={asItem(props.items[s().i]).items}
    depth={props.depth + 1}
    at={{ x: s().x, y: s().y }}
    side={side()}
    parentBox={box}
    onRun={props.onRun}
    register={props.register}
    class={props.class}
  />}
      </Show>
    </>;
}
function DumbContextMenu(props) {
  injectStyle("menu", STYLES);
  const HOLD = 250;
  const TOL = 6;
  const [at, setAt] = createSignal2(null);
  let pressedAt = 0;
  let pressedPoint = { x: 0, y: 0 };
  let returnTo = null;
  const stack = [];
  const register = (api) => {
    stack.push(api);
    stack.sort((a, b) => a.depth - b.depth);
    return () => {
      const i = stack.indexOf(api);
      if (i >= 0) stack.splice(i, 1);
    };
  };
  const deepest = () => stack[stack.length - 1];
  const inside = (node) => stack.some((p) => p.el?.contains(node));
  const open = () => at() !== null;
  function close() {
    if (!open()) return;
    setAt(null);
    props.onToggle?.(false);
    returnTo?.focus?.();
    returnTo = null;
  }
  function onContext(ev) {
    if (props.disabled?.()) return;
    const host = props.target?.();
    if (host && !host.contains(ev.target)) return;
    const t = ev.target;
    if (t?.closest('input, textarea, [contenteditable="true"]')) return;
    ev.preventDefault();
    returnTo = document.activeElement ?? null;
    pressedAt = performance.now();
    pressedPoint = { x: ev.clientX, y: ev.clientY };
    setAt({ x: ev.clientX, y: ev.clientY });
    props.onToggle?.(true);
  }
  function onKey(ev) {
    if (!open()) return;
    const top = deepest();
    if (!top) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      if (top.depth > 0) stack[stack.length - 2]?.closeSub();
      else close();
      return;
    }
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      top.move(ev.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      if (top.openSub()) queueMicrotask(() => deepest()?.move(1));
      return;
    }
    if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      if (top.depth > 0) stack[stack.length - 2]?.closeSub();
      return;
    }
    if (["PageUp", "PageDown", "Home", "End"].includes(ev.key)) {
      ev.preventDefault();
      return;
    }
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (top.runActive()) close();
      else if (top.openSub()) queueMicrotask(() => deepest()?.move(1));
    }
  }
  createEffect2(open, (shown) => {
    if (!shown) return;
    const hold = (ev) => {
      if (ev.ctrlKey) return;
      const own = stack.find((p) => p.el?.contains(ev.target))?.el;
      if (own && /auto|scroll/.test(getComputedStyle(own).overflowY)) return;
      ev.preventDefault();
    };
    const opts = { capture: true, passive: false };
    window.addEventListener("wheel", hold, opts);
    window.addEventListener("touchmove", hold, opts);
    return () => {
      window.removeEventListener("wheel", hold, opts);
      window.removeEventListener("touchmove", hold, opts);
    };
  });
  props.ref?.({ open: onContext, close });
  {
    if (!props.ref) window.addEventListener("contextmenu", onContext);
    window.addEventListener("keydown", onKey);
    const away = (ev) => {
      if (open() && !inside(ev.target)) close();
    };
    window.addEventListener("pointerdown", away, true);
    const release = (ev) => {
      if (!open()) return;
      const held = performance.now() - pressedAt;
      const moved = Math.hypot(ev.clientX - pressedPoint.x, ev.clientY - pressedPoint.y);
      if (held < HOLD && moved < TOL) return;
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const hit = under?.closest(".dumb-menu-item");
      if (hit?.dataset.sub === "1") return;
      if (hit && !hit.disabled) hit.click();
      else close();
    };
    window.addEventListener("pointerup", release, true);
    let hitRaf = 0;
    let hitX = 0, hitY = 0;
    const hitTest = () => {
      hitRaf = 0;
      if (!open()) return;
      const under = document.elementFromPoint(hitX, hitY);
      const hit = under?.closest(".dumb-menu-item");
      if (!hit) return;
      const panel = hit.closest(".dumb-menu");
      stack.find((p) => p.el === panel)?.focusItem(hit);
    };
    const track = (ev) => {
      if (!open() || !ev.buttons) return;
      hitX = ev.clientX;
      hitY = ev.clientY;
      if (!hitRaf) hitRaf = requestAnimationFrame(hitTest);
    };
    window.addEventListener("pointermove", track, true);
    const bail = () => close();
    window.addEventListener("resize", bail);
    window.addEventListener("blur", bail);
    onCleanup2(() => {
      window.removeEventListener("contextmenu", onContext);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", away, true);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointermove", track, true);
      if (hitRaf) cancelAnimationFrame(hitRaf);
      window.removeEventListener("resize", bail);
      window.removeEventListener("blur", bail);
    });
  }
  return <Show when={at()}>
      {(p) => <>
          {
    /* якорь стоит ровно там, где щёлкнули: корневая панель цепляется за
       него, а каждое подменю — уже за свой пункт */
  }
          <div class="dumb-menu-anchor" style={{ left: `${p().x}px`, top: `${p().y}px` }} />
          <Panel
    items={props.items()}
    depth={0}
    at={p()}
    onRun={close}
    register={register}
    class={props.class}
  />
        </>}
    </Show>;
}

// src/DumbPopover.tsx
import { createEffect as createEffect3, Show as Show2 } from "solid-js";
var STYLES2 = `
  /* \u0422\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u043A \u0442\u043E\u0447\u043A\u0435 \u0438 top layer \u2014 \u0432\u0438\u0434 \u0434\u0430\u0451\u0442 daisyUI (card) \u0432 \u0440\u0430\u0437\u043C\u0435\u0442\u043A\u0435. */
  .dumb-pop-anchor { position: fixed; width: 1px; height: 1px; pointer-events: none;
                     anchor-name: --dumb-pop-at }
  .dumb-pop { position: fixed; margin: 0; padding: 0; overflow: visible; background: none;
              width: var(--dumb-pop-w, min(320px, 92vw));
              /* UA \u0434\u0430\u0451\u0442 [popover] inset: 0, \u0438 \u043F\u0440\u0438 flip-inline \u0443 \u043F\u0440\u0430\u0432\u043E\u0433\u043E \u043A\u0440\u0430\u044F
                 \u043D\u0430\u0448 anchor() \u0443\u0435\u0437\u0436\u0430\u0435\u0442 \u0432 right, \u0430 \u0432 left \u043F\u0440\u0438\u0445\u043E\u0434\u0438\u0442 \u043D\u043E\u043B\u044C \u043E\u0442 UA \u2014
                 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043F\u0440\u044B\u0433\u0430\u0435\u0442 \u043A \u043B\u0435\u0432\u043E\u043C\u0443 \u043A\u0440\u0430\u044E \u043E\u043A\u043D\u0430. \u0413\u0430\u0441\u0438\u043C \u044F\u0432\u043D\u043E */
              right: auto; bottom: auto;
              position-anchor: --dumb-pop-at;
              /* \u043F\u0440\u0438\u0432\u044F\u0437\u043A\u0430 \u0447\u0435\u0440\u0435\u0437 anchor(): position-area \u0441\u043E span-* Chrome
                 \u043E\u0442\u0431\u0440\u0430\u0441\u044B\u0432\u0430\u0435\u0442 \u043A\u0430\u043A \u043D\u0435\u0432\u0430\u043B\u0438\u0434\u043D\u043E\u0435, \u0438 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0443\u0435\u0437\u0436\u0430\u0435\u0442 \u0432 \u0443\u0433\u043E\u043B */
              top: anchor(--dumb-pop-at bottom);
              left: anchor(--dumb-pop-at right);
              position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline }
  .dumb-pop:popover-open { display: block }
`;
function DumbPopover(props) {
  injectStyle("popover", STYLES2);
  let box;
  const close = () => {
    if (box?.matches(":popover-open")) box.hidePopover();
    props.onClose();
  };
  const side = () => resolveCloseSide(props.closeSide);
  const closeButton = () => <button type="button" class="dumb-pop-x btn btn-xs btn-circle btn-ghost" title="закрыть" onClick={close}>
      ✕
    </button>;
  createEffect3(
    () => props.at() !== null,
    (open) => {
      if (!open) {
        if (box?.matches(":popover-open")) box.hidePopover();
        return;
      }
      queueMicrotask(() => {
        if (box && !box.matches(":popover-open")) box.showPopover?.();
      });
    }
  );
  createEffect3(
    () => props.at() !== null,
    (open) => {
      if (!open) return;
      const onKey = (e) => e.key === "Escape" && close();
      const away = (e) => {
        if (props.keepOnOutside) return;
        if (!box?.contains(e.target)) close();
      };
      const bail = () => close();
      window.addEventListener("keydown", onKey);
      window.addEventListener("pointerdown", away, true);
      window.addEventListener("scroll", bail, true);
      return () => {
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("pointerdown", away, true);
        window.removeEventListener("scroll", bail, true);
      };
    }
  );
  return <Show2 when={props.at()}>
      {(spot) => <>
          <div
    class="dumb-pop-anchor"
    style={{ left: `${spot().x}px`, top: `${spot().y}px` }}
  />
          <div
    ref={box}
    popover="manual"
    class={`dumb-pop card rounded-box bg-base-100 border-base-300 border p-3 shadow-xl ${props.class ?? ""}`}
    style={props.width ? { "--dumb-pop-w": props.width } : void 0}
  >
            <Show2 when={props.title}>
              <div class="dumb-pop-head mb-2 flex items-center gap-2 font-semibold">
                <Show2 when={side() === "left"}>{closeButton()}</Show2>
                <div class="dumb-pop-title flex-1 truncate">{props.title}</div>
                <Show2 when={side() === "right"}>{closeButton()}</Show2>
              </div>
            </Show2>
            <div class="dumb-pop-body">{props.children}</div>
            <Show2 when={props.footer}>
              <div class="dumb-pop-foot mt-3 flex justify-end gap-2">{props.footer}</div>
            </Show2>
          </div>
        </>}
    </Show2>;
}
export {
  DumbContextMenu,
  DumbPopover
};
