/* ═════════════════════════ 動態細節（樣式在 motion.css） ═════════════════════════
   都是「錦上添花」：系統開了「減少動態效果」就直接用原本的行為。 */
const RM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const HTML = document.documentElement;

/* 3 中英切換：先淡出（160ms），換完語言再淡入；語言鈕的「中／EN」翻牌換位 */
$("#langBtn").onclick = () => {
  const to = isEN() ? "zh" : "en";
  if (RM()) return setLang(to);
  const btn = $("#langBtn");
  HTML.classList.remove("lx-in"); HTML.classList.add("lx-out");
  setTimeout(() => {
    setLang(to);
    HTML.classList.remove("lx-out"); HTML.classList.add("lx-in");
    btn.classList.remove("lx"); void btn.offsetWidth; btn.classList.add("lx");
    setTimeout(() => { HTML.classList.remove("lx-in"); btn.classList.remove("lx"); }, 500);
  }, 160);
};

/* 6 換主題或配色：顏色淡入淡出（只在按下的那一刻加上，平常不影響其他動畫） */
function themeFade(){
  if (RM()) return;
  HTML.classList.add("theme-anim"); clearTimeout(themeFade._t);
  themeFade._t = setTimeout(() => HTML.classList.remove("theme-anim"), 450);
}
document.addEventListener("click", e => { if (e.target.closest("#themeBtn, .accent-opt, .mm-swb")) themeFade(); }, true);

/* 7 + 17 複製 Email：按鈕變成打勾，下方跳出通知 */
document.addEventListener("click", async e => {
  const b = e.target.closest(".copy-mail"); if (!b) return;
  const addr = b.dataset.copy; let ok = false;
  try { await navigator.clipboard.writeText(addr); ok = true; }
  catch(_){
    const ta = document.createElement("textarea"); ta.value = addr; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand("copy"); } catch(__){}
    ta.remove();
  }
  if (!ok){ toast(addr); return; }   // 瀏覽器不讓複製：至少把地址顯示出來
  b.classList.add("done"); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("done"), 2400);
  toast(t("toastCopied", {e: addr}), {ok: true});
});

/* 13 標題浮現：中文逐字、英文逐詞；只處理純文字標題 */
const CJK = "\u2E80-\u9FFF\u3000-\u303F\uFF00-\uFFEF";
const SPLIT_RE = new RegExp(`[${CJK}]|[^\\s${CJK}]+|\\s+`, "g");
function splitReveal(el){
  if (!el || el.children.length && !el.querySelector(".rv-t")) return;
  const txt = el.textContent.replace(/\s+/g, " ").trim(); if (!txt) return;
  let k = 0;
  el.innerHTML = (txt.match(SPLIT_RE) || [txt]).map(p => /^\s+$/.test(p) ? " " : `<span class="rv-t" style="--d:${Math.min(k++, 24)}">${esc(p)}</span>`).join("");
}
function revealTitle(){
  if (RM()) return;
  splitReveal($(`#view-${state.view} h1.title`));
}
const _setView = setView;
setView = function(v, push){ _setView(v, push); requestAnimationFrame(revealTitle); };
/* 首頁大標：載入時浮現一次 */
requestAnimationFrame(() => { if (RM()) return; $$("#view-home .ez-l1, #view-home .ez-l2").forEach(splitReveal); });

/* 1 作品卡片 3D 傾斜：只在有滑鼠的裝置，最多 ±3° */
if (matchMedia("(hover: hover) and (pointer: fine)").matches){
  let cur = null;
  const reset = c => { c.classList.remove("tilt"); c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); };
  document.addEventListener("pointermove", e => {
    const c = e.target.closest ? e.target.closest(".case-card") : null;
    if (c !== cur){ if (cur) reset(cur); cur = c; }
    if (!c || RM()) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    c.style.setProperty("--rx", ((.5 - y) * 6).toFixed(2) + "deg"); c.style.setProperty("--ry", ((x - .5) * 6).toFixed(2) + "deg");
    c.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    c.classList.add("tilt");
  }, {passive: true});
  document.addEventListener("pointerleave", () => { if (cur){ reset(cur); cur = null; } });
}

/* 2 雷達數字：第一次看到資料時從 0 跳到實際值（只處理整數；「1.2萬」這種縮寫直接顯示） */
let numsPopped = false;
function popNums(){
  if (numsPopped || !state.data || state.view !== "radar") return;
  numsPopped = true; if (RM()) return;
  $$("#radarBody .stat .v").forEach((v, i) => {
    const n = v.firstChild; if (!n || n.nodeType !== 3 || !/^[\d,]+$/.test(n.nodeValue.trim())) return;
    const target = +n.nodeValue.replace(/,/g, ""), t0 = performance.now() + i * 90, dur = 900;
    v.classList.add("np"); n.nodeValue = fmtN(0);
    const step = now => { const p = Math.min(1, Math.max(0, (now - t0) / dur)); n.nodeValue = fmtN(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
const _setView2 = setView;
setView = function(v, push){ _setView2(v, push); if (v === "radar") popNums(); };
const _loadData = loadData;
loadData = async function(){ await _loadData(); popNums(); };
