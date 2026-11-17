import { createMemo, createComponent, Show, For, createRenderEffect, flatten } from 'solid-js';
import { sharedConfig } from 'solid-js/internal';

// ../../node_modules/.bun/@solidjs+web@2.0.0+e8532bd141ce2f01/node_modules/@solidjs/web/dist/web.js
var $$SLOT = /* @__PURE__ */ Symbol("slot");
var $$INDEX = /* @__PURE__ */ Symbol("index");
var transparentOptions = {
  transparent: true,
  sync: true
};
function effect(fn, effectFn, options) {
  const nodeOptions = options ? {
    sync: true,
    ...options,
    transparent: !options.scope
  } : transparentOptions;
  createRenderEffect(fn, effectFn, nodeOptions);
}
function reconcileArrays(parentNode, a, b, marker) {
  let bLength = b.length, aEnd = a.length, bEnd = bLength, aStart = 0, bStart = 0, stamped, after, index, anchor;
  while (aStart < aEnd && a[aStart] === b[bStart]) {
    aStart++;
    bStart++;
  }
  if (aStart === aEnd && bStart === bEnd) return;
  const mv = parentNode.moveBefore && parentNode.isConnected;
  const slot = marker || parentNode;
  const insert2 = (n, ref2) => {
    mv && n.isConnected ? parentNode.moveBefore(n, ref2) : parentNode.insertBefore(n, ref2);
    if (marker || n[$$SLOT]) n[$$SLOT] = slot;
  };
  if (!aEnd) {
    for (const n of b) insert2(n, marker);
    return;
  }
  const isLive = (n) => n && n.parentNode === parentNode && (!(n = n[$$SLOT]) || n === slot);
  const ref = (k) => {
    while (k < bLength && !isLive(b[k])) k++;
    return b[k] || (after && after.parentNode !== parentNode ? marker || null : after);
  };
  after = isLive(anchor = a[aEnd - 1]) ? anchor.nextSibling : marker || null;
  while (aStart < aEnd || bStart < bEnd) {
    if (a[aStart] === b[bStart]) {
      aStart++;
      bStart++;
      continue;
    }
    while (aEnd > aStart && bEnd > bStart && a[aEnd - 1] === b[bEnd - 1]) {
      aEnd--;
      bEnd--;
    }
    if (aEnd === aStart) {
      anchor = ref(bEnd);
      while (bStart < bEnd) insert2(b[bStart++], anchor);
    } else if (!isLive(anchor = a[aStart])) aStart++;
    else if (b[bStart] === a[aEnd - 1] && (anchor === b[bEnd - 1] || !stamped && anchor === b[bStart + 1] && a[aStart + 1] === b[bStart + 2])) {
      do {
        insert2(a[--aEnd], anchor);
        bStart++;
      } while (aStart < aEnd - 1 && bStart < bEnd && anchor === b[bEnd - 1] && b[bStart] === a[aEnd - 1]);
    } else if (bStart < bEnd && anchor === b[bEnd - 1] && a[aStart + 1] !== b[bEnd - 2] && isLive(b[bStart]) && isLive(a[aEnd - 1])) {
      insert2(anchor, ref(bEnd));
      aStart++;
      bEnd--;
    } else {
      if (!stamped) {
        stamped = 1;
        for (index = bStart; index < bEnd; ) b[index][$$INDEX] = index++;
      }
      if ((index = anchor[$$INDEX]) >= 0 && b[index] === anchor) {
        if (bStart < index && index < bEnd) {
          let i = aStart, sequence = 1;
          while (++i < aEnd && i < bEnd && a[i] === b[index + sequence]) sequence++;
          if (sequence > index - bStart) {
            while (bStart < index) insert2(b[bStart++], anchor);
          } else {
            const newNode = b[bStart++];
            aStart++;
            mv ? insert2(newNode, anchor) : parentNode.replaceChild(newNode, anchor);
            if (marker || newNode[$$SLOT]) newNode[$$SLOT] = slot;
          }
        } else aStart++;
      } else {
        anchor.remove();
        aStart++;
      }
    }
  }
}
var INNER_OWNED = {};
var policy;
function create(html, bypassGuard, flag) {
  const t = document.createElement("template");
  t.innerHTML = policy ? policy.createHTML(html) : html;
  const node = t.content.firstChild;
  return flag === 2 ? node.firstChild : node;
}
function template(html, flag) {
  let node;
  const fn = (bypassGuard) => (node || (node = create(html, bypassGuard, flag)), node.cloneNode(true));
  return fn;
}
var claimHandlers = null;
var claimAttributeSets = [];
function runClaimHandlers(handlers, node) {
  for (let i = 0; i < handlers.length; i++) handlers[i](node);
}
function reclaimAttribute(node, name) {
  if (claimHandlers !== null && node._$claimed && claimAttributeSets.some((set) => set.includes(name.slice(name.indexOf(":") + 1)))) runClaimHandlers(claimHandlers, node);
}
function setAttribute(node, name, value) {
  if (isHydrating(node)) return;
  if (value == null || value === false) node.removeAttribute(name);
  else {
    node.setAttribute(name, value === true ? "" : value);
  }
  reclaimAttribute(node, name);
}
function className(node, value, prev) {
  if (typeof value === "number") value = "" + value;
  if (typeof prev === "number") prev = "" + prev;
  if (isHydrating(node)) {
    node._$classes = value && typeof value === "object" ? classListToObject(value) : void 0;
    return;
  }
  if (value == null || value === false) {
    if (prev || node._$classes) {
      node.removeAttribute("class");
      node._$classes = void 0;
    }
    return;
  }
  if (typeof value === "string") {
    if (node._$classes) node._$classes = void 0;
    value !== prev && node.setAttribute("class", value);
    return;
  }
  let applied;
  if (typeof prev === "string") {
    applied = {};
    node.removeAttribute("class");
  } else applied = node._$classes || classListToObject(prev || {});
  value = classListToObject(value);
  const classKeys = Object.keys(value);
  const prevKeys = Object.keys(applied);
  let i, len;
  for (i = 0, len = prevKeys.length; i < len; i++) {
    const key = prevKeys[i];
    if (!key || key === "undefined" || value[key]) continue;
    node.classList.remove(key);
  }
  for (i = 0, len = classKeys.length; i < len; i++) {
    const key = classKeys[i], classValue = !!value[key];
    if (!key || key === "undefined" || applied[key] === classValue || !classValue) continue;
    node.classList.add(key);
  }
  node._$classes = value;
}
function setStyleProperty(node, name, value) {
  if (isHydrating(node)) return;
  value != null ? node.style.setProperty(name, value) : node.style.removeProperty(name);
}
var SCOPE_OPTIONS = {
  scope: true
};
var hydrationRt = null;
var selectInsert = null;
function insert(parent, accessor, marker, current, options) {
  const multi = marker !== void 0;
  if (multi && !current) current = [];
  if (hydrationRt !== null) current = hydrationRt.claimInitial(parent, multi, current);
  if (typeof accessor !== "function") {
    accessor = normalize(accessor, current, multi, true);
    if (typeof accessor !== "function") {
      insertExpression(parent, accessor, current, marker);
      return;
    }
  }
  if (multi && current.length === 0) {
    const placeholder = document.createTextNode("");
    parent.insertBefore(placeholder, marker);
    current = [placeholder];
  }
  let ran = false;
  effect(
    () => {
      if (hydrationRt !== null) current = hydrationRt.reclaimRegion(current, parent, marker);
      const value = normalize(accessor(), current, multi, true);
      const again = ran;
      ran = true;
      if (typeof value !== "function") return value;
      const innerOptions = again && true ? {
        ...options,
        schedule: true
      } : options;
      effect(() => (hydrationRt !== null && (current = hydrationRt.reclaimRegion(current, parent, marker)), normalize(value, current, multi)), (inner) => {
        current = insertExpression(parent, inner, current, marker);
      }, innerOptions);
      return INNER_OWNED;
    },
    (value) => {
      if (value === INNER_OWNED) return;
      current = insertExpression(parent, value, current, marker);
    },
    accessor.$s ? SCOPE_OPTIONS : options
  );
}
function isHydrating(node) {
  if (!sharedConfig.hydrating) return false;
  if (sharedConfig.isClaiming && !sharedConfig.isClaiming()) return false;
  if (!node || node.isConnected) return true;
  return serverComponentClaims !== null && serverComponentClaims.claimed(node);
}
var serverComponentClaims = null;
function classListToObject(classList) {
  if (Array.isArray(classList)) {
    const result = {};
    flattenClassList(classList, result);
    classList = result;
  }
  if (classList && typeof classList === "object") {
    const result = {}, keys = Object.keys(classList);
    for (let i = 0, len = keys.length; i < len; i++) {
      const key = keys[i];
      if (!classList[key]) continue;
      const classNames = key.trim().split(/\s+/);
      for (let j = 0, nameLen = classNames.length; j < nameLen; j++) classNames[j] && (result[classNames[j]] = true);
    }
    return result;
  }
  return classList;
}
function flattenClassList(list, result) {
  for (let i = 0, len = list.length; i < len; i++) {
    const item = list[i];
    if (Array.isArray(item)) flattenClassList(item, result);
    else if (typeof item === "object" && item != null) Object.assign(result, item);
    else if (typeof item !== "boolean" && (item || item === 0)) result[item] = true;
  }
}
function insertExpression(parent, value, current, marker) {
  if (hydrationRt !== null && isHydrating(parent)) {
    if (value && value !== current) {
      const arr = Array.isArray(value);
      for (const n of arr ? value : [value]) {
        if (n && n.nodeType) {
          if (!isHydrating(n)) return current;
        } else if (arr && (typeof n === "string" || typeof n === "number")) {
          return current;
        }
      }
    }
    return value;
  }
  if (value === current) return value;
  if (hydrationRt !== null && sharedConfig.hydrating && value && value.length !== 0) {
    const tracked = [].concat(current ?? []);
    if ([].concat(value).every((n) => (n === tracked[0] && tracked.shift(), n?.parentNode === parent)) && !tracked.length) return value;
  }
  const t = typeof value;
  if (t === "string" || t === "number") {
    const tc = typeof current;
    if (tc === "string" || tc === "number") {
      parent.firstChild.data = value;
    } else {
      if (ownsAllChildren(parent, current)) parent.textContent = value;
      else {
        removeOwnedChildren(parent, current);
        parent.insertBefore(document.createTextNode(value), parent.firstChild);
      }
    }
  } else if (value === void 0) {
    cleanChildren(parent, current, marker);
  } else if (value.nodeType) {
    if (Array.isArray(current)) {
      cleanChildren(parent, current, marker ?? null, value);
    } else if (current != null && current.nodeType) {
      current.parentNode === parent ? parent.replaceChild(value, current) : parent.appendChild(value);
    } else if (current != null && parent.firstChild) {
      parent.replaceChild(value, parent.firstChild);
    } else {
      parent.appendChild(value);
    }
    if (marker || value[$$SLOT]) value[$$SLOT] = marker || parent;
  } else if (Array.isArray(value)) {
    const currentArray = Array.isArray(current);
    for (let i = 0, len = value.length; i < len; i++) {
      const item = value[i], t2 = typeof item;
      if (t2 === "string" || t2 === "number") {
        const prev = currentArray ? current[i] : void 0;
        if (prev && prev.nodeType === 3) {
          const last = prev._$d;
          if (last !== item && (last !== void 0 || prev.data !== "" + item)) prev.data = prev._$d = item;
          value[i] = prev;
        } else value[i] = document.createTextNode(item);
      }
    }
    if (value.length === 0) {
      cleanChildren(parent, current, marker);
    } else if (currentArray) {
      reconcileArrays(parent, current, value, marker);
    } else {
      if (current != null) cleanChildren(parent, current);
      reconcileArrays(parent, [], value);
    }
  } else ;
  selectInsert && selectInsert(parent);
  return value;
}
function normalize(value, current, multi, doNotUnwrap) {
  value = flatten(value, {
    skipNonRendered: true,
    doNotUnwrap
  });
  if (doNotUnwrap && typeof value === "function") return value;
  if (multi && !Array.isArray(value)) value = [value != null ? value : ""];
  if (hydrationRt !== null && sharedConfig.hydrating && Array.isArray(value)) {
    for (let i = 0, len = value.length; i < len; i++) {
      const item = value[i], prev = current && current[i], t = typeof item;
      if ((t === "string" || t === "number") && prev && prev.nodeType === 3 && isHydrating(prev)) value[i] = prev;
    }
  }
  return value;
}
function ownsAllChildren(parent, current) {
  if (current == null) return true;
  if (Array.isArray(current)) {
    return current.length ? parent.firstChild === current[0] && parent.lastChild === current[current.length - 1] : parent.firstChild === null;
  }
  if (current === "") return parent.firstChild === null;
  if (current.nodeType) return parent.firstChild === current && parent.lastChild === current;
  const first = parent.firstChild;
  return first !== null && first.nodeType === 3 && parent.lastChild === first;
}
function removeOwnedChildren(parent, current) {
  if (Array.isArray(current)) {
    for (let i = 0; i < current.length; i++) {
      const el = current[i];
      if (el.parentNode === parent) el.remove();
    }
  } else if (current.nodeType) {
    if (current.parentNode === parent) current.remove();
  } else {
    const first = parent.firstChild;
    if (first && first.nodeType === 3) first.remove();
  }
}
function cleanChildren(parent, current, marker, replacement) {
  if (marker === void 0) {
    if (ownsAllChildren(parent, current)) return parent.textContent = "";
    return removeOwnedChildren(parent, current);
  }
  if (current.length) {
    let inserted = false;
    for (let i = current.length - 1; i >= 0; i--) {
      const el = current[i];
      if (replacement !== el) {
        const tag = el[$$SLOT];
        const owns = el.parentNode === parent && (!tag || tag === (marker || parent));
        if (replacement && !inserted && !i) owns ? parent.replaceChild(replacement, el) : parent.insertBefore(replacement, marker);
        else if (owns) el.remove();
      } else inserted = true;
    }
  } else if (replacement) parent.insertBefore(replacement, marker);
  if (replacement && (marker || replacement[$$SLOT])) replacement[$$SLOT] = marker || parent;
}

// src/propsDump.ts
function describe(v) {
  if (v === null) return "null";
  if (v === void 0) return "undefined";
  if (typeof v === "function") {
    const f = v;
    return `\u0192 ${f.name || "anonymous"}(${f.length})`;
  }
  if (Array.isArray(v)) return `Array(${v.length})`;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    const keys = Object.keys(v);
    return `{${keys.slice(0, 6).join(", ")}${keys.length > 6 ? ", \u2026" : ""}}`;
  }
  if (typeof v === "string") return JSON.stringify(v);
  return String(v);
}
var kindOf = (v) => typeof v === "function" ? "function" : Array.isArray(v) ? "array" : v !== null && typeof v === "object" ? "object" : "primitive";
var WEIGHT = { object: 0, array: 1, function: 2, primitive: 3 };
function dumpProps(source, options = {}) {
  const maxDepth = options.depth ?? 1;
  const maxItems = options.maxItems ?? 8;
  const skip = new Set(options.skip ?? []);
  const out = [];
  const seen = /* @__PURE__ */ new WeakSet();
  const walk = (obj, depth, prefix) => {
    const entries = Object.keys(obj).map((key) => {
      let raw;
      try {
        raw = obj[key];
      } catch (e) {
        raw = `\u2039\u043E\u0448\u0438\u0431\u043A\u0430 \u0447\u0442\u0435\u043D\u0438\u044F: ${e?.message ?? e}\u203A`;
      }
      return { key, raw, kind: kindOf(raw) };
    });
    entries.sort((a, b) => WEIGHT[a.kind] - WEIGHT[b.kind] || a.key.localeCompare(b.key));
    for (const e of entries) {
      const path = prefix ? `${prefix}.${e.key}` : e.key;
      out.push({
        key: e.key,
        path,
        depth,
        type: typeof e.raw,
        kind: e.kind,
        value: describe(e.raw),
        raw: e.raw
      });
      if (depth >= maxDepth || skip.has(path) || skip.has(e.key)) continue;
      if (e.kind !== "object" && e.kind !== "array") continue;
      const child = e.raw;
      if (seen.has(child)) continue;
      seen.add(child);
      if (e.kind === "array") {
        const arr = child;
        for (let i = 0; i < Math.min(arr.length, maxItems); i++) {
          const item = arr[i];
          out.push({
            key: `[${i}]`,
            path: `${path}[${i}]`,
            depth: depth + 1,
            type: typeof item,
            kind: kindOf(item),
            value: describe(item),
            raw: item
          });
        }
        if (arr.length > maxItems) {
          out.push({
            key: `\u2026\u0435\u0449\u0451 ${arr.length - maxItems}`,
            path: `${path}[\u2026]`,
            depth: depth + 1,
            type: "array",
            kind: "primitive",
            value: "",
            raw: void 0
          });
        }
        continue;
      }
      walk(child, depth + 1, path);
    }
  };
  walk(source, 0, "");
  return out;
}

// src/DumbPropsTable.tsx
var _tmpl$ = /* @__PURE__ */ template(`<div class="mb-1 font-bold">`);
var _tmpl$2 = /* @__PURE__ */ template(`<thead><tr><th>\u043F\u0440\u043E\u043F</th><th>\u0442\u0438\u043F</th><th>\u0437\u043D\u0430\u0447\u0435\u043D\u0438\u0435`);
var _tmpl$3 = /* @__PURE__ */ template(`<div><table class="table table-xs font-mono"><tbody>`);
var _tmpl$4 = /* @__PURE__ */ template(`<tr><td></td><td class=whitespace-nowrap style="color:var(--dumb-props-dim, var(--color-base-content, #475569))"></td><td class="break-all whitespace-pre-wrap">`);
var KIND_COLOR = {
  object: "var(--dumb-props-object, var(--color-secondary, #6d28d9))",
  array: "var(--dumb-props-array, var(--color-accent, #0e7490))",
  function: "var(--dumb-props-function, var(--color-warning, #9a3412))",
  primitive: "inherit"
};
function DumbPropsTable(props) {
  const rows = createMemo(() => dumpProps(props.value, {
    depth: props.depth,
    maxItems: props.maxItems,
    skip: props.skip
  }));
  var _el$ = _tmpl$3(), _el$3 = _el$.firstChild, _el$5 = _el$3.firstChild;
  insert(_el$, createComponent(Show, {
    get when() {
      return props.title;
    },
    get children() {
      var _el$2 = _tmpl$();
      insert(_el$2, () => props.title);
      return _el$2;
    }
  }), _el$3);
  insert(_el$3, createComponent(Show, {
    get when() {
      return !props.headless;
    },
    get children() {
      return _tmpl$2();
    }
  }), _el$5);
  insert(_el$5, createComponent(For, {
    get each() {
      return rows();
    },
    children: (r) => (() => {
      var _el$6 = _tmpl$4(), _el$7 = _el$6.firstChild, _el$8 = _el$7.nextSibling, _el$9 = _el$8.nextSibling;
      insert(_el$7, () => r.key);
      insert(_el$8, () => r.type);
      insert(_el$9, () => r.value);
      effect(() => ({
        e: `whitespace-nowrap ${r.depth === 0 ? "font-bold" : ""}`,
        t: `${r.depth * (props.indent ?? 14)}px`,
        a: KIND_COLOR[r.kind],
        o: r.path
      }), ({
        e,
        t,
        a,
        o
      }, _p$) => {
        className(_el$7, e, _p$?.e);
        t !== _p$?.t && setStyleProperty(_el$7, "padding-left", t);
        a !== _p$?.a && setStyleProperty(_el$7, "color", a);
        o !== _p$?.o && setAttribute(_el$7, "title", o);
      });
      return _el$6;
    })()
  }));
  effect(() => props.class, (_v$, _$p) => {
    className(_el$, _v$, _$p);
  });
  return _el$;
}

export { DumbPropsTable, describe, dumpProps };
