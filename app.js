/* ============================================================
   Groceries — app.js
   ============================================================ */
import { seedToCatalog } from "./catalog.js";
import { Sync, CFG, loadLocal, saveLocal } from "./sync.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10);
const haptic = (ms = 8) => { try { navigator.vibrate?.(ms); } catch {} };

/* ---------------- STATE ---------------- */
let state = loadLocal() || {
  catalog: seedToCatalog(),
  list: [],     // {id, emoji, name, note, cat, done, addedAt}
  done: [],     // completed items still visible until cleared
  updatedAt: Date.now()
};
if (!state.catalog?.length) state.catalog = seedToCatalog();
state.list ||= []; state.done ||= [];

const sync = new Sync();

function commit({ push = true } = {}) {
  state.updatedAt = Date.now();
  saveLocal(state);
  if (push) sync.push(state);
  render();
}

sync.addEventListener("remote", (e) => {
  const r = e.detail;
  state = { ...state, list: r.list || [], catalog: r.catalog || state.catalog, done: r.done || [], updatedAt: r.updatedAt };
  saveLocal(state);
  render();
  toast("Synced");
});
sync.addEventListener("status", () => paintSyncStatus());
if (sync.enabled) sync.start();

/* ============================================================
   SHEET ENGINE — open/close + swipe-down-anywhere to dismiss
   ============================================================ */
const scrim = $("#scrim");
let openSheet = null;
let returnTo = null;   // sheet to restore when a stacked sheet closes

function sheetOpen(el, { restore = null } = {}) {
  if (openSheet === el) return;
  if (openSheet) closeSheet({ instant: true, keepReturn: true });
  returnTo = restore;
  openSheet = el;
  el.setAttribute("aria-hidden", "false");
  el.style.visibility = "visible";
  // force reflow so the transform transition runs
  void el.offsetHeight;
  el.classList.add("open");
  scrim.classList.add("on");
  document.body.classList.add("sheet-open");
  haptic(6);
}

function closeSheet({ instant = false, keepReturn = false } = {}) {
  const el = openSheet;
  if (!el) return;
  openSheet = null;
  el.classList.remove("open", "dragging");
  el.style.transform = "";
  el.setAttribute("aria-hidden", "true");
  const back = returnTo;
  if (!keepReturn) returnTo = null;
  if (!back) {
    scrim.classList.remove("on");
    document.body.classList.remove("sheet-open");
  }
  const hide = () => { if (!el.classList.contains("open")) el.style.visibility = "hidden"; };
  instant ? hide() : setTimeout(hide, 500);
  document.activeElement?.blur?.();
  if (back && !keepReturn) setTimeout(() => sheetOpen(back), 120);
}

scrim.addEventListener("click", () => closeSheet());
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheet(); });
$$("[data-close-sheet]").forEach((b) => b.addEventListener("click", () => closeSheet()));

/* --- Drag to dismiss: works anywhere on the sheet.
   A drag starting inside a scrollable body only dismisses when that
   body is already scrolled to the top (native iOS behaviour). --- */
function attachDrag(sheet) {
  let startY = 0, startX = 0, dy = 0, dragging = false, decided = false, allow = false;
  let scroller = null, lastY = 0, lastT = 0, velocity = 0;

  const bodyOf = (t) => t.closest(".sheet-body, .chips, .emoji-picker");

  sheet.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    startY = lastY = t.clientY; startX = t.clientX;
    dy = 0; dragging = true; decided = false; allow = false;
    velocity = 0; lastT = performance.now();
    scroller = bodyOf(e.target);
  }, { passive: true });

  sheet.addEventListener("touchmove", (e) => {
    if (!dragging) return;
    const t = e.touches[0];
    dy = t.clientY - startY;
    const dx = t.clientX - startX;

    if (!decided) {
      if (Math.abs(dy) < 5 && Math.abs(dx) < 5) return;
      decided = true;
      const grabber = e.target.closest(".grabber-zone, .sheet-nav");
      const atTop = !scroller || scroller.scrollTop <= 0;
      allow = dy > 0 && Math.abs(dy) > Math.abs(dx) && (!!grabber || atTop);
      if (allow) {
        sheet.classList.add("dragging");
        document.activeElement?.blur?.();
      }
    }
    if (!allow) return;
    e.preventDefault();

    const now = performance.now();
    if (now > lastT) velocity = (t.clientY - lastY) / (now - lastT);
    lastY = t.clientY; lastT = now;

    // rubber-band if dragged upward past origin
    const y = dy < 0 ? dy / 4 : dy;
    sheet.style.transform = `translate3d(0,${y}px,0)`;
    const h = sheet.offsetHeight || 1;
    scrim.style.opacity = String(Math.max(0, 1 - (y / h) * 1.4));
  }, { passive: false });

  const end = () => {
    if (!dragging) return;
    dragging = false;
    sheet.classList.remove("dragging");
    scrim.style.opacity = "";
    if (!allow) return;
    const h = sheet.offsetHeight || 1;
    const flung = velocity > 0.55;
    if (flung || dy > h * 0.28) {
      sheet.style.transform = "";
      closeSheet();
      haptic(10);
    } else {
      sheet.style.transform = "";
    }
  };
  sheet.addEventListener("touchend", end);
  sheet.addEventListener("touchcancel", end);

  /* Pointer (desktop) fallback */
  let pDown = false, pStart = 0, pDy = 0, pScroller = null;
  sheet.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "touch") return;
    if (e.target.closest("input,textarea,button")) return;
    pDown = true; pStart = e.clientY; pDy = 0;
    pScroller = bodyOf(e.target);
  });
  window.addEventListener("pointermove", (e) => {
    if (!pDown) return;
    pDy = e.clientY - pStart;
    if (pDy <= 0 || (pScroller && pScroller.scrollTop > 0)) return;
    sheet.classList.add("dragging");
    sheet.style.transform = `translate3d(0,${pDy}px,0)`;
  });
  window.addEventListener("pointerup", () => {
    if (!pDown) return;
    pDown = false;
    sheet.classList.remove("dragging");
    sheet.style.transform = "";
    if (pDy > (sheet.offsetHeight || 1) * 0.25) closeSheet();
  });
}
$$(".sheet").forEach(attachDrag);

/* ============================================================
   TOAST
   ============================================================ */
let toastT;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("on"), 1900);
}

/* ============================================================
   MAIN LIST RENDER
   ============================================================ */
const listEl = $("#list");
const doneListEl = $("#done-list");

function checkSvg() {
  return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
}

function rowNode(item, isDone) {
  const li = document.createElement("li");
  li.className = "row" + (isDone ? " checked" : "");
  li.dataset.id = item.id;
  li.innerHTML = `
    <div class="row-actions">
      <button class="act-edit" data-act="edit">Edit</button>
      <button data-act="delete">Delete</button>
    </div>
    <div class="row-inner">
      <button class="check" data-act="check" aria-label="Toggle">${checkSvg()}</button>
      <span class="row-emoji">${item.emoji || "🛒"}</span>
      <span class="row-text">
        <div class="row-name">${escapeHtml(item.name)}</div>
        ${item.note ? `<div class="row-note">${escapeHtml(item.note)}</div>` : ""}
      </span>
    </div>`;
  attachSwipe(li);
  return li;
}

function escapeHtml(s = "") {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function render() {
  listEl.innerHTML = "";
  state.list.forEach((it, i) => {
    const n = rowNode(it, false);
    n.style.animationDelay = `${Math.min(i, 12) * 22}ms`;
    listEl.appendChild(n);
  });

  doneListEl.innerHTML = "";
  state.done.forEach((it) => doneListEl.appendChild(rowNode(it, true)));

  $("#empty").hidden = state.list.length > 0;
  $("#done-section").hidden = state.done.length === 0;
  $("#done-count").textContent = `${state.done.length} Completed`;
  $("#finish-btn").hidden = state.done.length === 0;

  const n = state.list.length;
  $("#nav-sub").textContent = n === 0
    ? (state.done.length ? "All done — nice work" : "Nothing on the list")
    : `${n} item${n === 1 ? "" : "s"} to buy`;
}

/* ---------------- ROW ACTIONS ---------------- */
function findItem(id) {
  let i = state.list.findIndex((x) => x.id === id);
  if (i >= 0) return { arr: state.list, i, item: state.list[i], done: false };
  i = state.done.findIndex((x) => x.id === id);
  if (i >= 0) return { arr: state.done, i, item: state.done[i], done: true };
  return null;
}

function toggleItem(id, btn) {
  const f = findItem(id);
  if (!f) return;
  haptic(f.done ? 6 : 12);
  btn?.classList.add("popping");
  setTimeout(() => btn?.classList.remove("popping"), 440);
  f.arr.splice(f.i, 1);
  if (f.done) { state.list.unshift(f.item); }
  else {
    state.done.unshift(f.item);
    $("#done-section").classList.add("open");
  }
  setTimeout(() => commit(), f.done ? 0 : 220);
  // optimistic visual
  const row = listEl.querySelector(`[data-id="${id}"]`) || doneListEl.querySelector(`[data-id="${id}"]`);
  row?.classList.toggle("checked", !f.done);
}

function deleteItem(id) {
  const f = findItem(id);
  if (!f) return;
  const row = document.querySelector(`.row[data-id="${id}"]`);
  row?.classList.add("leaving");
  haptic(14);
  setTimeout(() => {
    const g = findItem(id);           // re-resolve: index may have shifted
    if (g) g.arr.splice(g.i, 1);
    commit();
  }, 260);
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-act]");
  if (!btn) return;
  const row = btn.closest(".row");
  if (!row) return;
  const id = row.dataset.id;
  const act = btn.dataset.act;
  if (act === "check") toggleItem(id, btn);
  else if (act === "delete") { resetSwipes(); deleteItem(id); }
  else if (act === "edit") { resetSwipes(); openItemEditor(id); }
});

/* double-purpose: tapping the row body opens the editor */
document.addEventListener("click", (e) => {
  const inner = e.target.closest(".row-inner");
  if (!inner || e.target.closest("[data-act]")) return;
  if (inner.dataset.swiped === "1") { resetSwipes(); return; }
  openItemEditor(inner.closest(".row").dataset.id);
});

/* ---------------- SWIPE TO REVEAL ---------------- */
const REVEAL = 176;
function resetSwipes() {
  $$(".row-inner").forEach((el) => { el.style.transform = ""; el.dataset.swiped = "0"; });
}
function attachSwipe(li) {
  const inner = li.querySelector(".row-inner");
  let x0 = 0, y0 = 0, dx = 0, active = false, decided = false, horizontal = false, base = 0;

  inner.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    base = inner.dataset.swiped === "1" ? -REVEAL : 0;
    dx = 0; active = true; decided = false; horizontal = false;
  }, { passive: true });

  inner.addEventListener("touchmove", (e) => {
    if (!active) return;
    const t = e.touches[0];
    dx = t.clientX - x0;
    const dy = t.clientY - y0;
    if (!decided) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      decided = true;
      horizontal = Math.abs(dx) > Math.abs(dy) * 1.3;
      if (horizontal) { resetOthers(inner); inner.classList.add("dragging"); }
    }
    if (!horizontal) return;
    e.preventDefault();
    let x = base + dx;
    if (x > 0) x = x / 5;
    if (x < -REVEAL) x = -REVEAL - (Math.abs(x) - REVEAL) / 4;
    inner.style.transform = `translate3d(${x}px,0,0)`;
  }, { passive: false });

  const end = () => {
    if (!active) return;
    active = false;
    inner.classList.remove("dragging");
    if (!horizontal) return;
    const x = base + dx;
    if (x < -REVEAL * 0.55) {
      inner.style.transform = `translate3d(${-REVEAL}px,0,0)`;
      inner.dataset.swiped = "1"; haptic(8);
    } else {
      inner.style.transform = "";
      inner.dataset.swiped = "0";
    }
  };
  inner.addEventListener("touchend", end);
  inner.addEventListener("touchcancel", end);
}
function resetOthers(keep) {
  $$(".row-inner").forEach((el) => { if (el !== keep) { el.style.transform = ""; el.dataset.swiped = "0"; } });
}

/* ---------------- DONE SECTION ---------------- */
$("#done-toggle").addEventListener("click", (e) => {
  if (e.target.id === "clear-done") return;
  $("#done-section").classList.toggle("open");
  haptic(6);
});
$("#clear-done").addEventListener("click", (e) => {
  e.stopPropagation();
  state.done = []; commit(); toast("Completed cleared");
});

$("#finish-btn").addEventListener("click", () => {
  const n = state.done.length;
  state.done = [];
  commit();
  haptic(20);
  toast(`Shopping done · ${n} item${n === 1 ? "" : "s"} 🎉`);
});

/* ---------------- MORE MENU ---------------- */
$("#more-btn").addEventListener("click", () => sheetOpen($("#sheet-more")));
$("#act-uncheck").addEventListener("click", () => {
  state.list = [...state.done, ...state.list]; state.done = [];
  commit(); closeSheet(); toast("Unchecked all");
});
$("#act-sort").addEventListener("click", () => {
  const order = new Map(state.catalog.map((c, i) => [c.id, i]));
  state.list.sort((a, b) => (order.get(a.cat) ?? 99) - (order.get(b.cat) ?? 99) || a.name.localeCompare(b.name));
  commit(); closeSheet(); toast("Sorted by category");
});
$("#act-clear-all").addEventListener("click", () => {
  state.list = []; state.done = [];
  commit(); closeSheet(); toast("List cleared");
});

/* ============================================================
   BROWSE SHEET
   ============================================================ */
const browseSheet = $("#sheet-browse");
const bodyEl = $("#browse-body");
let selection = new Map();   // catalogItemId -> {emoji,name,cat,qty}
let activeCat = "all";
let query = "";
let editingCatalog = false;

$("#browse-btn").addEventListener("click", () => {
  selection.clear(); query = ""; activeCat = "all"; editingCatalog = false;
  browseSheet.classList.remove("sheet-browse-editing");
  $("#browse-edit").textContent = "Edit";
  $("#search").value = ""; $("#search-clear").hidden = true;
  renderChips(); renderCatalog(); updateCta();
  sheetOpen(browseSheet);
});
$("#browse-close").addEventListener("click", () => closeSheet());

function renderChips() {
  const chips = $("#chips");
  chips.innerHTML = "";
  const all = document.createElement("button");
  all.className = "chip" + (activeCat === "all" ? " on" : "");
  all.innerHTML = `<span>🛒</span><span>All</span>`;
  all.onclick = () => { activeCat = "all"; renderChips(); renderCatalog(); };
  chips.appendChild(all);
  state.catalog.forEach((c) => {
    const b = document.createElement("button");
    b.className = "chip" + (activeCat === c.id ? " on" : "");
    b.innerHTML = `<span>${c.emoji}</span><span>${escapeHtml(c.name)}</span>`;
    b.onclick = () => {
      activeCat = c.id; renderChips(); renderCatalog();
      $(`.group[data-cat="${c.id}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    chips.appendChild(b);
  });
}

const onListNames = () => new Set(
  [...state.list, ...state.done].map((i) => i.name.toLowerCase())
);

function renderCatalog() {
  const q = query.trim().toLowerCase();
  const onList = onListNames();
  bodyEl.innerHTML = "";
  const cats = activeCat === "all" ? state.catalog : state.catalog.filter((c) => c.id === activeCat);
  let shown = 0;

  cats.forEach((c, gi) => {
    const items = c.items.filter((i) => !q || i.name.toLowerCase().includes(q));
    if (!items.length && q) return;
    shown += items.length;

    const g = document.createElement("section");
    g.className = "group"; g.dataset.cat = c.id;
    g.style.animationDelay = `${Math.min(gi, 8) * 26}ms`;
    g.innerHTML = `<div class="group-head"><span>${c.emoji}</span><span>${escapeHtml(c.name)}</span></div>`;
    const grid = document.createElement("div");
    grid.className = "grid";

    items.forEach((it) => {
      const cell = document.createElement("button");
      const sel = selection.get(it.id);
      cell.className = "cell" + (sel ? " sel" : "") + (onList.has(it.name.toLowerCase()) && !sel ? " on-list" : "");
      cell.innerHTML = `
        <span class="badge"><svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
        <span class="qty${sel && sel.qty > 1 ? " show" : ""}">${sel?.qty > 1 ? "×" + sel.qty : ""}</span>
        <span class="ce">${it.emoji}</span>
        <span class="cn">${escapeHtml(it.name)}</span>
        <span class="del">✕</span>`;
      cell.onclick = (e) => {
        if (editingCatalog) {
          if (e.target.closest(".del")) removeCatalogItem(c.id, it.id);
          else editCatalogItem(c.id, it.id);
          return;
        }
        toggleSelect(it, c.id, cell);
      };
      grid.appendChild(cell);
    });

    if (!q) {
      const add = document.createElement("button");
      add.className = "cell add-new";
      add.innerHTML = `<span class="ce">＋</span><span class="cn">Add item</span>`;
      add.onclick = () => addCatalogItem(c.id);
      grid.appendChild(add);
    }

    g.appendChild(grid);
    bodyEl.appendChild(g);
  });

  if (q && shown === 0) {
    const d = document.createElement("div");
    d.className = "empty";
    d.innerHTML = `<div class="empty-emoji">🔍</div>
      <div class="empty-title">No matches</div>
      <div class="empty-sub">Add “${escapeHtml(query)}” as a new item</div>`;
    const b = document.createElement("button");
    b.className = "plain-row"; b.textContent = `Add “${query}”`;
    b.style.margin = "16px auto"; b.style.maxWidth = "260px";
    b.onclick = () => {
      addToList([{ emoji: guessEmoji(query), name: titleCase(query), cat: "custom" }]);
      $("#search").value = ""; query = ""; renderCatalog();
    };
    d.appendChild(b);
    bodyEl.appendChild(d);
  }
}

function toggleSelect(it, catId, cell) {
  const cur = selection.get(it.id);
  if (!cur) {
    selection.set(it.id, { emoji: it.emoji, name: it.name, cat: catId, qty: 1 });
    cell.classList.add("sel");
    haptic(9);
  } else if (cur.qty < 9) {
    cur.qty++; haptic(6);
  } else {
    selection.delete(it.id); cell.classList.remove("sel"); haptic(4);
  }
  const s = selection.get(it.id);
  const q = cell.querySelector(".qty");
  q.textContent = s && s.qty > 1 ? "×" + s.qty : "";
  q.classList.toggle("show", !!(s && s.qty > 1));
  if (!s) cell.classList.remove("sel");
  updateCta();
}

function updateCta() {
  const btn = $("#add-selected");
  const total = [...selection.values()].reduce((a, b) => a + b.qty, 0);
  btn.disabled = total === 0;
  $("#add-cta-label").textContent = total === 0
    ? "Select items"
    : `Add ${total} item${total === 1 ? "" : "s"}`;
}

$("#add-selected").addEventListener("click", () => {
  const items = [];
  selection.forEach((v) => items.push({ emoji: v.emoji, name: v.name, cat: v.cat, note: v.qty > 1 ? `×${v.qty}` : "" }));
  addToList(items);
  const n = items.reduce((a, b) => a + 1, 0);
  selection.clear(); updateCta(); renderCatalog();
  haptic(16);
  closeSheet();
  setTimeout(() => toast(`Added ${n} item${n === 1 ? "" : "s"}`), 220);
});

function addToList(items) {
  const existing = new Map(state.list.map((i) => [i.name.toLowerCase(), i]));
  items.forEach((it) => {
    const dup = existing.get(it.name.toLowerCase());
    if (dup) { dup.note = it.note || dup.note; return; }
    state.list.push({ id: uid(), emoji: it.emoji, name: it.name, note: it.note || "", cat: it.cat || "custom", addedAt: Date.now() });
  });
  commit();
}

/* ---------------- SEARCH ---------------- */
$("#search").addEventListener("input", (e) => {
  query = e.target.value;
  $("#search-clear").hidden = !query;
  renderCatalog();
});
$("#search-clear").addEventListener("click", () => {
  query = ""; $("#search").value = ""; $("#search-clear").hidden = true; renderCatalog();
});

/* ---------------- CATALOG EDITING ---------------- */
$("#browse-edit").addEventListener("click", () => {
  editingCatalog = !editingCatalog;
  browseSheet.classList.toggle("sheet-browse-editing", editingCatalog);
  $("#browse-edit").textContent = editingCatalog ? "Done" : "Edit";
  if (editingCatalog) { selection.clear(); updateCta(); }
  renderCatalog();
  haptic(8);
});

function removeCatalogItem(catId, itemId) {
  const c = state.catalog.find((x) => x.id === catId);
  c.items = c.items.filter((i) => i.id !== itemId);
  commit(); renderCatalog(); haptic(12);
}

let editorTarget = null; // {mode, catId, itemId} | {mode:'list', id}
function addCatalogItem(catId) {
  editorTarget = { mode: "catalog-new", catId };
  fillEditor({ emoji: "🛒", name: "" }, "New Item", false);
  sheetOpen($("#sheet-edit"), { restore: browseSheet });
  setTimeout(() => $("#edit-name").focus(), 460);
}
function editCatalogItem(catId, itemId) {
  const it = state.catalog.find((c) => c.id === catId).items.find((i) => i.id === itemId);
  editorTarget = { mode: "catalog", catId, itemId };
  fillEditor(it, "Edit Item", true);
  sheetOpen($("#sheet-edit"), { restore: browseSheet });
}
function openItemEditor(id) {
  const f = findItem(id);
  if (!f) return;
  editorTarget = { mode: "list", id };
  fillEditor(f.item, "Edit Item", true, true);
  sheetOpen($("#sheet-edit"));
}

function fillEditor(item, title, showDelete, showNote = false) {
  $("#edit-title").textContent = title;
  $("#edit-emoji").value = item.emoji || "🛒";
  $("#edit-name").value = item.name || "";
  $("#edit-note").value = item.note || "";
  $("#edit-note-field").hidden = !showNote;
  $("#edit-delete").hidden = !showDelete;
  renderEmojiPicker();
}

const PICKER = "🛒 🍎 🍌 🥑 🥦 🥕 🍅 🥔 🧅 🧄 🍞 🥛 🧀 🥚 🍗 🥩 🐟 🍤 🍚 🍝 🫙 🥫 🧂 🍯 ☕️ 🍵 🧃 🍺 🍷 🧻 🧼 🧴 🪥 💊 🐕 🐈 🍼 🧊 🍫 🍿 🌮 🥐 🧁 🌶️ 🥜".split(" ");
function renderEmojiPicker() {
  const p = $("#emoji-picker");
  p.innerHTML = "";
  PICKER.forEach((e) => {
    const b = document.createElement("button");
    b.textContent = e;
    b.onclick = () => { $("#edit-emoji").value = e; haptic(5); };
    p.appendChild(b);
  });
}

$("#edit-save").addEventListener("click", () => {
  const emoji = $("#edit-emoji").value.trim() || "🛒";
  const name = $("#edit-name").value.trim();
  const note = $("#edit-note").value.trim();
  if (!name) { toast("Name can't be empty"); return; }
  const t = editorTarget;
  if (t.mode === "list") {
    const f = findItem(t.id);
    if (f) Object.assign(f.item, { emoji, name, note });
  } else if (t.mode === "catalog") {
    const it = state.catalog.find((c) => c.id === t.catId).items.find((i) => i.id === t.itemId);
    Object.assign(it, { emoji, name });
  } else if (t.mode === "catalog-new") {
    state.catalog.find((c) => c.id === t.catId).items.push({ id: uid(), emoji, name });
  }
  commit();
  renderChips();
  renderCatalog();
  closeSheet();
  haptic(10);
});

$("#edit-delete").addEventListener("click", () => {
  const t = editorTarget;
  if (t.mode === "list") { deleteItem(t.id); }
  else if (t.mode === "catalog") { removeCatalogItem(t.catId, t.itemId); }
  closeSheet();
});

/* ============================================================
   QUICK ADD
   ============================================================ */
$("#quick-btn").addEventListener("click", () => {
  $("#quick-text").value = "";
  sheetOpen($("#sheet-quick"));
  setTimeout(() => $("#quick-text").focus(), 440);
});
$("#quick-save").addEventListener("click", () => {
  const lines = $("#quick-text").value.split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) { closeSheet(); return; }
  const items = lines.map((line) => {
    const m = line.match(/^(\p{Extended_Pictographic}[‍️\p{Extended_Pictographic}]*)\s*(.*)$/u);
    if (m && m[2]) return { emoji: m[1], name: titleCase(m[2]) };
    return { emoji: guessEmoji(line), name: titleCase(line) };
  });
  addToList(items);
  closeSheet();
  haptic(14);
  setTimeout(() => toast(`Added ${items.length} item${items.length === 1 ? "" : "s"}`), 200);
});

function titleCase(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function guessEmoji(text) {
  const t = text.toLowerCase();
  for (const c of state.catalog) {
    for (const i of c.items) {
      const n = i.name.toLowerCase();
      if (t === n || t.includes(n) || n.includes(t)) return i.emoji;
    }
  }
  return "🛒";
}

/* ============================================================
   SETTINGS + SYNC
   ============================================================ */
$("#settings-btn").addEventListener("click", () => {
  const c = CFG.get();
  $("#sb-url").value = c.url || "";
  $("#sb-key").value = c.key || "";
  $("#sb-room").value = c.room || "";
  paintSyncStatus();
  sheetOpen($("#sheet-settings"));
});

$("#settings-save").addEventListener("click", () => {
  const cfg = {
    url: $("#sb-url").value.trim(),
    key: $("#sb-key").value.trim(),
    room: $("#sb-room").value.trim()
  };
  if (cfg.url && cfg.key && cfg.room) {
    sync.configure(cfg);
    toast("Sync enabled");
    setTimeout(() => sync.push(state), 400);
  } else {
    toast("Fill in all three fields");
    return;
  }
  closeSheet();
});

$("#sb-disconnect").addEventListener("click", () => {
  sync.disconnect();
  $("#sb-url").value = $("#sb-key").value = $("#sb-room").value = "";
  paintSyncStatus();
  toast("Sync turned off");
});

function paintSyncStatus() {
  const box = $("#sync-status"), txt = $("#sync-text");
  if (!box) return;
  box.classList.remove("ok", "err");
  if (!sync.enabled) { txt.textContent = "Local only — this device"; return; }
  if (sync.status === "ok") { box.classList.add("ok"); txt.textContent = `Synced · room “${CFG.get().room}”`; }
  else if (sync.status === "err") { box.classList.add("err"); txt.textContent = "Sync error — check URL and key"; }
  else txt.textContent = "Connecting…";
}

$("#reset-catalog").addEventListener("click", () => {
  state.catalog = seedToCatalog();
  commit(); renderChips(); renderCatalog();
  toast("Catalog reset");
});

$("#export-data").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `groceries-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});

/* ============================================================
   SCROLL / NAV CONDENSE
   ============================================================ */
const scroller = $("#scroll");
scroller.addEventListener("scroll", () => {
  $("#nav").classList.toggle("condensed", scroller.scrollTop > 34);
}, { passive: true });

/* dismiss swiped rows on outside tap */
document.addEventListener("touchstart", (e) => {
  if (!e.target.closest(".row")) resetSwipes();
}, { passive: true });

/* ============================================================
   BOOT
   ============================================================ */
render();
paintSyncStatus();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  });
}
