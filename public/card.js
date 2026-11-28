/* AURA Coffee Pass · member card.
   No username, no password. The card is a passkey on this phone, opened with Face ID / fingerprint.
   While open it shows a QR that changes every ~12 seconds and dies after 25. */
(() => {
  const W = window.SimpleWebAuthnBrowser;
  const $ = s => document.querySelector(s);
  const face = $("#face"), panel = $("#panel");

  /* ---------------- language ---------------- */
  const T = {
    en: {
      brandSub: "Coffee pass", chipYear: "1 year · 1 coffee a day", cardTitle: "Coffee Pass", cardSub: "Every day · Jounieh",
      introH: "Your morning coffee, on us.", introP: "Pay $10 cash at AURA and get one free coffee every day for a whole year.",
      haveOne: "I already have a pass", open: "Open my card", opening: "Opening…",
      lockedH: "Locked", lockedP: "Only your face or fingerprint opens this card.",
      joinH: n => `Welcome, ${n}`, joinP: "Lock this pass to your phone. Only you can open it: no password, nothing to share.",
      joinBtn: "Lock it with Face ID", joinNote: "Uses Face ID, fingerprint or your phone's screen lock.",
      showQr: "Show this to the barista", nextIn: "New code every few seconds. Screenshots don't work.",
      usedH: "Enjoy!", usedP: t => `Today's coffee was served at ${t}. See you tomorrow morning.`,
      earlyH: "Not yet", earlyP: (o, c) => `Your coffee is served every day from ${fmtH(o)} to ${fmtH(c)}.`,
      lateH: "See you tomorrow", lateP: (o, c) => `Coffee time is ${fmtH(o)} – ${fmtH(c)}. See you tomorrow.`,
      expiredH: "Pass ended", expiredP: "Your year is over. Renew it at the counter for another year.",
      suspendedH: "On hold", suspendedP: "Please speak to the AURA team at the counter.",
      validTo: "Valid until", coffees: "Coffees", relock: "Card locks itself in", lockNow: "Lock",
      addHome: "Add it to your home screen", addHomeIos: "<b>iPhone:</b> tap Share, then <b>Add to Home Screen</b>.",
      addHomeAnd: "<b>Android:</b> tap the ⋮ menu, then <b>Add to Home screen</b>.",
      howH: "How it works", how1: "Open the card with your face or fingerprint.", how2: (o, c) => `Show the moving code to the barista between ${fmtH(o)} and ${fmtH(c)}.`,
      how3: "One coffee a day, any drink, for 365 days.",
      e: {
        invite_used: "This activation code was already used. Ask the barista for a new one.",
        invite_expired: "This activation code expired. Ask the barista for a new one.",
        invite_unknown: "This activation link isn't valid. Ask the barista for a new one.",
        card_not_on_this_phone: "No AURA pass is linked to this phone. If you changed phone, ask the barista to move your pass.",
        card_moved: "Your pass was moved to another phone, so it's closed here.",
        passkey_failed: "Face ID didn't go through. Try again.",
        cancelled: "Cancelled. Tap the button to try again.",
        unsupported: "This browser can't lock the pass. Open the link in Safari (iPhone) or Chrome (Android).",
        suspended: "This pass is on hold. Please speak to the AURA team.",
        net: "No connection. Check your internet and try again.", server: "Something went wrong. Try again.",
      },
    },
    ar: {
      brandSub: "بطاقة القهوة", chipYear: "سنة · قهوة كل يوم", cardTitle: "بطاقة القهوة", cardSub: "كل يوم · جونية",
      introH: "قهوتك الصباحية علينا.", introP: "ادفع ١٠$ نقداً في AURA واحصل على قهوة مجانية كل يوم لمدة سنة كاملة.",
      haveOne: "عندي بطاقة", open: "افتح بطاقتي", opening: "جارٍ الفتح…",
      lockedH: "مقفلة", lockedP: "وجهك أو بصمتك فقط يفتحان هذه البطاقة.",
      joinH: n => `أهلاً ${n}`, joinP: "اربط البطاقة بهاتفك. أنت فقط تستطيع فتحها: لا كلمة سر ولا شيء للمشاركة.",
      joinBtn: "اقفلها بـ Face ID", joinNote: "تستخدم Face ID أو البصمة أو قفل شاشة هاتفك.",
      showQr: "اعرض الرمز على الباريستا", nextIn: "رمز جديد كل بضع ثوانٍ. لقطة الشاشة لا تعمل.",
      usedH: "صحتين!", usedP: t => `قُدّمت قهوة اليوم الساعة ${t}. نراك صباح الغد.`,
      earlyH: "ليس بعد", earlyP: (o, c) => `تُقدَّم قهوتك كل يوم من ${fmtH(o)} حتى ${fmtH(c)}.`,
      lateH: "نراك غداً", lateP: (o, c) => `وقت القهوة ${fmtH(o)} – ${fmtH(c)}. نراك غداً.`,
      expiredH: "انتهت البطاقة", expiredP: "انتهت سنتك. جدّدها عند الكاونتر لسنة أخرى.",
      suspendedH: "موقوفة", suspendedP: "يرجى التحدث مع فريق AURA عند الكاونتر.",
      validTo: "صالحة حتى", coffees: "فناجين", relock: "تُقفل البطاقة بعد", lockNow: "اقفل",
      addHome: "أضفها إلى الشاشة الرئيسية", addHomeIos: "<b>آيفون:</b> اضغط مشاركة ثم <b>إضافة إلى الشاشة الرئيسية</b>.",
      addHomeAnd: "<b>أندرويد:</b> اضغط القائمة ⋮ ثم <b>إضافة إلى الشاشة الرئيسية</b>.",
      howH: "كيف تعمل", how1: "افتح البطاقة بوجهك أو بصمتك.", how2: (o, c) => `اعرض الرمز المتحرك على الباريستا بين ${fmtH(o)} و${fmtH(c)}.`,
      how3: "قهوة واحدة يومياً، أي مشروب، لمدة ٣٦٥ يوماً.",
      e: {
        invite_used: "رمز التفعيل هذا استُخدم من قبل. اطلب رمزاً جديداً من الباريستا.",
        invite_expired: "انتهت صلاحية رمز التفعيل. اطلب رمزاً جديداً من الباريستا.",
        invite_unknown: "رابط التفعيل غير صالح. اطلب رمزاً جديداً من الباريستا.",
        card_not_on_this_phone: "لا توجد بطاقة AURA مرتبطة بهذا الهاتف. إذا غيّرت هاتفك، اطلب من الباريستا نقل بطاقتك.",
        card_moved: "نُقلت بطاقتك إلى هاتف آخر، لذلك أُغلقت هنا.",
        passkey_failed: "لم ينجح Face ID. حاول مرة أخرى.",
        cancelled: "أُلغيت العملية. اضغط الزر للمحاولة مجدداً.",
        unsupported: "هذا المتصفح لا يدعم قفل البطاقة. افتح الرابط في Safari (آيفون) أو Chrome (أندرويد).",
        suspended: "هذه البطاقة موقوفة. يرجى التحدث مع فريق AURA.",
        net: "لا يوجد اتصال. تحقق من الإنترنت وحاول مجدداً.", server: "حدث خطأ. حاول مجدداً.",
      },
    },
  };
  let lang = (() => { try { return localStorage.getItem("aura_lang") } catch { return null } })() || (/^ar/i.test(navigator.language) ? "ar" : "en");
  const t = (k, ...a) => { const v = T[lang][k] ?? T.en[k]; return typeof v === "function" ? v(...a) : v; };
  const err = k => T[lang].e[k] || T[lang].e.server;
  // decimal hours → "8 AM", "11:30 PM" (8 = 8:00, 23.5 = 11:30 PM)
  function fmtH(h) {
    const H = Math.floor(h) % 24, m = Math.round((h % 1) * 60), mm = m ? ":" + String(m).padStart(2, "0") : "";
    if (lang === "ar") {
      const d = n => String(n).replace(/\d/g, x => "٠١٢٣٤٥٦٧٨٩"[x]);
      return d((H % 12 || 12) + mm) + (H < 12 ? " صباحاً" : H < 15 ? " ظهراً" : " مساءً");
    }
    return (H % 12 || 12) + mm + (H < 12 ? " AM" : " PM");
  }
  let hours = { open: 8, close: 23.5 };
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $("#lang").textContent = lang === "ar" ? "EN" : "ع"; $("#lang").setAttribute("aria-label", lang === "ar" ? "English" : "عربي");
    document.querySelectorAll("[data-i18n]").forEach(el => { if (!el.dataset.keep) el.textContent = t(el.dataset.i18n); });
    if (view === "card") face.innerHTML = "";
    render();
  }
  $("#lang").onclick = () => { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("aura_lang", lang) } catch {} applyLang(); };

  /* ---------------- api ---------------- */
  async function api(action, data = {}) {
    let r;
    try { r = await fetch("/api/member", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, ...data }) }); }
    catch { throw Object.assign(new Error("net"), { code: "net" }); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.error || "server"), { code: j.error || "server" });
    return j;
  }
  const passkeyErr = e => e?.name === "NotAllowedError" || e?.name === "AbortError" ? "cancelled" : e?.code || "passkey_failed";

  /* ---------------- state ---------------- */
  let view = "intro", card = null, unlock = null, unlockUntil = 0, qrText = null, qrAt = 0, pollT = null, joinName = "", joinToken = null, busy = false, message = null;
  const seen = () => { try { return localStorage.getItem("aura_pass") } catch { return null } };
  const remember = n => { try { localStorage.setItem("aura_pass", n) } catch {} };

  function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 3800); }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- render ---------------- */
  function render() {
    const photo = $("#photo");
    if (card) {
      $("#name").textContent = card.name; $("#name").dataset.keep = 1;
      if (card.photo) { photo.src = card.photo; photo.hidden = false; }
      $("#sub").dataset.keep = 1; $("#sub").textContent = `${fmtH(card.open)} – ${fmtH(card.close)}`;
    }
    const supported = W && W.browserSupportsWebAuthn();
    const msg = message ? `<p class="note" role="alert">${esc(message)}</p>` : "";
    const btn = (id, label, cls = "") => `<button class="pill pill-block ${cls}" id="${id}" ${busy ? "disabled" : ""}>${busy ? `<span class="spin"></span>${t("opening")}` : label}</button>`;

    if (view === "join") {
      face.innerHTML = `<div class="state"><div class="icon cup">☕</div><div class="big">${esc(t("joinH", joinName))}</div><p>${t("joinP")}</p></div>`;
      panel.innerHTML = supported ? `${btn("doJoin", t("joinBtn"), "pill-purple")}<p class="note">${t("joinNote")}</p>${msg}` : `<p class="note" role="alert">${err("unsupported")}</p>`;
      $("#doJoin")?.addEventListener("click", doJoin);
      return;
    }
    if (view === "card" && card) return renderCard();
    if (view === "locked" || seen()) {
      face.innerHTML = `<div class="lock"><div class="qr-ghost"></div><div class="big">${t("lockedH")}</div><p class="mute">${t("lockedP")}</p></div>`;
      panel.innerHTML = supported ? `${btn("doOpen", t("open"))}${msg}` : `<p class="note" role="alert">${err("unsupported")}</p>`;
      $("#doOpen")?.addEventListener("click", doOpen);
      return;
    }
    face.innerHTML = `<div class="state"><div class="icon cup">☕</div><div class="big">${t("introH")}</div><p>${t("introP")}</p></div>`;
    panel.innerHTML = `<div class="steps"><b>${t("howH")}</b><span>1. ${t("how1")}</span><span>2. ${t("how2", hours.open, hours.close)}</span><span>3. ${t("how3")}</span></div>
      ${supported ? btn("doOpen", t("haveOne"), "pill-ghost") : ""}${msg}`;
    $("#doOpen")?.addEventListener("click", doOpen);
  }

  function renderCard() {
    const c = card;
    const state = c.status === "suspended" ? "suspended" : c.expired ? "expired" : c.usedToday ? "used" : !c.inWindow ? (c.hour < c.open ? "early" : "late") : "ready";
    if (state === "ready") {
      if (!face.querySelector(".qr-wrap")) face.innerHTML = `<div><div class="qr-wrap"><div class="ring"></div><div class="qr" id="qr"></div></div>
        <div class="bar"><i id="barI"></i></div><p class="hint">${t("showQr")}</p></div>`;
      drawQr();
    } else {
      const icon = { used: "☕", early: "🌙", late: "🌤", expired: "⌛", suspended: "✋" }[state];
      const p = state === "used" ? t("usedP", c.usedToday) : state === "early" ? t("earlyP", c.open, c.close) : state === "late" ? t("lateP", c.open, c.close) : t(state + "P");
      face.innerHTML = `<div class="state"><div class="icon ${state === "used" ? "cup" : ""}">${icon}</div><div class="big">${t(state + "H")}</div><p>${esc(p)}</p></div>`;
    }
    const left = Math.max(0, Math.round((unlockUntil - Date.now()) / 1000));
    const d = new Date(c.expires).toLocaleDateString(lang === "ar" ? "ar-LB" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
    panel.innerHTML = `<div class="meta"><div><span class="kicker">${t("validTo")}</span><b>${d}</b></div><div><span class="kicker">${t("coffees")}</span><b class="num">${c.visits}</b></div></div>
      ${state === "ready" ? `<p class="note">${t("nextIn")}</p>` : ""}
      <button class="pill pill-ghost pill-sm" id="lockNow">${t("lockNow")} · <span class="num" id="left">${left}s</span></button>
      ${!matchMedia("(display-mode: standalone)").matches && !navigator.standalone ? `<div class="steps"><b>${t("addHome")}</b><span>${t("addHomeIos")}</span><span>${t("addHomeAnd")}</span></div>` : ""}`;
    $("#lockNow").onclick = lock;
  }

  function drawQr() {
    const box = $("#qr"); if (!box || !qrText) return;
    if (box.dataset.v === qrText) return;
    const qr = qrcode(0, "M"); qr.addData(qrText); qr.make();
    box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
    box.dataset.v = qrText;
    box.classList.remove("swap"); void box.offsetWidth; box.classList.add("swap");
    const bar = $("#barI"); if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; bar.style.animationDuration = "12s"; }
  }

  /* ---------------- flows ---------------- */
  async function doJoin() {
    if (busy) return; busy = true; message = null; render();
    try {
      const o = await api("invite", { token: joinToken });
      const response = await W.startRegistration({ optionsJSON: o.options });
      const r = await api("register", { token: joinToken, ch: o.ch, response });
      remember(r.card.name);
      history.replaceState(null, "", location.pathname);
      busy = false; opened(r);
      const card = $("#card"); card.classList.remove("enter"); void card.offsetWidth; card.classList.add("enter");
    } catch (e) { busy = false; message = err(passkeyErr(e)); render(); }
  }
  async function doOpen() {
    if (busy) return; busy = true; message = null; render();
    try {
      const o = await api("authOptions");
      const response = await W.startAuthentication({ optionsJSON: o.options });
      const r = await api("unlock", { ch: o.ch, response });
      remember(r.card.name); busy = false; opened(r);
    } catch (e) { busy = false; message = err(passkeyErr(e)); view = seen() ? "locked" : "intro"; render(); }
  }
  function opened(r) {
    card = r.card; unlock = r.unlock; unlockUntil = Date.now() + r.unlockSec * 1000; view = "card"; qrText = null;
    poll();
  }
  function lock() {
    clearTimeout(pollT); unlock = null; view = "locked"; qrText = null; face.innerHTML = ""; render();
  }

  let wasUsed = null;
  async function poll() {
    clearTimeout(pollT);
    if (!unlock || Date.now() > unlockUntil) return lock();
    try {
      const r = await api("qr", { unlock });
      if (wasUsed === false && r.card.usedToday) celebrate();
      wasUsed = !!r.card.usedToday;
      card = r.card;
      if (!r.qr) qrText = null;
      else if (!qrText || Date.now() - qrAt > 11500) { qrText = r.qr; qrAt = Date.now(); }
      renderCard();
    } catch (e) {
      if (e.code === "card_moved" || e.code === "locked") { message = err(e.code === "card_moved" ? "card_moved" : "server"); return lock(); }
      if (e.code === "net") toast(err("net"));
    }
    pollT = setTimeout(poll, 3500);
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) clearTimeout(pollT); else if (view === "card") poll(); });

  function celebrate() {
    const box = $("#confetti"), colors = ["#7B1C80", "#0081C9", "#F2A100", "#DC0000"];
    for (let i = 0; i < 70; i++) {
      const p = document.createElement("i");
      p.style.left = Math.random() * 100 + "vw"; p.style.background = colors[i % 4];
      p.style.animationDelay = Math.random() * .5 + "s"; p.style.transform = `rotate(${Math.random() * 180}deg)`;
      box.appendChild(p); setTimeout(() => p.remove(), 3200);
    }
    navigator.vibrate?.(80);
  }

  /* live clock with seconds: a screenshot shows a frozen time */
  setInterval(() => {
    $("#clock").textContent = new Date().toLocaleTimeString("en-GB", { hour12: false });
    const l = $("#left"); if (l) { const s = Math.max(0, Math.round((unlockUntil - Date.now()) / 1000)); l.textContent = s + "s"; if (!s) lock(); }
  }, 1000);

  /* gentle tilt with the finger */
  const cardEl = $("#card");
  cardEl.addEventListener("pointermove", e => {
    const r = cardEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    cardEl.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
  });
  cardEl.addEventListener("pointerleave", () => cardEl.style.transform = "");

  /* ---------------- start ---------------- */
  const m = location.hash.match(/join=([\w-]+)/);
  if (m) {
    joinToken = m[1]; view = "join";
    api("invite", { token: joinToken }).then(o => { joinName = o.name.split(" ")[0]; applyLang(); })
      .catch(e => { view = seen() ? "locked" : "intro"; message = err(e.code); applyLang(); });
  } else view = seen() ? "locked" : "intro";
  api("info").then(h => { hours = h; render(); }).catch(() => {});
  applyLang();
  cardEl.classList.add("enter");
  addEventListener("hashchange", () => { if (/join=/.test(location.hash)) location.reload(); });
})();
