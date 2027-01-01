import { delegateEvents, insert, createComponent, memo, effect, className, style, setStyleProperty, addEvent, ref, setAttribute, claimElement, template } from '@solidjs/web';
import { createSignal, createMemo, Show, For, untrack, onCleanup } from 'solid-js';

// src/DumbTable.tsx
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
  function land(d, done) {
    if (!shouldAnimate(opts.animate)) {
      done();
      return;
    }
    const from = d.cells[d.fromIndex];
    let tx = 0, ty = 0;
    if (grid) {
      const target = d.cells[d.toIndex];
      if (!target) {
        done();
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
      done();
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
function prefersReducedMotion2() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function shouldAnimate2(explicit) {
  return !prefersReducedMotion2();
}

// src/DumbTable.tsx
var _tmpl$ = /* @__PURE__ */ template(`<span aria-hidden=true class="ml-1 inline-block">`);
var _tmpl$2 = /* @__PURE__ */ template(`<progress class="progress progress-primary mb-1 h-1 w-full">`);
var _tmpl$3 = /* @__PURE__ */ template(`<th class=w-px>`);
var _tmpl$4 = /* @__PURE__ */ template(`<tr aria-hidden=true>`);
var _tmpl$5 = /* @__PURE__ */ template(`<tfoot>`);
var _tmpl$6 = /* @__PURE__ */ template(`<table><thead><tr><!><!></tr></thead><tbody><!><!><!>`);
var _tmpl$7 = /* @__PURE__ */ template(`<div><!><!>`);
var _tmpl$8 = /* @__PURE__ */ template(`<th><!><!>`);
var _tmpl$9 = /* @__PURE__ */ template(`<td class=w-px><span data-drag-handle>`);
var _tmpl$0 = /* @__PURE__ */ template(`<tr><!><!>`);
var _tmpl$1 = /* @__PURE__ */ template(`<td>`);
var ALIGN = {
  left: "",
  center: "text-center",
  right: "text-right"
};
var withViewTransition = (on, fn) => {
  const doc = document;
  if (on && shouldAnimate2() && typeof doc.startViewTransition === "function") doc.startViewTransition(fn);
  else fn();
};
function SortMark(props) {
  var _el$ = _tmpl$();
  insert(_el$, (() => {
    var _c$ = memo(() => props.dir === "asc");
    return () => _c$() ? "\u25B2" : props.dir === "desc" ? "\u25BC" : "\u21C5";
  })());
  return _el$;
}
function DumbTable(props) {
  const [localSort, setLocalSort] = createSignal(null);
  const serverMode = () => !!props.onSort;
  const colFor = (key) => props.columns.find((c) => c.key === key);
  const valueOf = (c, row) => c.value ? c.value(row) : row[c.key];
  const firstDesc = (c) => {
    if (props.sortDescFirst !== void 0) return props.sortDescFirst;
    const sample = props.rows.find((r) => valueOf(c, r) != null);
    return sample !== void 0 && typeof valueOf(c, sample) === "number";
  };
  const nextSort = (c, cur) => {
    if (!cur || cur.key !== c.key) return {
      key: c.key,
      desc: firstDesc(c)
    };
    if (cur.desc === firstDesc(c)) return {
      key: c.key,
      desc: !cur.desc
    };
    return props.noSortRemoval ? {
      key: c.key,
      desc: firstDesc(c)
    } : null;
  };
  const sortOf = () => serverMode() ? props.sort ? {
    key: props.sort,
    desc: props.order === "desc"
  } : null : localSort();
  function toggleSort(c) {
    if (!c.sortable) return;
    const next = nextSort(c, sortOf());
    if (serverMode()) {
      if (next) props.onSort(next.key, next.desc ? "desc" : "asc");
      else props.onSort(null, null);
      return;
    }
    withViewTransition(props.viewTransition, () => {
      setLocalSort(next);
    });
  }
  const compare = (a, b) => {
    const aNil = a === null || a === void 0 || a === "";
    const bNil = b === null || b === void 0 || b === "";
    if (aNil || bNil) return aNil && bNil ? 0 : aNil ? 1 : -1;
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
    return String(a).localeCompare(String(b), "ru", {
      numeric: true,
      sensitivity: "base"
    });
  };
  const visibleRows = createMemo(() => {
    const s = sortOf();
    if (!s || serverMode()) return props.rows;
    const c = colFor(s.key);
    if (!c) return props.rows;
    return props.rows.map((row, i) => ({
      row,
      i
    })).sort((x, y) => {
      const d = compare(valueOf(c, x.row), valueOf(c, y.row));
      return d !== 0 ? s.desc ? -d : d : x.i - y.i;
    }).map((x) => x.row);
  });
  const hasRows = createMemo(() => visibleRows().length > 0);
  const idOf = (row, index) => props.rowId?.(row, index) ?? String(index);
  const dragDisabled = () => !props.onReorder || sortOf() !== null;
  const withHandle = () => props.handle !== false;
  const sortable = createDumbSortable({
    order: () => visibleRows().map((r, i) => idOf(r, i)),
    disabled: dragDisabled,
    get mouseThreshold() {
      return untrack(() => props.dragThreshold);
    },
    get animate() {
      return untrack(() => props.animate);
    },
    onEnd: (from, to) => props.onReorder?.(from, to)
  });
  const cellClass = (c, ...extra) => [c.class, c.align && ALIGN[c.align], ...extra].filter(Boolean).join(" ") || void 0;
  var _el$2 = _tmpl$7(), _el$15 = _el$2.firstChild, _el$16 = _el$15.nextSibling;
  insert(_el$2, createComponent(Show, {
    get when() {
      return props.loading;
    },
    get children() {
      return _tmpl$2();
    }
  }), _el$15);
  insert(_el$2, createComponent(Show, {
    get when() {
      return hasRows();
    },
    get fallback() {
      return props.empty;
    },
    get children() {
      var _el$4 = _tmpl$6(), _el$5 = _el$4.firstChild, _el$6 = _el$5.firstChild, _el$8 = _el$6.firstChild, _el$9 = _el$8.nextSibling, _el$0 = _el$5.nextSibling, _el$11 = _el$0.firstChild, _el$12 = _el$11.nextSibling, _el$13 = _el$12.nextSibling;
      insert(_el$5, () => props.head, _el$6);
      _el$6.$$contextmenu = (ev) => props.onHeadContextMenu?.(ev);
      insert(_el$6, createComponent(Show, {
        get when() {
          return memo(() => !!props.onReorder)() ? withHandle() : props.onReorder;
        },
        get children() {
          return _tmpl$3();
        }
      }), _el$8);
      insert(_el$6, createComponent(For, {
        get each() {
          return props.columns;
        },
        children: (c) => (() => {
          var _el$17 = _tmpl$8(), _el$18 = _el$17.firstChild, _el$19 = _el$18.nextSibling;
          _el$17.$$click = () => toggleSort(c);
          insert(_el$17, () => c.label ?? c.key, _el$18);
          insert(_el$17, createComponent(Show, {
            get when() {
              return c.sortable;
            },
            get children() {
              return createComponent(SortMark, {
                get dir() {
                  return memo(() => sortOf()?.key === c.key)() ? sortOf().desc ? "desc" : "asc" : false;
                }
              });
            }
          }), _el$19);
          effect(() => ({
            e: cellClass(c, c.headClass, "whitespace-nowrap", c.sortable && "cursor-pointer select-none"),
            t: c.width ? {
              width: c.width
            } : void 0
          }), ({
            e,
            t
          }, _p$) => {
            className(_el$17, e, _p$?.e);
            style(_el$17, t, _p$?.t);
          });
          return _el$17;
        })()
      }), _el$9);
      insert(_el$0, createComponent(Show, {
        get when() {
          return props.spacerTop;
        },
        get children() {
          var _el$1 = _tmpl$4();
          effect(() => `${props.spacerTop}px`, (_v$) => {
            setStyleProperty(_el$1, "height", _v$);
          });
          return _el$1;
        }
      }), _el$11);
      insert(_el$0, createComponent(For, {
        get each() {
          return visibleRows();
        },
        children: (row, index) => {
          const rowId = untrack(() => idOf(row, index()));
          var _el$20 = _tmpl$0(), _el$23 = _el$20.firstChild, _el$24 = _el$23.nextSibling;
          _el$20.$$click = () => props.onRowClick?.(row, index());
          addEvent(_el$20, "pointerdown", sortable.press(rowId), true);
          var _ref$ = sortable.row(rowId);
          (typeof _ref$ === "function" || Array.isArray(_ref$)) && ref(() => _ref$, _el$20);
          insert(_el$20, createComponent(Show, {
            get when() {
              return memo(() => !!props.onReorder)() ? withHandle() : props.onReorder;
            },
            get children() {
              var _el$21 = _tmpl$9(), _el$22 = _el$21.firstChild;
              _el$21.$$click = (e) => e.stopPropagation();
              insert(_el$22, () => props.handle ?? "\u283F");
              effect(() => ({
                e: `inline-block touch-none ${dragDisabled() ? "cursor-not-allowed" : "cursor-grab"}`,
                t: dragDisabled() ? "reset sorting to reorder" : "drag"
              }), ({
                e,
                t
              }, _p$) => {
                className(_el$22, e, _p$?.e);
                t !== _p$?.t && setAttribute(_el$22, "title", t);
              });
              return _el$21;
            }
          }), _el$23);
          insert(_el$20, createComponent(For, {
            get each() {
              return props.columns;
            },
            children: (c) => (() => {
              var _el$25 = _tmpl$1();
              addEvent(_el$25, "click", c.stopClick ? (e) => e.stopPropagation() : void 0, true);
              insert(_el$25, (() => {
                var _c$2 = memo(() => !!c.render);
                return () => _c$2() ? c.render(row, index()) : String(valueOf(c, row) ?? "");
              })());
              effect(() => cellClass(c), (_v$, _$p) => {
                className(_el$25, _v$, _$p);
              });
              return _el$25;
            })()
          }), _el$24);
          effect(() => ({
            e: idOf(row, index()),
            t: props.rowClass?.(row, index()),
            a: {
              cursor: props.onReorder && !withHandle() && !dragDisabled() ? "grab" : props.onRowClick ? "pointer" : void 0,
              ...props.rowStyle?.(row, index())
            }
          }), ({
            e,
            t,
            a
          }, _p$) => {
            e !== _p$?.e && setAttribute(_el$20, "data-key", e);
            className(_el$20, t, _p$?.t);
            style(_el$20, a, _p$?.a);
          });
          return _el$20;
        }
      }), _el$12);
      insert(_el$0, createComponent(Show, {
        get when() {
          return props.spacerBottom;
        },
        get children() {
          var _el$10 = _tmpl$4();
          effect(() => `${props.spacerBottom}px`, (_v$) => {
            setStyleProperty(_el$10, "height", _v$);
          });
          return _el$10;
        }
      }), _el$13);
      insert(_el$4, createComponent(Show, {
        get when() {
          return props.footer;
        },
        get children() {
          var _el$14 = _tmpl$5();
          insert(_el$14, () => props.footer);
          return _el$14;
        }
      }), null);
      effect(() => ({
        e: `table ${props.tableClass ?? ""}`,
        t: props.headClass
      }), ({
        e,
        t
      }, _p$) => {
        className(_el$4, e, _p$?.e);
        className(_el$5, t, _p$?.t);
      });
      return _el$4;
    }
  }), _el$16);
  effect(() => props.class, (_v$, _$p) => {
    className(_el$2, _v$, _$p);
  });
  return _el$2;
}
delegateEvents(["contextmenu", "click", "pointerdown"]);
var _tmpl$10 = /* @__PURE__ */ template(`<button>`);
var _tmpl$22 = /* @__PURE__ */ template(`<a>`);
var _tmpl$32 = /* @__PURE__ */ template(`<span>`);
var _tmpl$42 = /* @__PURE__ */ template(`<div class=join>`);
var _tmpl$52 = /* @__PURE__ */ template(`<div class=join><!><!><!>`);
var _tmpl$62 = /* @__PURE__ */ template(`<div><div class="flex items-center gap-2"><span class=text-sm>`);
var _tmpl$72 = /* @__PURE__ */ template(`<span class="join-item btn btn-sm btn-ghost btn-disabled">\u2026`);
function buildPageNumbers(current, total) {
  if (total <= 10) return Array.from({
    length: total
  }, (_, i) => i + 1);
  const pages = [1];
  let start = Math.max(2, current - 4);
  let end = Math.min(total - 1, current + 4);
  if (end - start < 7) {
    if (start === 2) end = Math.min(total - 1, start + 7);
    else start = Math.max(2, end - 7);
  }
  if (start > 2) pages.push("\u2026");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push("\u2026");
  pages.push(total);
  return pages;
}
var isModified = (event) => event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
function DumbPagination(props) {
  const pages = () => Math.max(1, Math.ceil(props.total / props.pageSize));
  const summary = () => props.summary ? props.summary({
    page: props.page,
    pages: pages(),
    total: props.total
  }) : `${props.total} \xB7 ${props.page}/${pages()}`;
  const btn = (active) => `join-item btn btn-sm ${active ? "btn-active" : "btn-ghost"}`;
  const PageButton = (p) => {
    const cls = () => `${btn(!!p.active)} ${props.buttonClass ?? ""} ${p.active ? props.activeClass ?? "" : ""}`;
    return createComponent(Show, {
      get when() {
        return props.href;
      },
      get fallback() {
        var _el$ = _tmpl$10();
        _el$.$$click = () => props.onPageChange(p.page);
        insert(_el$, () => p.children);
        effect(() => ({
          e: cls(),
          t: p.disabled
        }), ({
          e,
          t
        }, _p$) => {
          className(_el$, e, _p$?.e);
          t !== _p$?.t && setAttribute(_el$, "disabled", t);
        });
        return _el$;
      },
      children: (href) => createComponent(Show, {
        get when() {
          return !p.disabled;
        },
        get fallback() {
          var _el$3 = _tmpl$32();
          insert(_el$3, () => p.children);
          effect(() => `${cls()} btn-disabled`, (_v$, _$p) => {
            className(_el$3, _v$, _$p);
          });
          return _el$3;
        },
        get children() {
          var _el$2 = _tmpl$22();
          _el$2.$$click = (event) => {
            if (isModified(event)) return;
            event.preventDefault();
            props.onPageChange(p.page);
          };
          claimElement(_el$2);
          insert(_el$2, () => p.children);
          effect(() => ({
            e: cls(),
            t: href()(p.page),
            a: p.active ? "page" : void 0
          }), ({
            e,
            t,
            a
          }, _p$) => {
            className(_el$2, e, _p$?.e);
            t !== _p$?.t && setAttribute(_el$2, "href", t);
            a !== _p$?.a && setAttribute(_el$2, "aria-current", a);
          });
          return _el$2;
        }
      })
    });
  };
  var _el$4 = _tmpl$62(), _el$5 = _el$4.firstChild, _el$6 = _el$5.firstChild;
  insert(_el$6, summary);
  insert(_el$5, createComponent(Show, {
    get when() {
      return memo(() => !!props.pageSizes?.length)() ? props.onPageSizeChange : props.pageSizes?.length;
    },
    get children() {
      var _el$7 = _tmpl$42();
      insert(_el$7, createComponent(For, {
        get each() {
          return props.pageSizes;
        },
        children: (size) => (() => {
          var _el$10 = _tmpl$10();
          _el$10.$$click = () => props.onPageSizeChange(size);
          insert(_el$10, size);
          effect(() => `${btn(props.pageSize === size)} ${props.buttonClass ?? ""} ${props.pageSize === size ? props.activeClass ?? "" : ""}`, (_v$, _$p) => {
            className(_el$10, _v$, _$p);
          });
          return _el$10;
        })()
      }));
      return _el$7;
    }
  }), null);
  insert(_el$4, createComponent(Show, {
    get when() {
      return pages() > 1;
    },
    get children() {
      var _el$8 = _tmpl$52(), _el$9 = _el$8.firstChild, _el$0 = _el$9.nextSibling, _el$1 = _el$0.nextSibling;
      insert(_el$8, createComponent(PageButton, {
        get page() {
          return props.page - 1;
        },
        get disabled() {
          return props.page <= 1;
        },
        children: "\xAB"
      }), _el$9);
      insert(_el$8, createComponent(For, {
        get each() {
          return buildPageNumbers(props.page, pages());
        },
        children: (p) => createComponent(Show, {
          when: p !== "\u2026",
          get fallback() {
            return _tmpl$72();
          },
          get children() {
            return createComponent(PageButton, {
              page: p,
              get active() {
                return props.page === p;
              },
              children: p
            });
          }
        })
      }), _el$0);
      insert(_el$8, createComponent(PageButton, {
        get page() {
          return props.page + 1;
        },
        get disabled() {
          return props.page >= pages();
        },
        children: "\xBB"
      }), _el$1);
      return _el$8;
    }
  }), null);
  effect(() => `flex flex-wrap items-center justify-between gap-3 ${props.class ?? ""}`, (_v$, _$p) => {
    className(_el$4, _v$, _$p);
  });
  return _el$4;
}
delegateEvents(["click"]);

export { DumbPagination, DumbTable, buildPageNumbers };
