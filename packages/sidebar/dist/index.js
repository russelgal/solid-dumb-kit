import { delegateEvents, createComponent, ref, insert, effect, setAttribute, className, memo, style, template } from '@solidjs/web';
import { createContext, useContext, For, untrack, createSignal, createEffect, createMemo, onSettled, Show, createUniqueId, onCleanup } from 'solid-js';

// src/DumbSidebar.tsx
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
var DockContext = createContext(null);
var InGroupContext = createContext(false);
var OPEN_MS = 90;
var NEXT_MS = 50;
var CLOSE_MS = 140;
var WARM_MS = 400;
function dockTimer(opened, set) {
  let timer;
  let touched = -WARM_MS;
  let warm = false;
  const show = (id) => {
    clearTimeout(timer);
    warm = opened() !== null || performance.now() - touched < WARM_MS;
    touched = performance.now();
    set(id);
  };
  const later = (id, ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => show(id), ms);
  };
  return {
    show,
    warm: () => warm,
    /** курсор перешёл на другой значок */
    touch: () => {
      touched = performance.now();
    },
    enter: (id) => {
      if (opened() === id) clearTimeout(timer);
      else later(id, opened() === null ? OPEN_MS : NEXT_MS);
    },
    leave: () => later(null, CLOSE_MS),
    stop: () => clearTimeout(timer)
  };
}
function dockTip(tip, touch) {
  let row = null;
  let busy = false;
  let since = -WARM_MS;
  const mark = (next) => {
    const item = row?.closest("li");
    for (const near of [item?.previousElementSibling, item?.nextElementSibling]) near?.removeAttribute("data-dumb-near");
    row?.removeAttribute("data-dumb-tip");
    row = next;
    row?.setAttribute("data-dumb-tip", "");
    const now = row?.closest("li");
    for (const near of [now?.previousElementSibling, now?.nextElementSibling]) near?.setAttribute("data-dumb-near", "");
  };
  const sync = () => {
    const box = tip();
    if (!box) return;
    const text = !busy && row && !row.classList.contains("dumb-side-head") ? row.querySelector(".dumb-side-label")?.textContent : "";
    const shown = box.matches(":popover-open");
    if (text) {
      box.textContent = text;
      if (!shown) box.showPopover?.();
    } else if (shown) box.hidePopover();
  };
  const hide = () => {
    mark(null);
    sync();
  };
  const point = (target) => {
    const el = target;
    const next = el?.closest(".dumb-side-panel") ? null : el?.closest(".dumb-side-row") ?? null;
    if (next === row) return;
    const now = performance.now();
    if (row && next && now - since < WARM_MS) touch();
    since = now;
    mark(next);
    sync();
  };
  const cover = (open) => {
    busy = open;
    sync();
  };
  return { point, hide, cover };
}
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
var EDGE = 48;
var MAX_SPEED = 18;
var ACCEL = 3.5;
function scrollParent(el, includeSelf = false) {
  let n = includeSelf ? el : el.parentElement;
  while (n) {
    const oy = getComputedStyle(n).overflowY;
    if ((oy === "auto" || oy === "scroll" || oy === "overlay") && n.scrollHeight > n.clientHeight) return n;
    n = n.parentElement;
  }
  return null;
}
function measure(scroller) {
  if (scroller) {
    const r = scroller.getBoundingClientRect();
    return {
      top: r.top,
      left: r.left,
      clientH: scroller.clientHeight,
      clientW: scroller.clientWidth,
      max: scroller.scrollHeight - scroller.clientHeight,
      scrollW: scroller.scrollWidth,
      scrollH: scroller.scrollHeight,
      winX: window.scrollX,
      winY: window.scrollY
    };
  }
  const se = document.scrollingElement || document.documentElement;
  return {
    top: 0,
    left: 0,
    clientH: window.innerHeight,
    clientW: window.innerWidth,
    max: se.scrollHeight - window.innerHeight,
    scrollW: se.scrollWidth,
    scrollH: se.scrollHeight,
    winX: 0,
    winY: 0
  };
}
function scrollOf(scroller) {
  return scroller ? {
    sx: scroller.scrollLeft,
    sy: scroller.scrollTop
  } : {
    sx: window.scrollX,
    sy: window.scrollY
  };
}
function doScroll(scroller, dx, dy) {
  if (scroller) {
    if (dy) scroller.scrollTop += dy;
  } else {
    window.scrollBy(dx, dy);
  }
}
function viewOrigin(geom, winX, winY) {
  return {
    top: geom.top - (winY - geom.winY),
    left: geom.left - (winX - geom.winX)
  };
}
function autoScrollSpeed(args) {
  const {
    pointerY,
    viewTop,
    clientH,
    scrollY,
    scrollMax
  } = args;
  const distTop = pointerY - viewTop;
  const distBot = viewTop + clientH - pointerY;
  if (distTop < EDGE && scrollY > 0) {
    const over = (EDGE - distTop) / EDGE;
    return -Math.min(MAX_SPEED * ACCEL, MAX_SPEED * over);
  }
  if (distBot < EDGE && scrollY < scrollMax) {
    const over = (EDGE - distBot) / EDGE;
    return Math.min(MAX_SPEED * ACCEL, MAX_SPEED * over);
  }
  return 0;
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
function clampDragged(args) {
  const {
    cell,
    scrollX,
    scrollY,
    clientW,
    clientH,
    grid
  } = args;
  const top = Math.max(scrollY, Math.min(scrollY + clientH - cell.height, cell.top + args.ty));
  const ty = top - cell.top;
  if (!grid) return {
    tx: args.tx,
    ty
  };
  const left = Math.max(scrollX, Math.min(scrollX + clientW - cell.width, cell.left + args.tx));
  return {
    tx: left - cell.left,
    ty
  };
}
function hitIndex(others, pX, pY, grid) {
  let k = 0;
  for (const o of others) {
    {
      if (pY > o.bottom) k++;
      else if (pY >= o.top && pX > o.cx) k++;
    }
  }
  return k;
}
function gridLayout(args) {
  const {
    ids,
    dragId,
    fromIndex,
    k,
    cells
  } = args;
  const out = [];
  ids.forEach((id, i) => {
    if (id === dragId) return;
    const ri = i < fromIndex ? i : i - 1;
    const newVis = ri < k ? ri : ri + 1;
    const cell = cells[newVis], me = cells[i];
    if (!cell || !me) return;
    out.push({
      id,
      dx: cell.left - me.left,
      dy: cell.top - me.top
    });
  });
  return out;
}
function nextInsertIndex(args) {
  const {
    cells,
    gap,
    top,
    holeH,
    pointerY
  } = args;
  const n = cells.length;
  if (!n) return 0;
  const pos = [];
  let cursor = top;
  for (let i = 0; i < n; i++) {
    pos.push(cursor);
    cursor += cells[i].height + gap;
  }
  const shift = holeH + gap;
  let k = Math.max(0, Math.min(n, args.k));
  const center = (i, at) => pos[i] + (i >= at ? shift : 0) + cells[i].height / 2;
  for (let guard = 0; guard <= n; guard++) {
    if (k < n && pointerY > center(k, k)) {
      k++;
      continue;
    }
    if (k > 0 && pointerY < center(k - 1, k)) {
      k--;
      continue;
    }
    break;
  }
  return k;
}
function gapOf(cells) {
  return cells.length > 1 ? Math.max(0, cells[1].top - cells[0].top - cells[0].height) : 0;
}
function shiftLayout(args) {
  const {
    count,
    from,
    to,
    amount
  } = args;
  const out = new Array(count).fill(0);
  if (to === null) return out;
  if (from === null) {
    for (let i = to; i < count; i++) out[i] = amount;
    return out;
  }
  if (to > from) {
    for (let i = from; i < to; i++) out[i] = -amount;
  } else if (to < from) {
    for (let i = to; i < from; i++) out[i] = amount;
  }
  return out;
}
function holeTop(args) {
  const {
    cells,
    gap,
    top,
    k
  } = args;
  let cursor = top;
  for (let i = 0; i < Math.min(k, cells.length); i++) cursor += cells[i].height + gap;
  return cursor;
}
function listLayout(args) {
  const {
    ids,
    dragId,
    fromIndex,
    k,
    cells
  } = args;
  if (!cells.length) return [];
  const rest = ids.filter((id) => id !== dragId);
  const amount = cells[fromIndex].height + gapOf(cells);
  const dy = shiftLayout({
    count: rest.length,
    from: fromIndex,
    to: k,
    amount
  });
  return rest.map((id, i) => ({
    id,
    dy: dy[i]
  }));
}
var NO_DRAG = 'input, textarea, select, option, button, a, label, [contenteditable=""], [contenteditable="true"], [data-no-drag]';
function targetIsInteractive(ev) {
  return ev.target instanceof Element && !!ev.target.closest(NO_DRAG);
}
function focusInside(el) {
  const active = document.activeElement;
  return !!active && active !== document.body && active !== el && el.contains(active);
}
var SLIDE = "transform .18s cubic-bezier(.2,.8,.2,1)";
var LONGPRESS = 350;
var MOVE_TOL = 10;
var LIFT_SHADOW = "0 10px 24px -6px rgba(0,0,0,.28)";
function originOf(d) {
  return d.scroller ? viewOrigin(d.geom, window.scrollX, window.scrollY) : {
    top: 0,
    left: 0
  };
}
function createSortableEngine(opts) {
  const grid = opts.axis === "grid";
  const pressDelay = opts.pressDelay ?? LONGPRESS;
  const mousePress = opts.mousePressDelay ?? 0;
  const mouseThresh = opts.mouseThreshold ?? 0;
  const rowEls = /* @__PURE__ */ new Map();
  let drag = null;
  function snapshot(ids, cb) {
    const out = /* @__PURE__ */ new Map();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const el = e.target;
        if (el.dataset.flipId) out.set(el.dataset.flipId, e.boundingClientRect);
      }
      io.disconnect();
      cb(out);
    });
    let n = 0;
    for (const id of ids) {
      const el = rowEls.get(id);
      if (el) {
        io.observe(el);
        n++;
      }
    }
    if (n === 0) cb(out);
  }
  function frame() {
    if (!drag) return;
    const d = drag;
    let origin = originOf(d);
    let {
      sx,
      sy
    } = scrollOf(d.scroller);
    const speed = d.moved ? autoScrollSpeed({
      pointerY: d.lastY,
      viewTop: origin.top,
      clientH: d.geom.clientH,
      scrollY: sy,
      scrollMax: d.geom.max
    }) : 0;
    if (speed) {
      doScroll(d.scroller, 0, speed);
      ({
        sx,
        sy
      } = scrollOf(d.scroller));
      origin = originOf(d);
    }
    let tx = grid ? d.lastX - d.startX + (sx - d.scrollX0) : 0;
    let ty = d.lastY - d.startY + (sy - d.scrollY0);
    if (d.ready && d.cells.length) {
      ({
        tx,
        ty
      } = clampDragged({
        cell: d.cells[d.fromIndex],
        tx,
        ty,
        scrollX: sx,
        scrollY: sy,
        clientW: d.geom.clientW,
        clientH: d.geom.clientH,
        grid
      }));
    }
    d.dragEl.style.transform = `translate(${tx}px,${ty}px)`;
    if (d.ready) {
      const pX = d.lastX - origin.left + sx;
      const pY = d.lastY - origin.top + sy;
      const k = grid ? hitIndex(d.others, pX, pY) : nextInsertIndex({
        cells: d.restCells,
        gap: d.gap,
        top: d.top,
        holeH: d.cells[d.fromIndex].height,
        k: d.toIndex,
        pointerY: pY
      });
      d.toIndex = k;
      const moves = grid ? gridLayout({
        ids: d.ids,
        dragId: d.id,
        fromIndex: d.fromIndex,
        k,
        cells: d.cells
      }) : listLayout({
        ids: d.ids,
        dragId: d.id,
        fromIndex: d.fromIndex,
        k,
        cells: d.cells
      });
      for (const m of moves) {
        const el = rowEls.get(m.id);
        if (!el) continue;
        const dx = "dx" in m ? m.dx : 0;
        if (!dx && !m.dy) {
          if (d.touched.has(el)) el.style.transform = "";
          continue;
        }
        if (!d.touched.has(el)) {
          d.touched.add(el);
          el.style.willChange = "transform";
          if (!shouldAnimate(opts.animate)) {
            el.style.transform = `translate(${dx}px,${m.dy}px)`;
            continue;
          }
          el.style.transition = SLIDE;
          continue;
        }
        el.style.transform = `translate(${dx}px,${m.dy}px)`;
      }
    }
    d.raf = requestAnimationFrame(frame);
  }
  function onMove(ev) {
    if (!drag || ev.pointerId !== drag.pid) return;
    if (!drag.moved && (Math.abs(ev.clientX - drag.startX) > 2 || Math.abs(ev.clientY - drag.startY) > 2)) drag.moved = true;
    drag.lastX = ev.clientX;
    drag.lastY = ev.clientY;
  }
  function detach() {
    restoreTextSelection();
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
  }
  function resetStyles(d) {
    const reset = (el) => {
      el.style.transition = "";
      el.style.transform = "";
      el.style.zIndex = "";
      el.style.position = "";
      el.style.willChange = "";
      el.style.boxShadow = "";
      el.style.opacity = "";
      el.style.cursor = "";
    };
    reset(d.dragEl);
    for (const el of d.touched) reset(el);
  }
  function cleanup() {
    if (!drag) return;
    const d = drag;
    if (d.raf) cancelAnimationFrame(d.raf);
    detach();
    resetStyles(d);
    drag = null;
  }
  function land(d, done2) {
    if (!shouldAnimate(opts.animate)) {
      done2();
      return;
    }
    const from = d.cells[d.fromIndex];
    let tx = 0, ty = 0;
    if (grid) {
      const target = d.cells[d.toIndex];
      if (!target) {
        done2();
        return;
      }
      tx = target.left - from.left;
      ty = target.top - from.top;
    } else {
      ty = holeTop({
        cells: d.restCells,
        gap: d.gap,
        top: d.top,
        k: d.toIndex
      }) - from.top;
    }
    const el = d.dragEl;
    el.style.transition = SLIDE;
    el.style.transform = `translate(${tx}px,${ty}px)`;
    let fired = false;
    const finish = () => {
      if (fired) return;
      fired = true;
      el.removeEventListener("transitionend", finish);
      done2();
    };
    el.addEventListener("transitionend", finish);
    setTimeout(finish, 240);
  }
  function onUp(ev) {
    if (!drag || ev.pointerId !== drag.pid) return;
    const d = drag;
    const {
      fromIndex,
      toIndex,
      ready
    } = d;
    if (!ready || toIndex === fromIndex) {
      cleanup();
      return;
    }
    detach();
    if (d.raf) cancelAnimationFrame(d.raf);
    drag = null;
    land(d, () => {
      resetStyles(d);
      opts.onEnd(fromIndex, toIndex);
    });
  }
  function begin(id, handle, pid, x, y) {
    const dragEl = rowEls.get(id);
    if (!dragEl) return;
    if (handle === dragEl && focusInside(dragEl)) return;
    const ids = opts.order();
    const fromIndex = ids.indexOf(id);
    if (fromIndex < 0) return;
    const scroller = scrollParent(dragEl);
    const geom = measure(scroller);
    const s0 = scrollOf(scroller);
    drag = {
      id,
      pid,
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      dragEl,
      ids,
      fromIndex,
      cells: [],
      others: [],
      restCells: [],
      top: 0,
      gap: 0,
      toIndex: fromIndex,
      scroller,
      geom,
      scrollX0: s0.sx,
      scrollY0: s0.sy,
      raf: 0,
      ready: false,
      moved: false,
      touched: /* @__PURE__ */ new Set()
    };
    dragEl.style.position = "relative";
    dragEl.style.zIndex = "2";
    dragEl.style.willChange = "transform";
    dragEl.style.boxShadow = LIFT_SHADOW;
    dragEl.style.opacity = "0.97";
    dragEl.style.cursor = "grabbing";
    dragEl.style.transition = "box-shadow .15s ease, opacity .15s ease";
    suppressTextSelection();
    snapshot(ids, (rects) => {
      if (!drag || drag.id !== id) return;
      const origin = originOf(drag);
      const s = scrollOf(scroller);
      const ox = (r) => r.left - origin.left + s.sx;
      const oy = (r) => r.top - origin.top + s.sy;
      drag.cells = ids.map((i) => {
        const r = rects.get(i);
        return r ? {
          left: ox(r),
          top: oy(r),
          width: r.width,
          height: r.height
        } : {
          left: 0,
          top: 0,
          width: 0,
          height: 0
        };
      });
      drag.others = ids.filter((oid) => oid !== id).map((oid) => {
        const r = rects.get(oid);
        const l = ox(r), t = oy(r);
        return {
          id: oid,
          cx: l + r.width / 2,
          cy: t + r.height / 2,
          top: t,
          bottom: t + r.height
        };
      });
      drag.restCells = drag.cells.filter((_, i) => ids[i] !== id);
      drag.top = drag.cells.length ? drag.cells[0].top : 0;
      drag.gap = gapOf(drag.cells);
      drag.ready = true;
    });
    try {
      handle.setPointerCapture(pid);
    } catch {
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    drag.raf = requestAnimationFrame(frame);
  }
  let pending = null;
  function addPend() {
    window.addEventListener("pointermove", pendMove);
    window.addEventListener("pointerup", pendCancel);
    window.addEventListener("pointercancel", pendCancel);
  }
  function clearPending() {
    if (!pending) return;
    clearTimeout(pending.timer);
    window.removeEventListener("pointermove", pendMove);
    window.removeEventListener("pointerup", pendCancel);
    window.removeEventListener("pointercancel", pendCancel);
    pending = null;
  }
  function pendMove(ev) {
    if (!pending || ev.pointerId !== pending.pid) return;
    const moved = Math.abs(ev.clientX - pending.x) > pending.thresh || Math.abs(ev.clientY - pending.y) > pending.thresh;
    if (!moved) return;
    if (pending.mode === "press") clearPending();
    else {
      const p = pending;
      clearPending();
      begin(p.id, p.handle, p.pid, ev.clientX, ev.clientY);
    }
  }
  function pendCancel(ev) {
    if (pending && ev.pointerId === pending.pid) clearPending();
  }
  function onDown(id, handle, ev) {
    if (ev.button !== 0 || opts.disabled?.() || drag || pending) return;
    if (!rowEls.get(id)) return;
    const touch = ev.pointerType === "touch";
    const delay = touch ? pressDelay : mousePress;
    if (delay > 0) {
      pending = {
        id,
        handle,
        pid: ev.pointerId,
        x: ev.clientX,
        y: ev.clientY,
        timer: 0,
        mode: "press",
        thresh: MOVE_TOL
      };
      pending.timer = setTimeout(() => {
        const p = pending;
        clearPending();
        if (p) {
          if (touch) navigator.vibrate?.(8);
          begin(p.id, p.handle, p.pid, p.x, p.y);
        }
      }, delay);
      addPend();
      return;
    }
    if (!touch && mouseThresh > 0) {
      pending = {
        id,
        handle,
        pid: ev.pointerId,
        x: ev.clientX,
        y: ev.clientY,
        timer: 0,
        mode: "dist",
        thresh: mouseThresh
      };
      addPend();
      return;
    }
    ev.preventDefault();
    begin(id, handle, ev.pointerId, ev.clientX, ev.clientY);
  }
  function pressOn(el, id, ev) {
    const handle = el.querySelector("[data-drag-handle]");
    if (handle) {
      if (!(ev.target instanceof Node && handle.contains(ev.target))) return;
    } else if (targetIsInteractive(ev)) {
      return;
    }
    onDown(id, handle || el, ev);
  }
  return {
    // самодостаточно: регистрирует элемент И навешивает старт драга.
    // ручка = дочка с [data-drag-handle] (делегирование); нет её → тянем за весь элемент.
    attach(el, id) {
      el.dataset.flipId = id;
      rowEls.set(id, el);
      const h = el.querySelector("[data-drag-handle]");
      if (h) h.style.touchAction = "none";
      const down = (ev) => pressOn(el, id, ev);
      el.addEventListener("pointerdown", down);
      return () => {
        el.removeEventListener("pointerdown", down);
        if (rowEls.get(id) === el) rowEls.delete(id);
      };
    },
    // событие принесли снаружи — подписки нет вовсе
    press(id, ev) {
      const el = rowEls.get(id);
      if (el) pressOn(el, id, ev);
    },
    pressHandle(id, el, ev) {
      onDown(id, el, ev);
    },
    // низкоуровневое: ячейка и ручка порознь (когда ручка не потомок ячейки)
    attachRow(el, id) {
      el.dataset.flipId = id;
      rowEls.set(id, el);
      const h = el.querySelector("[data-drag-handle]");
      if (h) h.style.touchAction = "none";
      return () => {
        if (rowEls.get(id) === el) rowEls.delete(id);
      };
    },
    attachHandle(el, id) {
      const down = (ev) => onDown(id, el, ev);
      el.addEventListener("pointerdown", down);
      return () => el.removeEventListener("pointerdown", down);
    },
    destroy() {
      clearPending();
      cleanup();
    }
  };
}
function createDumbSortable(opts) {
  const engine = createSortableEngine(opts);
  onCleanup(engine.destroy);
  return {
    bind: (id) => refCleanup((el) => engine.attach(el, id)),
    row: (id) => refCleanup((el) => engine.attachRow(el, id)),
    handle: (id) => refCleanup((el) => engine.attachHandle(el, id)),
    press: (id) => (ev) => engine.press(id, ev),
    pressHandle: (id) => (ev) => engine.pressHandle(id, ev.currentTarget, ev)
  };
}

// src/DumbSidebarItems.tsx
var _tmpl$ = /* @__PURE__ */ template(`<li>`);
var DRAG_PRESS_MS = 300;
var DRAG_MIN_PX = 4;
function DumbSidebarItems(props) {
  const dock = useContext(DockContext);
  const inGroup = useContext(InGroupContext);
  const sortable = createDumbSortable({
    order: () => untrack(() => props.items.map((i) => i.id)),
    disabled: () => untrack(() => !props.onMove || inGroup && dock?.on() === true),
    mousePressDelay: DRAG_PRESS_MS,
    onEnd: (from, to) => props.onMove?.(from, to)
  });
  return createComponent(For, {
    get each() {
      return props.items;
    },
    keyed: (i) => i.id,
    children: (item) => {
      const id = untrack(() => item().id);
      const start = sortable.pressHandle(id);
      const press = (event) => {
        if (event.pointerType !== "touch") start(event);
      };
      var _el$ = _tmpl$();
      var _ref$ = sortable.row(id);
      (typeof _ref$ === "function" || Array.isArray(_ref$)) && ref(() => _ref$, _el$);
      insert(_el$, () => props.children(item, {
        press
      }));
      effect(() => props.onMove ? "" : void 0, (_v$) => {
        setAttribute(_el$, "data-dumb-side-move", _v$);
      });
      return _el$;
    }
  });
}
function swallowDropClick(el) {
  let from = null;
  el.addEventListener("pointerdown", (e) => {
    from = {
      x: e.clientX,
      y: e.clientY,
      at: e.timeStamp
    };
  }, {
    capture: true
  });
  el.addEventListener("click", (e) => {
    const start = from;
    from = null;
    if (!start || !e.detail || e.timeStamp - start.at < DRAG_PRESS_MS) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < DRAG_MIN_PX) return;
    if (!e.target.closest("[data-dumb-side-move]")) return;
    e.preventDefault();
    e.stopPropagation();
  }, {
    capture: true
  });
}

// src/styles.ts
var tone = (name, percent) => `color-mix(in oklab, var(--color-${name}) ${percent}%, transparent)`;
var white = (alpha) => `rgb(255 255 255 / ${alpha})`;
var black = (alpha) => `rgb(0 0 0 / ${alpha})`;
var navy = (alpha) => `rgb(15 40 90 / ${alpha})`;
var duo = (light, dark) => `light-dark(${light}, ${dark})`;
var smoked = (share, alpha) => `color-mix(in srgb, color-mix(in srgb, var(--color-base-100) ${share}%, black) ${alpha}%, transparent)`;
var DENSE = `
    --dumb-side-bg: var(--color-base-100);
    --dumb-side-peek-bg: var(--color-base-100);
    --dumb-side-line: var(--color-base-300);
    --dumb-side-filter: none;
    --dumb-side-edge: 0 0 0 1px var(--color-base-300);
    --dumb-side-shadow: 0 8px 24px -12px ${black(0.25)};
    --dumb-side-peek-shadow: 0 18px 40px -12px ${black(0.35)};
    --dumb-side-wall: none;
    --dumb-side-tint: none;
    --dumb-side-group-bg: var(--color-base-200);
    --dumb-side-layer-edge: 0 0 #0000;
    --dumb-side-active-bg: color-mix(in oklab, var(--color-primary) 14%, var(--color-base-100));
    --dumb-side-active-edge: 0 0 #0000;
    --dumb-side-text: ${tone("base-content", 92)};
    --dumb-side-text-dim: ${tone("base-content", 86)};
    --dumb-side-icon: ${tone("base-content", 72)};
`;
var GLASS = `
    --dumb-side-bg: ${duo(tone("base-100", 30), smoked(55, 62))};
    --dumb-side-peek-bg: ${duo(tone("base-100", 34), smoked(61, 66))};
    --dumb-side-line: ${tone("base-content", 12)};
    --dumb-side-filter: blur(5px) saturate(1.9) contrast(0.7) brightness(1.08);
    --dumb-side-edge:
      inset 1px 1px 0 ${duo(white(0.95), white(0.22))}, inset -1px -1px 0 ${duo(black(0.1), black(0.35))},
      inset 0 0 0 1px ${duo(white(0.35), white(0.05))}, 0 0 0 1px ${duo(black(0.07), black(0.4))};
    --dumb-side-shadow: 0 14px 36px -13px ${duo(navy(0.35), black(0.7))}, 0 2px 6px ${duo(navy(0.1), black(0.35))};
    --dumb-side-peek-shadow: 0 24px 56px -13px ${duo(navy(0.45), black(0.8))}, 0 4px 10px ${duo(navy(0.14), black(0.4))};
    --dumb-side-group-bg: ${duo(tone("base-100", 26), tone("base-content", 8))};
    --dumb-side-layer-edge:
      inset 0 1px 0 ${duo(white(0.9), white(0.12))}, inset 0 -1px 0 ${duo(black(0.04), black(0.2))},
      0 0 0 1px ${duo(tone("base-content", 6), white(0.04))};
    --dumb-side-active-bg: ${duo(
  `color-mix(in oklab, var(--color-primary) 22%, ${tone("base-100", 78)})`,
  `color-mix(in oklab, var(--color-primary) 38%, ${tone("base-100", 46)})`
)};
    --dumb-side-active-edge: inset 0 1px 0 ${duo(white(0.9), white(0.2))}, 0 1px 3px ${duo(navy(0.16), black(0.4))};
    --dumb-side-text: ${tone("base-content", 94)};
`;
var STYLES = `
@layer theme, base, components, utilities;
@layer components {
  /* \u0420\u0430\u0441\u043F\u043E\u0440\u043A\u0430: \u0434\u0435\u0440\u0436\u0438\u0442 \u0448\u0438\u0440\u0438\u043D\u0443 \u0432 \u043F\u043E\u0442\u043E\u043A\u0435, \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u0430 \u043B\u0435\u0436\u0438\u0442 \u043F\u043E\u0432\u0435\u0440\u0445 \u043D\u0435\u0451. \u0420\u0430\u0437\u043C\u0435\u0440\u044B \u043F\u0440\u0438\u0445\u043E\u0434\u044F\u0442 \u0441\u043D\u0430\u0440\u0443\u0436\u0438,
     \u0432\u043D\u0443\u0442\u0440\u0438 \u0436\u0438\u0432\u0443\u0442 \u043F\u043E\u0434 \u0438\u043C\u0435\u043D\u0430\u043C\u0438 \u0441 \u043F\u043E\u0434\u0447\u0451\u0440\u043A\u0438\u0432\u0430\u043D\u0438\u0435\u043C \u2014 \u0437\u0430\u0434\u0430\u0442\u044C \u0438\u0445 \u043C\u043E\u0436\u043D\u043E \u043D\u0430 \u043B\u044E\u0431\u043E\u043C \u043F\u0440\u0435\u0434\u043A\u0435 */
  .dumb-side {
    --_wide: var(--dumb-side-wide, 16rem);
    --_rail: var(--dumb-side-rail, 4rem);
    --_gap: var(--dumb-side-gap, 0.5rem);
    /* \u0421\u043A\u0440\u0443\u0433\u043B\u0435\u043D\u0438\u044F \u2014 \u0434\u0435\u043B\u043E \u0442\u0435\u043C\u044B: \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E \u0431\u0435\u0440\u0443\u0442\u0441\u044F \u0435\u0451 \u0442\u043E\u043A\u0435\u043D\u044B daisyUI, \u0431\u0435\u0437 \u0442\u0435\u043C\u044B \u2014 \u0437\u0430\u043F\u0430\u0441\u043D\u044B\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u044F */
    --_radius: var(--dumb-side-radius, var(--radius-box, 1.25rem));
    --_row-radius: var(--dumb-side-row-radius, var(--radius-field, 0.625rem));
    --_group-radius: var(--dumb-side-group-radius, var(--radius-box, 0.75rem));
    /* \u041F\u043E\u043B\u0435 \u043A\u043E\u043B\u043E\u043D\u043A\u0438: \u0441\u0442\u0440\u043E\u043A\u0430 \u0440\u0435\u0439\u043A\u0438 \u2014 \u043A\u0432\u0430\u0434\u0440\u0430\u0442 2.5rem \u043F\u043E \u0435\u0451 \u043E\u0441\u0438, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0437\u043D\u0430\u0447\u043E\u043A \u0441\u0442\u043E\u0438\u0442 \u043D\u0430 \u043E\u0434\u043D\u043E\u0439
       \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u0438 \u0438 \u0432 \u0440\u0435\u0439\u043A\u0435, \u0438 \u0432 \u0440\u0430\u0437\u0432\u0451\u0440\u043D\u0443\u0442\u043E\u043C \u043C\u0435\u043D\u044E \u043F\u0440\u0438 \u043B\u044E\u0431\u043E\u0439 \u0448\u0438\u0440\u0438\u043D\u0435 \u0440\u0435\u0439\u043A\u0438 */
    --_pad: calc((var(--_rail) - 2.5rem) / 2);
    --_dur: 260ms;
    --_ease: cubic-bezier(0.16, 1, 0.3, 1);
    --_spring: linear(0, 0.35 12%, 0.78 26%, 1.02 40%, 1.06 52%, 1.02 70%, 1);
    ${DENSE}
    flex: none;
    width: calc(var(--_wide) + 2 * var(--_gap));
    background: var(--color-base-200);
    transition: width var(--_dur) var(--_ease);
  }
  .dumb-side:is([data-rail], [data-peek]) { width: calc(var(--_rail) + 2 * var(--_gap)) }
  @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) and (color: light-dark(#000, #fff)) {
    .dumb-side[data-glass] { ${GLASS} }
    /* \u041F\u0440\u043E\u0441\u0438\u043B\u0438 \u043C\u0435\u043D\u044C\u0448\u0435 \u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u0438 \u0438\u043B\u0438 \u0431\u043E\u043B\u044C\u0448\u0435 \u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442\u0430 \u2014 \u0442\u0430 \u0436\u0435 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u0430, \u043D\u043E \u043F\u043B\u043E\u0442\u043D\u0430\u044F */
    @media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
      .dumb-side[data-glass] {
        ${DENSE}
        --dumb-side-active-bg: ${duo(
  "color-mix(in oklab, var(--color-primary) 14%, var(--color-base-100))",
  "color-mix(in oklab, var(--color-primary) 26%, var(--color-base-100))"
)};
      }
    }
  }
  /* \u041F\u044F\u0442\u043D\u0430 \u043F\u043E\u0434 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u043E\u0439 \u0441\u0442\u043E\u044F\u0442 \u0432 \u043E\u043A\u043D\u0435, \u043A\u0430\u043A \u0438 \u043E\u043D\u0430, \u0445\u043E\u0442\u044F \u0440\u0430\u0441\u043F\u043E\u0440\u043A\u0430 \u0432\u044B\u0441\u043E\u0442\u043E\u0439 \u0441\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0443 */
  .dumb-side::before {
    content: '';
    position: sticky;
    top: 0;
    display: block;
    height: 100vh;
    background: var(--dumb-side-wall);
  }

  .dumb-side-plate {
    position: fixed;
    inset: var(--_gap) auto var(--_gap) var(--_gap);
    z-index: var(--dumb-side-z, 40);
    display: flex;
    flex-direction: column;
    width: var(--_wide);
    overflow: hidden;
    border-radius: var(--_radius);
    background: var(--dumb-side-bg);
    color: var(--color-base-content);
    -webkit-backdrop-filter: var(--dumb-side-filter);
    backdrop-filter: var(--dumb-side-filter);
    box-shadow: var(--dumb-side-edge), var(--dumb-side-shadow);
    transition:
      width var(--_dur) var(--_ease),
      background-color var(--_dur) ease-out,
      box-shadow var(--_dur) ease-out;
  }
  /* \u0426\u0432\u0435\u0442 \u0432\u043D\u0443\u0442\u0440\u0438 \u0441\u0442\u0435\u043A\u043B\u0430: \u043D\u0430\u0434 \u0437\u0430\u043B\u0438\u0432\u043A\u043E\u0439, \u043F\u043E\u0434 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u044B\u043C. \u0412 rem \u043E\u0442 \u0443\u0433\u043B\u0430 \u2014 \u043F\u0440\u0438 \u0441\u043C\u0435\u043D\u0435 \u0448\u0438\u0440\u0438\u043D\u044B \u0441\u0442\u043E\u0438\u0442 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435 */
  .dumb-side-plate::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--dumb-side-tint);
    pointer-events: none;
  }
  .dumb-side[data-rail] .dumb-side-plate { width: var(--_rail) }
  .dumb-side[data-peek] .dumb-side-plate {
    background: var(--dumb-side-peek-bg);
    box-shadow: var(--dumb-side-edge), var(--dumb-side-peek-shadow);
  }

  .dumb-side-top {
    position: relative;
    flex: none;
    display: flex;
    align-items: center;
    height: 3rem;
    padding: 0 var(--_pad);
  }
  .dumb-side-top::after {
    content: '';
    position: absolute;
    inset: auto var(--_pad) 0;
    height: 1px;
    background: var(--dumb-side-line);
  }
  /* \u041A\u043D\u043E\u043F\u043A\u0430 \u043D\u0435 \u0443\u0436\u0435 \u0441\u0442\u0440\u043E\u043A\u0438 \u0440\u0435\u0439\u043A\u0438: \u0441\u0432\u043E\u0451 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0435 \u0440\u044F\u0434\u043E\u043C \u0441 \u043D\u0435\u0439 \u0443\u0445\u043E\u0434\u0438\u0442 \u043F\u043E\u0434 \u043A\u0440\u0430\u0439, \u0430 \u043D\u0435 \u0436\u043C\u0451\u0442 \u0437\u043D\u0430\u0447\u043E\u043A */
  .dumb-side-top > .dumb-side-row { flex: 1 1 0; width: auto; min-width: 2.5rem }
  /* \u0417\u043D\u0430\u043A \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F: \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u0441\u0442\u0440\u043E\u043A\u0443, \u043A\u043D\u043E\u043F\u043A\u0430 \u0441\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u043D\u0438\u044F \u043F\u0440\u0438 \u043D\u0451\u043C \u2014 \u0437\u043D\u0430\u0447\u043E\u043A \u0441\u043F\u0440\u0430\u0432\u0430, \u0432 \u0440\u0435\u0439\u043A\u0435 \u043D\u0435 \u043D\u0430\u0436\u0438\u043C\u0430\u0435\u0442\u0441\u044F */
  .dumb-side-brand { flex: 1 1 0; min-width: 0 }
  .dumb-side-top > .dumb-side-row.dumb-side-toggle { flex: none; width: 2.25rem; min-width: 0; justify-content: center; padding: 0 }
  .dumb-side[data-rail] .dumb-side-toggle { pointer-events: none }
  .dumb-side-extra { flex: none }
  .dumb-side[data-rail] .dumb-side-extra { pointer-events: none }

  .dumb-side-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow: hidden auto;
    scroll-behavior: smooth;
    padding: 0.5rem 0 2.5rem var(--_pad);
    /* \u0441\u0442\u0440\u043E\u043A\u0438 \u0443 \u043A\u0440\u0430\u0451\u0432 \u0443\u0445\u043E\u0434\u044F\u0442 \u0432 \u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u044C \u2014 \u0432\u0438\u0434\u043D\u043E, \u0447\u0442\u043E \u0441\u043F\u0438\u0441\u043E\u043A \u043F\u0440\u043E\u0434\u043E\u043B\u0436\u0430\u0435\u0442\u0441\u044F */
    mask-image: linear-gradient(to bottom, transparent, #000 0.5rem, #000 calc(100% - 2.5rem), transparent);
  }
  .dumb-side-scroll::-webkit-scrollbar { width: 6px }
  .dumb-side-scroll::-webkit-scrollbar-thumb { border-radius: 3px; background: transparent }
  .dumb-side-plate:is(:hover, :focus-within) .dumb-side-scroll::-webkit-scrollbar-thumb { background: ${tone("base-content", 40)} }
  .dumb-side-scroll::-webkit-scrollbar-thumb:hover { background: ${tone("base-content", 60)} }
  @supports not selector(::-webkit-scrollbar) {
    .dumb-side-scroll { scrollbar-width: thin; scrollbar-color: transparent transparent }
    .dumb-side-plate:is(:hover, :focus-within) .dumb-side-scroll { scrollbar-color: ${tone("base-content", 40)} transparent }
  }
  /* \u0428\u0438\u0440\u0438\u043D\u0430 \u0437\u0430\u0434\u0430\u043D\u0430 \u044F\u0432\u043D\u043E, \u0430 \u043D\u0435 \xAB\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043E\u0441\u0442\u0430\u043D\u0435\u0442\u0441\u044F\xBB: \u043F\u043E\u043B\u043E\u0441\u0430 \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438 \u0432 \u043E\u0434\u043D\u0438\u0445 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0430\u0445 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442
     \u043C\u0435\u0441\u0442\u043E, \u0432 \u0434\u0440\u0443\u0433\u0438\u0445 \u043D\u0435\u0442, \u0438 \u0441\u0434\u0432\u0438\u0433\u0430\u043B\u0430 \u0431\u044B \u0437\u043D\u0430\u0447\u043A\u0438 \u0441 \u043E\u0441\u0438 */
  .dumb-side-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: calc(var(--_wide) - 2 * var(--_pad));
  }
  /* \u0415\u0434\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043A\u0440\u0430\u0439 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u044B. \u0421\u043F\u0438\u0441\u043E\u043A \u043C\u0435\u043D\u044F\u0435\u0442 \u0448\u0438\u0440\u0438\u043D\u0443 \u043E\u0434\u043D\u0438\u043C \u0448\u0430\u0433\u043E\u043C \u2014 \u043F\u0440\u0438 \u0440\u0430\u0441\u043A\u0440\u044B\u0442\u0438\u0438 \u0441\u0440\u0430\u0437\u0443, \u043F\u0440\u0438 \u0441\u0432\u043E\u0440\u0430\u0447\u0438\u0432\u0430\u043D\u0438\u0438
     \u043A\u043E\u0433\u0434\u0430 \u043A\u0440\u0430\u0439 \u0443\u0436\u0435 \u0434\u043E\u0435\u0445\u0430\u043B: \u043F\u043B\u0430\u0432\u043D\u0430\u044F \u0448\u0438\u0440\u0438\u043D\u0430 \u0432\u0435\u0440\u0441\u0442\u0430\u043B\u0430 \u0431\u044B \u0432\u0441\u0435 \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u043D\u0430 \u043A\u0430\u0436\u0434\u043E\u043C \u043A\u0430\u0434\u0440\u0435 */
  .dumb-side[data-rail] .dumb-side-list { width: calc(var(--_rail) - 2 * var(--_pad)) }
  /* \u0412\u0435\u0440\u0445 \u0438 \u043D\u0438\u0437 \u2014 \u0442\u0430\u043A \u0436\u0435: \u0437\u043D\u0430\u043A \u0438 \u043F\u043E\u0434\u043F\u0438\u0441\u044C \u0443 \u043D\u0435\u0433\u043E \u043D\u0435 \u0443\u0436\u0438\u043C\u0430\u044E\u0442\u0441\u044F \u043D\u0430 \u0445\u043E\u0434\u0443 */
  .dumb-side-plate > :is(.dumb-side-top, .dumb-side-bottom) { box-sizing: border-box; width: var(--_wide) }
  .dumb-side[data-rail] .dumb-side-plate > :is(.dumb-side-top, .dumb-side-bottom) { width: var(--_rail) }
  .dumb-side[data-rail] :is(.dumb-side-list, .dumb-side-top, .dumb-side-bottom) { transition: width 0s var(--_dur) }

  /* \u0421\u0442\u0440\u043E\u043A\u0430 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0435 \u043D\u0435 \u0440\u0435\u0436\u0435\u0442: \u0441\u0447\u0451\u0442\u0447\u0438\u043A \u0443 \u0437\u043D\u0430\u0447\u043A\u0430 \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u0435\u0451 \u043A\u0440\u0430\u0439. \u041F\u043E\u0434\u043F\u0438\u0441\u044C \u0440\u0435\u0436\u0435\u0442 \u0441\u0435\u0431\u044F \u0441\u0430\u043C\u0430 */
  .dumb-side-row {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-width: 0;
    height: 2.25rem;
    padding: 0 10px;
    border-radius: var(--_row-radius);
    font-size: 0.875rem;
    line-height: 1.25rem;
    font-weight: 500;
    text-align: left;
    white-space: nowrap;
    color: var(--dumb-side-text);
    cursor: pointer;
    transition: background-color 0.15s, color 0.15s;
  }
  .dumb-side-row:hover { background: ${tone("base-content", 7)}; color: var(--color-base-content) }
  .dumb-side-row:active { background: ${tone("base-content", 12)} }
  .dumb-side-row:focus-visible { outline: 2px solid var(--color-primary); outline-offset: -2px }
  /* 1em \u0432\u043D\u0443\u0442\u0440\u0438 \u2014 20px: \u0437\u043D\u0430\u0447\u043A\u0443 Iconify \u0441\u0432\u043E\u0439 \u0440\u0430\u0437\u043C\u0435\u0440 \u043D\u0435 \u043D\u0443\u0436\u0435\u043D */
  .dumb-side-icon {
    position: relative;
    flex: none;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    font-size: 20px;
    line-height: 1;
    color: var(--dumb-side-icon);
    transition: color 0.15s;
  }
  .dumb-side-icon > :is(img, svg) { display: block; max-width: 100%; max-height: 100%; object-fit: contain }
  .dumb-side-row:hover .dumb-side-icon { color: ${tone("base-content", 86)} }
  .dumb-side-label { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis }
  /* \u0427\u0435\u0433\u043E \u0432 \u0440\u0435\u0439\u043A\u0435 \u043D\u0435\u0442, \u0441\u0442\u043E\u0438\u0442 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435 \u0438 \u043D\u0435 \u0433\u0430\u0441\u043D\u0435\u0442: \u043E\u0442\u043A\u0440\u044B\u0432\u0430\u0435\u0442 \u0438 \u043F\u0440\u044F\u0447\u0435\u0442 \u0435\u0433\u043E \u043A\u0440\u0430\u0439 \u2014 \u043F\u043B\u0430\u0441\u0442\u0438\u043D\u044B \u0438\u043B\u0438 \u0433\u0440\u0443\u043F\u043F\u044B.
     \u041F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u043E\u0441\u0442\u044C \u2014 \u043A\u043E\u0433\u0434\u0430 \u043A\u0440\u0430\u0439 \u0443\u0436\u0435 \u0434\u043E\u0435\u0445\u0430\u043B, \u0447\u0442\u043E\u0431\u044B \u0432 \u0440\u0435\u0439\u043A\u0443 \u043D\u0435 \u0442\u043E\u0440\u0447\u0430\u043B\u0438 \u043D\u0430\u0447\u0430\u043B\u0430 \u0441\u043B\u043E\u0432 */
  .dumb-side-chevron { transition: rotate 0.2s var(--_ease) }
  /* \u041C\u043D\u043E\u0433\u043E\u0442\u043E\u0447\u0438\u0435 \u2014 \u043A\u043E\u0433\u0434\u0430 \u0440\u0430\u0441\u043A\u0440\u044B\u043B\u0438\u0441\u044C: \u043D\u0430 \u0445\u043E\u0434\u0443 \u043E\u043D\u043E \u043C\u0435\u043B\u044C\u043A\u0430\u043B\u043E \u0431\u044B \u0443 \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u043F\u0443\u043D\u043A\u0442\u0430 */
  .dumb-side-label { transition: text-overflow 0s var(--_dur) allow-discrete }
  .dumb-side[data-rail] .dumb-side-label { text-overflow: clip }
  .dumb-side[data-rail] :is(.dumb-side-label, .dumb-side-chevron, .dumb-side-fade) {
    opacity: 0;
    transition: opacity 0s var(--_dur);
  }
  /* \u0422\u0435\u043A\u0441\u0442 \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u043F\u0443\u043D\u043A\u0442\u0430 \u2014 \u0446\u0432\u0435\u0442\u043E\u043C \u0442\u0435\u043C\u044B, \u0430 \u043D\u0435 primary: \u0442\u043E\u043C\u0443 \u043D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442\u0430. \u0410\u043A\u0446\u0435\u043D\u0442 \u043D\u0435\u0441\u0443\u0442 \u0444\u043E\u043D \u0438 \u0437\u043D\u0430\u0447\u043E\u043A */
  .dumb-side-row[aria-current='page'] {
    background: var(--dumb-side-active-bg);
    box-shadow: var(--dumb-side-active-edge);
    color: var(--color-base-content);
    font-weight: 600;
  }
  .dumb-side-row[aria-current='page'] .dumb-side-icon {
    color: color-mix(in oklab, var(--color-primary) 60%, var(--color-base-content));
  }
  /* \u041D\u0435\u0439\u0442\u0440\u0430\u043B\u044C\u043D\u044B\u0439, \u0430 \u043D\u0435 \u043A\u0440\u0430\u0441\u043D\u044B\u0439: \u044D\u0442\u043E \u043A\u043E\u043B\u0438\u0447\u0435\u0441\u0442\u0432\u043E, \u043D\u0435 \u0442\u0440\u0435\u0432\u043E\u0433\u0430. \u041F\u0440\u0438\u0436\u0430\u0442 \u043F\u0440\u0430\u0432\u044B\u043C \u043A\u0440\u0430\u0435\u043C: \u0440\u0430\u0441\u0442\u0451\u0442
     \u043A \u0437\u043D\u0430\u0447\u043A\u0443, \u0438\u043D\u0430\u0447\u0435 99+ \u0437\u0430\u043A\u0440\u044B\u0432\u0430\u043B \u0431\u044B \u043D\u0430\u0447\u0430\u043B\u043E \u043F\u043E\u0434\u043F\u0438\u0441\u0438 */
  .dumb-side-badge {
    position: absolute;
    top: -7px;
    right: -7px;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 9999px;
    background: var(--color-base-content);
    color: var(--color-base-100);
    box-shadow: 0 0 0 1.5px var(--color-base-100);
    font-size: 10px;
    font-weight: 700;
    line-height: 16px;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }

  /* \u0420\u0430\u0441\u043A\u0440\u044B\u0442\u0430\u044F \u0433\u0440\u0443\u043F\u043F\u0430 \u2014 \u043D\u0430 \u043E\u0431\u0449\u0435\u0439 \u043F\u043E\u0434\u043B\u043E\u0436\u043A\u0435; \u0432 \u0440\u0435\u0439\u043A\u0435 \u043E\u043D\u0430 \u0441\u0443\u0436\u0430\u0435\u0442\u0441\u044F \u0432 \u043A\u0430\u043F\u0441\u0443\u043B\u0443 \u0432\u043E\u043A\u0440\u0443\u0433 \u0437\u043D\u0430\u0447\u043A\u043E\u0432 */
  .dumb-side-group {
    width: calc(var(--_wide) - 2 * var(--_pad));
    border-radius: var(--_group-radius);
    overflow-x: clip;
    transition: background-color 0.2s, width var(--_dur) var(--_ease);
  }
  /* \u0415\u0434\u0435\u0442 \u0440\u0430\u043C\u043A\u0430 \u0433\u0440\u0443\u043F\u043F\u044B, \u0430 \u0441\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0435 \u0434\u0435\u0440\u0436\u0438\u0442 \u043F\u043E\u043B\u043D\u0443\u044E \u0448\u0438\u0440\u0438\u043D\u0443 \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u2014 \u0440\u0430\u043C\u043A\u0430 \u0435\u0433\u043E \u0440\u0435\u0436\u0435\u0442, \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u043D\u0435 \u0432\u0435\u0440\u0441\u0442\u0430\u044E\u0442\u0441\u044F.
     \u0412 \u043F\u043E\u043A\u043E\u0435 \u0440\u0435\u0439\u043A\u0430 \u043D\u0435 \u0440\u0435\u0436\u0435\u0442: \u0441\u0447\u0451\u0442\u0447\u0438\u043A \u0432\u043B\u043E\u0436\u0435\u043D\u043D\u043E\u0433\u043E \u043F\u0443\u043D\u043A\u0442\u0430 \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043D\u0435\u0451 */
  .dumb-side[data-rail] .dumb-side-group {
    width: calc(var(--_rail) - 2 * var(--_pad));
    overflow-x: visible;
    transition: background-color 0.2s, width var(--_dur) var(--_ease), overflow-x 0s var(--_dur) allow-discrete;
  }
  .dumb-side-group > .dumb-side-head { width: calc(var(--_wide) - 2 * var(--_pad)) }
  .dumb-side-panel > ul { width: calc(var(--_wide) - 2 * var(--_pad) - 0.5rem) }
  .dumb-side[data-rail] .dumb-side-group > .dumb-side-head,
  .dumb-side[data-rail] .dumb-side-panel > ul { width: 100%; transition: width 0s var(--_dur) }
  /* \u041F\u043E\u0434\u0441\u0432\u0435\u0442\u043A\u0430 \u0442\u0435\u043A\u0443\u0449\u0435\u0433\u043E \u043F\u0443\u043D\u043A\u0442\u0430 \u0432\u043D\u0435 \u0433\u0440\u0443\u043F\u043F \u0441\u0443\u0436\u0430\u0435\u0442\u0441\u044F \u0442\u0430\u043A \u0436\u0435 */
  .dumb-side-list .dumb-side-row[aria-current='page'] {
    width: calc(var(--_wide) - 2 * var(--_pad));
    transition: background-color 0.15s, color 0.15s, width var(--_dur) var(--_ease);
  }
  .dumb-side[data-rail] .dumb-side-list .dumb-side-row[aria-current='page'] { width: calc(var(--_rail) - 2 * var(--_pad)) }
  .dumb-side .dumb-side-panel .dumb-side-row[aria-current='page'] { width: 100% }
  .dumb-side-group[data-open] { background: var(--dumb-side-group-bg); box-shadow: var(--dumb-side-layer-edge) }
  li:has(> .dumb-side-group[data-open]) + li > .dumb-side-group[data-open] { margin-top: 4px }
  .dumb-side-group[data-open] > .dumb-side-head { color: var(--dumb-side-text-dim) }
  .dumb-side-group[data-active]:not([data-open]) > .dumb-side-head { color: var(--color-base-content); font-weight: 600 }
  .dumb-side-group[data-active]:not([data-open]) > .dumb-side-head .dumb-side-icon {
    color: color-mix(in oklab, var(--color-primary) 60%, var(--color-base-content));
  }
  .dumb-side-chevron { flex: none; display: block; width: 1rem; height: 1rem; color: var(--dumb-side-icon) }
  .dumb-side-group[data-open] > .dumb-side-head .dumb-side-chevron { rotate: 180deg }
  /* visibility \u0443\u0431\u0438\u0440\u0430\u0435\u0442 \u0437\u0430\u043A\u0440\u044B\u0442\u044B\u0435 \u0441\u0441\u044B\u043B\u043A\u0438 \u0438\u0437 \u043E\u0431\u0445\u043E\u0434\u0430 Tab. minmax(0, \u2026): \u0438\u043D\u0430\u0447\u0435 \u043A\u043E\u043B\u043E\u043D\u043A\u0430 \u0440\u0430\u0441\u0442\u044F\u043D\u0435\u0442\u0441\u044F
     \u043F\u043E \u0441\u0430\u043C\u043E\u0439 \u0434\u043B\u0438\u043D\u043D\u043E\u0439 \u043F\u043E\u0434\u043F\u0438\u0441\u0438 \u0438 \u0432\u044B\u043B\u0435\u0437\u0435\u0442 \u0438\u0437 \u0440\u0435\u0439\u043A\u0438 */
  .dumb-side-panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: 0fr;
    padding-left: 0.5rem;
    visibility: hidden;
    transition: grid-template-rows 0.2s var(--_ease), visibility 0s 0.2s;
  }
  .dumb-side-group[data-open] > .dumb-side-panel { grid-template-rows: 1fr; visibility: visible; transition-delay: 0s }
  /* \u0420\u0435\u0436\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u043E \u0432\u044B\u0441\u043E\u0442\u0435: \u0441\u043F\u0440\u0430\u0432\u0430 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u043F\u043E\u043B\u0435 \u2014 \u0441\u0447\u0451\u0442\u0447\u0438\u043A \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u0441\u0442\u0440\u043E\u043A\u0443 \u0440\u0435\u0439\u043A\u0438. \u0418\u043C\u0435\u043D\u043D\u043E overflow: clip, \u0430 \u043D\u0435
     clip-path: \u0442\u043E\u0442 \u043F\u0440\u044F\u0447\u0435\u0442 \u043B\u0438\u0448\u044C \u0440\u0438\u0441\u043E\u0432\u0430\u043D\u0438\u0435, \u0438 \u043F\u0443\u043D\u043A\u0442\u044B \u0437\u0430\u043A\u0440\u044B\u0442\u043E\u0439 \u0433\u0440\u0443\u043F\u043F\u044B \u0432\u043D\u0438\u0437\u0443 \u043C\u0435\u043D\u044E \u0443\u0434\u043B\u0438\u043D\u044F\u043B\u0438 \u0435\u0433\u043E \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0443 \u043F\u0443\u0441\u0442\u043E\u0442\u043E\u0439 */
  .dumb-side-panel > ul {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    min-height: 0;
    overflow-x: visible;
    overflow-y: clip;
  }

  /* \u041F\u0443\u043D\u043A\u0442, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0442\u0430\u0449\u0430\u0442 (\u043A\u0443\u0440\u0441\u043E\u0440 \u0435\u043C\u0443 \u0441\u0442\u0430\u0432\u0438\u0442 \u0441\u043E\u0440\u0442\u0438\u0440\u043E\u0432\u043A\u0430): \u043D\u0435\u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u044B\u0439 \u2014 \u043F\u043E\u0434 \u043D\u0438\u043C \u043F\u0440\u043E\u0435\u0437\u0436\u0430\u044E\u0442 \u0441\u043E\u0441\u0435\u0434\u0438 */
  .dumb-side-list li[style*='grabbing'] { border-radius: var(--_group-radius); background: var(--color-base-100) }
  .dumb-side-list li[style*='grabbing'] .dumb-side-row { cursor: grabbing }
  /* \u041F\u043E\u043A\u0430 \u043F\u0443\u043D\u043A\u0442 \u0434\u0435\u0440\u0436\u0430\u0442, \u0441\u043F\u0438\u0441\u043E\u043A \u043D\u0435 \u0440\u0435\u0436\u0435\u0442 \u0435\u0433\u043E \u043F\u043E \u0432\u044B\u0441\u043E\u0442\u0435. \u26A0\uFE0F \u041D\u0435 :has(> li[style*=\u2026]): \u0438\u0437-\u0437\u0430 \u043D\u0435\u0433\u043E \u0437\u0430\u043F\u0438\u0441\u044C \u0432 style \u0443
     \u043B\u044E\u0431\u043E\u0433\u043E \u0443\u0437\u043B\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \u043F\u0435\u0440\u0435\u0441\u0447\u0438\u0442\u044B\u0432\u0430\u0435\u0442 \u0441\u0442\u0438\u043B\u044C \u0432\u0441\u0435\u0433\u043E \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0430 (7 \u0442\u044B\u0441\u044F\u0447 \u0443\u0437\u043B\u043E\u0432 \u2014 35 \u043C\u0441 \u043D\u0430 \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u0435 \u043C\u044B\u0448\u0438) */
  .dumb-side-panel > ul:active { overflow-y: visible }

  .dumb-side-bottom { flex: none; padding: 0.5rem var(--_pad) 0.625rem; border-top: 1px solid var(--dumb-side-line) }

  /* \u0414\u041E\u041A: \u0440\u0435\u0439\u043A\u0430 \u0441\u0442\u043E\u0438\u0442 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435. \u0417\u043D\u0430\u0447\u043E\u043A \u043F\u043E\u0434 \u043A\u0443\u0440\u0441\u043E\u0440\u043E\u043C \u043F\u043E\u0434\u0440\u0430\u0441\u0442\u0430\u0435\u0442, \u0441\u043E\u0441\u0435\u0434\u0438 \u2014 \u0447\u0443\u0442\u044C; \u0440\u044F\u0434 \u043D\u0435 \u0435\u0434\u0435\u0442 */
  .dumb-side[data-dock] .dumb-side-icon { transition: color 0.15s, scale 0.18s var(--_ease) }
  .dumb-side[data-dock] .dumb-side-list > [data-dumb-near] .dumb-side-icon { scale: 1.1 }
  .dumb-side[data-dock] .dumb-side-row[data-dumb-tip] > .dumb-side-icon { scale: 1.35 }
  .dumb-side[data-dock] .dumb-side-group[data-fly] > .dumb-side-head { background: ${tone("base-content", 12)} }
  .dumb-side[data-dock] .dumb-side-group[data-active] > .dumb-side-head {
    background: var(--dumb-side-active-bg);
    box-shadow: var(--dumb-side-active-edge);
  }

  /* \u041F\u043E\u0434\u043F\u0438\u0441\u044C \u0438 \u043E\u043A\u043E\u0448\u043A\u043E \u2014 \u0432 \u0432\u0435\u0440\u0445\u043D\u0435\u043C \u0441\u043B\u043E\u0435: \u043A\u0440\u0430\u0439 \u0440\u0435\u0439\u043A\u0438 \u0438 \u0435\u0451 \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0430 \u0438\u0445 \u043D\u0435 \u0440\u0435\u0436\u0443\u0442 */
  .dumb-side-row[data-dumb-tip]:not(.dumb-side-head) { anchor-name: --dumb-side-tip }
  .dumb-side-tip:popover-open, .dumb-side-panel:popover-open {
    position: fixed;
    inset: auto;
    margin: 0 0 0 0.75rem;
    border: 0;
    position-area: right span-all;
    align-self: anchor-center;
    background: var(--dumb-side-fly-bg, var(--color-base-100));
    /* \u0411\u0435\u0437 \u0441\u0432\u043E\u0435\u0433\u043E \u0446\u0432\u0435\u0442\u0430 \u2014 \u043A\u0430\u043A \u0443 \u043C\u0435\u043D\u044E: \u043D\u0435\u0432\u0435\u0440\u043D\u043E\u0435 \u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435 \u043F\u0435\u0440\u0435\u043C\u0435\u043D\u043D\u043E\u0439 \u043F\u0440\u043E\u0441\u0442\u043E \u043D\u0430\u0441\u043B\u0435\u0434\u0443\u0435\u0442\u0441\u044F */
    --color-base-content: var(--dumb-side-fly-text);
    color: var(--color-base-content);
    -webkit-backdrop-filter: var(--dumb-side-fly-filter, none);
    backdrop-filter: var(--dumb-side-fly-filter, none);
    box-shadow: var(--dumb-side-fly-shadow, 0 0 0 1px ${tone("base-content", 12)}, 0 12px 32px -8px rgb(0 0 0 / 0.35));
    transform-origin: left center;
    transition: opacity 0.08s ease-out, scale 0.34s var(--_spring);
    @starting-style { opacity: 0; scale: 0.9 }
  }
  /* \u0421\u0440\u0430\u0437\u0443 \u0437\u0430 \u0441\u043E\u0441\u0435\u0434\u043D\u0438\u043C \u043E\u043A\u043E\u0448\u043A\u043E \u0432\u0441\u0442\u0430\u0451\u0442 \u0433\u043E\u0442\u043E\u0432\u044B\u043C: \u0438\u043D\u0430\u0447\u0435 \u043F\u0440\u043E\u0435\u0437\u0434 \u0432\u0434\u043E\u043B\u044C \u0440\u0435\u0439\u043A\u0438 \u043C\u0438\u0433\u0430\u0435\u0442 */
  .dumb-side[data-dock] .dumb-side-panel[data-warm]:popover-open {
    transition: none;
    & li { animation: none }
  }
  .dumb-side-tip {
    position-anchor: --dumb-side-tip;
    padding: 0.375rem 0.75rem;
    border-radius: var(--_row-radius);
    font-size: 0.875rem;
    line-height: 1.25rem;
    font-weight: 500;
    white-space: nowrap;
    pointer-events: none;
  }
  /* \u0425\u0432\u043E\u0441\u0442\u0438\u043A \u043A \u0441\u0432\u043E\u0435\u043C\u0443 \u0437\u043D\u0430\u0447\u043A\u0443 \u2014 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u043C \u0443\u0437\u043B\u043E\u043C \u0432\u0435\u0440\u0445\u043D\u0435\u0433\u043E \u0441\u043B\u043E\u044F: \u043E\u043A\u043E\u0448\u043A\u043E \u0443 \u043A\u0440\u0430\u044F \u043E\u043A\u043D\u0430 \u0441\u0434\u0432\u0438\u0433\u0430\u0435\u0442\u0441\u044F, \u0430 \u043E\u043D \u0441\u0442\u043E\u0438\u0442 \u0443 \u0437\u043D\u0430\u0447\u043A\u0430 */
  .dumb-side-tail:popover-open {
    position: fixed;
    inset: auto;
    margin: 0 0 0 0.75rem;
    width: 0.75rem;
    height: 1.5rem;
    padding: 0;
    border: 0;
    position-anchor: --dumb-side-head;
    position-area: right;
    align-self: anchor-center;
    background: var(--dumb-side-fly-bg, var(--color-base-100));
    -webkit-backdrop-filter: var(--dumb-side-fly-filter, none);
    backdrop-filter: var(--dumb-side-fly-filter, none);
    clip-path: polygon(100% 0, 0 50%, 100% 100%);
    pointer-events: none;
  }
  .dumb-side-group { anchor-scope: --dumb-side-head }
  .dumb-side-head { anchor-name: --dumb-side-head }
  .dumb-side[data-dock] .dumb-side-panel {
    position-anchor: --dumb-side-head;
    margin-left: 1.5rem;
    padding: 1rem 0.875rem 0.875rem;
    border-radius: 1.75rem;
    overflow: visible;
  }
  .dumb-side-panel:popover-open { display: block; width: max-content; visibility: visible }
  /* \u041C\u043E\u0441\u0442\u0438\u043A \u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u0437\u043E\u0440: \u043A\u0443\u0440\u0441\u043E\u0440 \u043F\u043E \u0434\u043E\u0440\u043E\u0433\u0435 \u043A \u043E\u043A\u043E\u0448\u043A\u0443 \u0433\u0440\u0443\u043F\u043F\u0443 \u043D\u0435 \u0442\u0435\u0440\u044F\u0435\u0442 */
  .dumb-side-panel:popover-open::before { content: ''; position: absolute; inset: 0 100% 0 -1.5rem }
  .dumb-side-fly-title {
    padding-bottom: 0.75rem;
    font-size: 1.0625rem;
    line-height: 1.375rem;
    font-weight: 600;
    text-align: center;
  }
  /* \u041F\u0430\u043F\u043A\u0430: \u0446\u0432\u0435\u0442\u043D\u044B\u0435 \u043F\u043B\u0438\u0442\u043A\u0438 \u0441 \u0431\u0435\u043B\u044B\u043C \u0437\u043D\u0430\u0447\u043A\u043E\u043C \u0438 \u043F\u043E\u0434\u043F\u0438\u0441\u044C\u044E, \u0434\u043E \u0447\u0435\u0442\u044B\u0440\u0451\u0445 \u0432 \u0440\u044F\u0434 */
  .dumb-side[data-dock] .dumb-side-panel > ul {
    flex-flow: row wrap;
    gap: 0.25rem 0;
    width: auto;
    max-width: 24rem;
    overflow: visible;
  }
  /* \u0411\u043E\u043B\u044C\u0448\u0435 \u0434\u044E\u0436\u0438\u043D\u044B \u2014 \u0434\u043E \u0441\u0435\u043C\u0438 \u0432 \u0440\u044F\u0434. \u041F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0430 \u0442\u043E\u043B\u044C\u043A\u043E \u0437\u0434\u0435\u0441\u044C \u0438 \u0441 \u0437\u0430\u043F\u0430\u0441\u043E\u043C \u043F\u043E \u043A\u0440\u0430\u044F\u043C: \u043F\u0440\u0443\u0436\u0438\u043D\u0430 \u043F\u043B\u0438\u0442\u043E\u043A \u043D\u0430 \u043C\u0438\u0433 \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430
     \u0441\u043F\u0438\u0441\u043E\u043A, \u0438 \u043F\u043E\u043B\u043E\u0441\u0430, \u043F\u043E\u044F\u0432\u043B\u044F\u044F\u0441\u044C, \u043F\u0435\u0440\u0435\u043A\u043B\u0430\u0434\u044B\u0432\u0430\u043B\u0430 \u0431\u044B \u0440\u044F\u0434\u044B */
  .dumb-side[data-dock] .dumb-side-panel[data-wide] > ul {
    box-sizing: border-box;
    max-width: min(43.25rem, calc(100vw - 8rem));
    max-height: calc(100dvh - 6rem);
    padding: 0.5rem 0.25rem;
    overflow: hidden auto;
    scrollbar-width: thin;
  }
  .dumb-side[data-dock] .dumb-side-panel li { --_tile: var(--dumb-side-tile-1, oklch(66% 0.14 165)); flex: none; width: 6rem }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 2) { --_tile: var(--dumb-side-tile-2, oklch(65% 0.14 240)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 3) { --_tile: var(--dumb-side-tile-3, oklch(70% 0.14 65)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 4) { --_tile: var(--dumb-side-tile-4, oklch(61% 0.16 285)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 5) { --_tile: var(--dumb-side-tile-5, oklch(66% 0.11 205)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 6) { --_tile: var(--dumb-side-tile-6, oklch(65% 0.15 345)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n + 7) { --_tile: var(--dumb-side-tile-7, oklch(67% 0.15 140)) }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(8n) { --_tile: var(--dumb-side-tile-8, oklch(56% 0.03 250)) }
  /* \u0421\u0435\u0442\u043A\u0430 \u0441\u043F\u043B\u043E\u0448\u043D\u0430\u044F: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0438 \u043F\u043E\u0434\u0441\u043F\u0438\u0441\u043A\u043E\u0432 \u0440\u0432\u0430\u043B\u0438 \u0431\u044B \u0435\u0451 \u043F\u0443\u0441\u0442\u043E\u0442\u0430\u043C\u0438, \u043F\u043E\u0440\u044F\u0434\u043E\u043A \u0433\u0440\u0443\u043F\u043F \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F */
  .dumb-side[data-dock] .dumb-side-panel li.dumb-side-fade { display: none }
  .dumb-side[data-dock] .dumb-side-list .dumb-side-panel .dumb-side-row,
  .dumb-side[data-dock] .dumb-side-list .dumb-side-panel .dumb-side-row[aria-current='page'] {
    flex-direction: column;
    justify-content: flex-start;
    gap: 0.375rem;
    width: 100%;
    height: 100%;
    margin: 0;
    padding: 0.375rem 0.25rem;
    background: none;
    color: inherit;
    box-shadow: none;
    white-space: normal;
  }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-icon {
    width: 3.5rem;
    height: 3.5rem;
    border-radius: 1rem;
    background:
      linear-gradient(oklch(100% 0 0 / 0.28), oklch(100% 0 0 / 0.04) 48%, oklch(0% 0 0 / 0.1)),
      var(--dumb-side-tile, var(--_tile));
    box-shadow:
      inset 0 1px 0 oklch(100% 0 0 / 0.45),
      inset 0 0 0 1px oklch(100% 0 0 / 0.1),
      0 6px 14px -6px oklch(0% 0 0 / 0.45);
    color: oklch(100% 0 0);
    font-size: 1.875rem;
    transition: scale 0.34s var(--_spring), filter 0.15s;
  }
  @supports (corner-shape: squircle) {
    .dumb-side[data-dock] .dumb-side-panel .dumb-side-icon { border-radius: 1.75rem; corner-shape: squircle }
  }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-row:hover .dumb-side-icon { scale: 1.1 }
  /* \u041D\u0430\u0436\u0430\u0442\u0438\u0435: \u043F\u043B\u0438\u0442\u043A\u0430 \u043F\u0440\u043E\u0441\u0435\u0434\u0430\u0435\u0442 \u0438 \u0442\u0435\u043C\u043D\u0435\u0435\u0442, \u043A\u0430\u043A \u043D\u0430 \u0442\u0435\u043B\u0435\u0444\u043E\u043D\u0435 */
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-row:active .dumb-side-icon { scale: 0.92; filter: brightness(0.8) }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-row[aria-current='page'] .dumb-side-icon {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  .dumb-side[data-dock] .dumb-side-panel .dumb-side-label {
    flex: none;
    width: 100%;
    opacity: 1;
    font-size: 0.75rem;
    line-height: 1rem;
    text-align: center;
    text-wrap: balance;
    overflow-wrap: break-word;
  }
  /* \u041F\u043B\u0438\u0442\u043A\u0438 \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u044E\u0442\u0441\u044F \u0432\u043E\u043B\u043D\u043E\u0439 \u0441\u043B\u0435\u0432\u0430 \u043D\u0430\u043F\u0440\u0430\u0432\u043E */
  .dumb-side[data-dock] .dumb-side-panel:popover-open li { animation: dumb-side-pop 0.36s var(--_spring) backwards }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(4n + 2) { animation-delay: 25ms }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(4n + 3) { animation-delay: 50ms }
  .dumb-side[data-dock] .dumb-side-panel li:nth-child(4n) { animation-delay: 75ms }
  @keyframes dumb-side-pop { from { opacity: 0; scale: 0.7 } }

  @media (prefers-reduced-motion: reduce) {
    .dumb-side, .dumb-side * { transition: none !important; animation: none !important }
    .dumb-side-scroll { scroll-behavior: auto }
  }
}
`;

// src/DumbSidebar.tsx
var _tmpl$2 = /* @__PURE__ */ template(`<div class=dumb-side-brand>`);
var _tmpl$22 = /* @__PURE__ */ template(`<span aria-hidden=true>`);
var _tmpl$3 = /* @__PURE__ */ template(`<button type=button><span class=dumb-side-icon>`);
var _tmpl$4 = /* @__PURE__ */ template(`<button type=button class=dumb-side-row>`);
var _tmpl$5 = /* @__PURE__ */ template(`<div>`);
var _tmpl$6 = /* @__PURE__ */ template(`<div class=dumb-side-top><!><!><!>`);
var _tmpl$7 = /* @__PURE__ */ template(`<ul class=dumb-side-list>`);
var _tmpl$8 = /* @__PURE__ */ template(`<button type=button class=dumb-side-row aria-expanded=false>`);
var _tmpl$9 = /* @__PURE__ */ template(`<div class=dumb-side-bottom><!><!>`);
var _tmpl$0 = /* @__PURE__ */ template(`<div><aside class=dumb-side-plate><nav class=dumb-side-scroll></nav><div class=dumb-side-tip popover=manual aria-hidden=true>`);
var _tmpl$1 = /* @__PURE__ */ template(`<span class=dumb-side-badge>`);
var _tmpl$10 = /* @__PURE__ */ template(`<span class=dumb-side-icon><!><!>`);
var _tmpl$11 = /* @__PURE__ */ template(`<span class=dumb-side-label>`);
var _tmpl$12 = /* @__PURE__ */ template(`<div class=dumb-side-fly-title>`);
var _tmpl$13 = /* @__PURE__ */ template(`<ul>`);
var _tmpl$14 = /* @__PURE__ */ template(`<div class=dumb-side-tail popover=manual aria-hidden=true>`);
var _tmpl$15 = /* @__PURE__ */ template(`<div class=dumb-side-group><button type=button><!><!></button><div class=dumb-side-panel><!><!>`);
var _tmpl$16 = /* @__PURE__ */ template(`<svg viewBox="0 0 24 24"fill=none stroke=currentColor stroke-width=2 stroke-linecap=round stroke-linejoin=round aria-hidden=true><path>`);
var HOVER_DELAY_MS = 120;
var DUMB_SIDE_ROW = "dumb-side-row";
var DUMB_SIDE_FADE = "dumb-side-fade";
function DumbSidebar(props) {
  injectStyle("sidebar", STYLES);
  const [hovered, setHovered] = createSignal(false);
  const [keyboardInside, setKeyboardInside] = createSignal(false);
  const rail = () => props.rail === true;
  const docked = () => rail() && props.hover === "dock";
  const peek = () => rail() && !docked() && (hovered() || keyboardInside());
  const [opened, setOpened] = createSignal(null);
  const {
    stop,
    touch,
    ...fly
  } = dockTimer(opened, setOpened);
  let tipBox;
  const tip = dockTip(() => tipBox, touch);
  createEffect(opened, (id) => tip.cover(id !== null));
  const top = createMemo(() => props.top);
  const brand = createMemo(() => props.brand);
  const toggleTitle = () => rail() ? props.labels?.pinTitle ?? "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u043C\u0435\u043D\u044E \u0440\u0430\u0437\u0432\u0451\u0440\u043D\u0443\u0442\u044B\u043C" : props.labels?.collapseTitle ?? "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u043C\u0435\u043D\u044E \u0434\u043E \u0437\u043D\u0430\u0447\u043A\u043E\u0432";
  const bottom = createMemo(() => props.bottom);
  let hoverTimer;
  let nav;
  onSettled(() => {
    nav?.querySelector('[aria-current="page"]')?.scrollIntoView?.({
      block: "center"
    });
    return () => {
      clearTimeout(hoverTimer);
      stop();
    };
  });
  const toggle = () => {
    clearTimeout(hoverTimer);
    setHovered(false);
    setKeyboardInside(false);
    fly.show(null);
    tip.hide();
    props.onRail?.(!rail());
  };
  var _el$ = _tmpl$0(), _el$2 = _el$.firstChild, _el$11 = _el$2.firstChild, _el$17 = _el$11.nextSibling;
  _el$.addEventListener("mouseleave", () => {
    clearTimeout(hoverTimer);
    setHovered(false);
  });
  _el$.addEventListener("mouseenter", () => {
    if (!rail() || docked()) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => setHovered(true), HOVER_DELAY_MS);
  });
  _el$.$$contextmenu = (e) => props.onContextMenu?.(e);
  _el$2.addEventListener("mouseleave", () => tip.hide());
  _el$2.$$mouseover = (e) => {
    if (docked()) tip.point(e.target);
  };
  _el$2.$$focusout = (e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setKeyboardInside(false);
    tip.hide();
  };
  _el$2.$$focusin = (e) => {
    if (!rail() || !e.target.matches(":focus-visible")) return;
    if (docked()) tip.point(e.target);
    else setKeyboardInside(true);
  };
  insert(_el$2, createComponent(Show, {
    get when() {
      return props.onRail || top() || brand();
    },
    get children() {
      var _el$3 = _tmpl$6(), _el$0 = _el$3.firstChild, _el$1 = _el$0.nextSibling, _el$10 = _el$1.nextSibling;
      insert(_el$3, createComponent(Show, {
        get when() {
          return brand();
        },
        get children() {
          return [(() => {
            var _el$4 = _tmpl$2();
            insert(_el$4, brand);
            return _el$4;
          })(), createComponent(Show, {
            get when() {
              return props.onRail;
            },
            get children() {
              var _el$5 = _tmpl$3(), _el$6 = _el$5.firstChild;
              _el$5.$$click = toggle;
              className(_el$5, [DUMB_SIDE_ROW, "dumb-side-toggle", DUMB_SIDE_FADE]);
              insert(_el$6, createComponent(Show, {
                get when() {
                  return props.toggleIcon;
                },
                get fallback() {
                  return createComponent(Glyph, {
                    path: "M4 6h16M4 12h16M4 18h16"
                  });
                },
                get children() {
                  var _el$7 = _tmpl$22();
                  effect(() => props.toggleIcon, (_v$, _$p) => {
                    className(_el$7, _v$, _$p);
                  });
                  return _el$7;
                }
              }));
              effect(() => ({
                e: rail() ? "false" : "true",
                t: toggleTitle(),
                a: toggleTitle()
              }), ({
                e,
                t,
                a
              }, _p$) => {
                e !== _p$?.e && setAttribute(_el$5, "aria-expanded", e);
                t !== _p$?.t && setAttribute(_el$5, "aria-label", t);
                a !== _p$?.a && setAttribute(_el$5, "title", a);
              });
              return _el$5;
            }
          })];
        }
      }), _el$0);
      insert(_el$3, createComponent(Show, {
        get when() {
          return memo(() => !!props.onRail)() ? !brand() : props.onRail;
        },
        get children() {
          var _el$8 = _tmpl$4();
          _el$8.$$click = toggle;
          insert(_el$8, createComponent(DumbSidebarFace, {
            get icon() {
              return props.toggleIcon ?? createComponent(Glyph, {
                path: "M4 6h16M4 12h16M4 18h16"
              });
            },
            get label() {
              return memo(() => !!rail())() ? props.labels?.pin ?? "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u043C\u0435\u043D\u044E" : props.labels?.collapse ?? "\u0421\u0432\u0435\u0440\u043D\u0443\u0442\u044C \u043C\u0435\u043D\u044E";
            }
          }));
          effect(() => ({
            e: rail() ? "false" : "true",
            t: toggleTitle()
          }), ({
            e,
            t
          }, _p$) => {
            e !== _p$?.e && setAttribute(_el$8, "aria-expanded", e);
            t !== _p$?.t && setAttribute(_el$8, "title", t);
          });
          return _el$8;
        }
      }), _el$1);
      insert(_el$3, createComponent(Show, {
        get when() {
          return top();
        },
        get children() {
          var _el$9 = _tmpl$5();
          className(_el$9, ["dumb-side-extra", DUMB_SIDE_FADE]);
          insert(_el$9, top);
          return _el$9;
        }
      }), _el$10);
      return _el$3;
    }
  }), _el$11);
  ref(() => [(el) => {
    nav = el;
  }, swallowDropClick], _el$11);
  insert(_el$11, createComponent(DockContext, {
    get value() {
      return {
        on: docked,
        opened,
        ...fly
      };
    },
    get children() {
      var _el$12 = _tmpl$7();
      insert(_el$12, () => props.children);
      return _el$12;
    }
  }));
  insert(_el$2, createComponent(Show, {
    get when() {
      return bottom() || docked() && brand() && props.onRail;
    },
    get children() {
      var _el$13 = _tmpl$9(), _el$15 = _el$13.firstChild, _el$16 = _el$15.nextSibling;
      insert(_el$13, bottom, _el$15);
      insert(_el$13, createComponent(Show, {
        get when() {
          return memo(() => !!(docked() && brand()))() ? props.onRail : docked() && brand();
        },
        get children() {
          var _el$14 = _tmpl$8();
          _el$14.$$click = toggle;
          insert(_el$14, createComponent(DumbSidebarFace, {
            get icon() {
              return props.toggleIcon ?? createComponent(Glyph, {
                path: "M4 6h16M4 12h16M4 18h16"
              });
            },
            get label() {
              return props.labels?.pin ?? "\u0417\u0430\u043A\u0440\u0435\u043F\u0438\u0442\u044C \u043C\u0435\u043D\u044E";
            }
          }));
          return _el$14;
        }
      }), _el$16);
      return _el$13;
    }
  }), _el$17);
  ref(() => (el) => {
    tipBox = el;
  }, _el$17);
  effect(() => ({
    e: ["dumb-side", props.class],
    t: props.style,
    a: rail() && !peek() ? "" : void 0,
    o: peek() ? "" : void 0,
    i: docked() ? "" : void 0,
    n: props.glass ? "" : void 0,
    s: props.label ?? "\u0420\u0430\u0437\u0434\u0435\u043B\u044B"
  }), ({
    e,
    t,
    a,
    o,
    i,
    n,
    s
  }, _p$) => {
    className(_el$, e, _p$?.e);
    style(_el$, t, _p$?.t);
    a !== _p$?.a && setAttribute(_el$, "data-rail", a);
    o !== _p$?.o && setAttribute(_el$, "data-peek", o);
    i !== _p$?.i && setAttribute(_el$, "data-dock", i);
    n !== _p$?.n && setAttribute(_el$, "data-glass", n);
    s !== _p$?.s && setAttribute(_el$11, "aria-label", s);
  });
  return _el$;
}
function DumbSidebarFace(props) {
  const icon = createMemo(() => props.icon);
  const badge = () => typeof props.badge === "number" && props.badge > 99 ? "99+" : props.badge;
  return [(() => {
    var _el$18 = _tmpl$10(), _el$21 = _el$18.firstChild, _el$22 = _el$21.nextSibling;
    insert(_el$18, createComponent(Show, {
      get when() {
        return typeof icon() === "string";
      },
      get fallback() {
        return icon();
      },
      get children() {
        var _el$19 = _tmpl$22();
        effect(() => icon(), (_v$, _$p) => {
          className(_el$19, _v$, _$p);
        });
        return _el$19;
      }
    }), _el$21);
    insert(_el$18, createComponent(Show, {
      get when() {
        return badge();
      },
      get children() {
        var _el$20 = _tmpl$1();
        insert(_el$20, badge);
        return _el$20;
      }
    }), _el$22);
    return _el$18;
  })(), (() => {
    var _el$23 = _tmpl$11();
    insert(_el$23, () => props.label);
    return _el$23;
  })()];
}
function DumbSidebarGroup(props) {
  const dock = useContext(DockContext);
  const id = createUniqueId();
  const docked = () => dock?.on() === true;
  const flying = () => docked() && dock?.opened() === id;
  const open = () => docked() ? flying() : props.open === true;
  let head;
  let panel;
  let tail;
  createEffect(flying, (show) => {
    if (!panel || panel.matches(":popover-open") === show) return;
    if (show) {
      panel.toggleAttribute("data-wide", panel.querySelectorAll("li").length > 12);
      panel.toggleAttribute("data-warm", dock?.warm() === true);
      panel.showPopover?.();
      tail?.showPopover?.();
    } else if (panel.hasAttribute("popover")) {
      panel.hidePopover?.();
      if (tail?.isConnected) tail.hidePopover?.();
    }
  });
  var _el$24 = _tmpl$15(), _el$25 = _el$24.firstChild, _el$27 = _el$25.firstChild, _el$28 = _el$27.nextSibling, _el$29 = _el$25.nextSibling, _el$32 = _el$29.firstChild, _el$33 = _el$32.nextSibling;
  _el$24.$$keydown = (e) => {
    if (e.key !== "Escape" || !flying()) return;
    e.stopPropagation();
    dock?.show(null);
    head?.focus();
  };
  _el$24.$$focusout = (e) => {
    if (flying() && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) dock?.show(null);
  };
  _el$24.addEventListener("mouseleave", () => {
    if (docked()) dock?.leave();
  });
  _el$24.addEventListener("mouseenter", () => {
    if (docked()) dock?.enter(id);
  });
  _el$25.$$pointerdown = (e) => props.onPress?.(e);
  _el$25.$$click = (e) => {
    if (!docked()) props.onToggle?.(!props.open);
    else dock?.show(flying() && !e.detail ? null : id);
  };
  ref(() => (el) => {
    head = el;
  }, _el$25);
  className(_el$25, [DUMB_SIDE_ROW, "dumb-side-head"]);
  insert(_el$25, createComponent(DumbSidebarFace, {
    get icon() {
      return props.icon;
    },
    get label() {
      return props.label;
    },
    get badge() {
      return props.badge;
    }
  }), _el$27);
  insert(_el$25, createComponent(Show, {
    get when() {
      return props.chevronIcon;
    },
    get fallback() {
      return createComponent(Glyph, {
        "class": "dumb-side-chevron",
        path: "m6 9 6 6 6-6"
      });
    },
    get children() {
      var _el$26 = _tmpl$22();
      effect(() => ["dumb-side-chevron", props.chevronIcon], (_v$, _$p) => {
        className(_el$26, _v$, _$p);
      });
      return _el$26;
    }
  }), _el$28);
  _el$29.$$click = (e) => {
    if (flying() && e.target.closest("a, button")) dock?.show(null);
  };
  ref(() => (el) => {
    panel = el;
  }, _el$29);
  insert(_el$29, createComponent(Show, {
    get when() {
      return docked();
    },
    get children() {
      var _el$30 = _tmpl$12();
      insert(_el$30, () => props.title ?? (typeof props.label === "string" ? props.label : void 0));
      return _el$30;
    }
  }), _el$32);
  insert(_el$29, createComponent(InGroupContext, {
    value: true,
    get children() {
      var _el$31 = _tmpl$13();
      insert(_el$31, () => props.children);
      return _el$31;
    }
  }), _el$33);
  insert(_el$24, createComponent(Show, {
    get when() {
      return docked();
    },
    get children() {
      var _el$34 = _tmpl$14();
      ref(() => (el) => {
        tail = el;
      }, _el$34);
      return _el$34;
    }
  }), null);
  effect(() => ({
    e: props.open && !docked() ? "" : void 0,
    t: props.active ? "" : void 0,
    a: flying() ? "" : void 0,
    o: open() ? "true" : "false",
    i: docked() ? void 0 : props.title ?? (typeof props.label === "string" ? props.label : void 0),
    n: docked() ? "manual" : void 0
  }), ({
    e,
    t,
    a,
    o,
    i,
    n
  }, _p$) => {
    e !== _p$?.e && setAttribute(_el$24, "data-open", e);
    t !== _p$?.t && setAttribute(_el$24, "data-active", t);
    a !== _p$?.a && setAttribute(_el$24, "data-fly", a);
    o !== _p$?.o && setAttribute(_el$25, "aria-expanded", o);
    i !== _p$?.i && setAttribute(_el$25, "title", i);
    n !== _p$?.n && setAttribute(_el$29, "popover", n);
  });
  return _el$24;
}
function Glyph(props) {
  var _el$35 = _tmpl$16(), _el$36 = _el$35.firstChild;
  effect(() => ({
    e: props.class,
    t: props.path
  }), ({
    e,
    t
  }, _p$) => {
    className(_el$35, e, _p$?.e);
    t !== _p$?.t && setAttribute(_el$36, "d", t);
  });
  return _el$35;
}
delegateEvents(["contextmenu", "focusin", "focusout", "mouseover", "click", "keydown", "pointerdown"]);

export { DUMB_SIDE_FADE, DUMB_SIDE_ROW, DumbSidebar, DumbSidebarFace, DumbSidebarGroup, DumbSidebarItems };
