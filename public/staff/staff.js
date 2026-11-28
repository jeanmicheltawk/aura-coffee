/* AURA Coffee Pass · staff + owner app */
(() => {
  const $ = s => document.querySelector(s);
  const main = $("#main");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- language ---------------- */
  const T = {
    en: {
      staffSub: "Coffee · staff", tScan: "Scan", tSell: "New pass", tMembers: "Members", tOwner: "Owner",
      hello: "Who's at the counter?", pin: "Enter your 6-digit PIN", ownerLogin: "Owner login", staffLogin: "Staff login",
      ownerPw: "Owner password", enter: "Enter", retry: "Try again", notReady: "The system isn't reachable right now. Check the internet, or ask the owner.", noStaff: "No staff yet. The owner adds staff from Owner → Staff.", logout: "Log out",
      servedToday: "Coffees served today", open: "Open", closed: "Closed",
      startScan: "Start scanning", stopScan: "Stop", camHelp: "Point the camera at the customer's card.",
      camDenied: "Camera blocked. Allow the camera for this site in your browser settings.",
      lastServed: "Last served",
      okSign: "Serve", noSign: "No coffee", checkFace: "Check the face matches the photo",
      visitN: n => `Coffee #${n}`, next: "Next customer",
      r: {
        used_today: (t, by) => `Already had today's coffee at ${t}${by ? " (" + by + ")" : ""}.`,
        qr_used: "This code was already scanned. Ask them to show the live card again.",
        qr_expired: "Old code (screenshot?). Ask for the live card, opened with Face ID.",
        not_aura: "This isn't an AURA Coffee Pass.", outside_hours: (o, c) => `Free coffee is only from ${o} to ${c}.`,
        expired: "Pass expired. Offer a renewal.", suspended: "This pass is on hold. Call the owner.",
        not_active: "Pass not activated yet.", no_pass: "Pass not found.",
      },
      sellH: "New pass", photo: "Take their photo", photoRetake: "Retake", name: "Full name", phone: "Phone (WhatsApp)",
      cash: p => `I collected $${p} cash`, create: "Create pass", creating: "Creating…",
      inviteH: n => `Ask ${n} to scan this`, inviteP: "With their phone camera. Then they lock the pass with Face ID. This code works once.",
      inviteExp: m => `Expires in ${m} minutes`, done: "Done",
      phoneTaken: n => `This number already has a pass (${n}).`, openMember: "Open member",
      search: "Search name or phone", noMembers: "No members yet.", noResults: "No one found.",
      st: { active: "Active", pending: "Not activated", suspended: "On hold", expired: "Expired" },
      validTo: "Valid until", coffees: "Coffees", phoneLinked: "Phone", notLinked: "Not linked", since: "Joined", soldBy: "Sold by",
      relink: "Move to a new phone", relinkQ: n => `Lost or new phone? First check that the person in front of you is ${n} (photo above). Their old phone will stop working.`,
      relinkGo: "Face checked, move it", renew: p => `Renew 1 year ($${p} cash)`, renewQ: p => `Collect $${p} cash, then confirm.`,
      renewed: "Renewed for 1 year", suspend: "Put on hold", unsuspend: "Reactivate", del: "Delete member", delQ: "Delete this member and all their history?",
      cancel: "Cancel", history: "Coffee history", noVisits: "No coffee yet.",
      oOverview: "Overview", oLog: "Scan log", oStaff: "Staff", oSettings: "Settings",
      kToday: "Served today", kWeek: "Last 7 days", kMonth: "Last 30 days", kActive: "Active members", kCash: "Cash collected", kCashM: "Cash, 30 days",
      kRefused: "Refused, 7 days", kExpiring: "Expiring in 30 days", kPending: "Not activated", last14: "Coffees, last 14 days", hoursH: "Busiest hours (30 days)", regulars: "Regulars (30 days)",
      summary: s => `Coffees today: ${s.served.today} · Active members: ${s.members.active} · Refused scans this week: ${s.refusedWeek}${s.refusedWeek ? " (check the scan log)" : ""}`,
      showInvite: "Show activation QR",
      addStaff: "Add staff", role: "Role", roleStaff: "Barista", roleOwner: "Manager (owner rights)", pin6: "6-digit PIN", save: "Save",
      resetPin: "New PIN", deactivate: "Disable", activate: "Enable", served30: "served", sold30: "sold",
      openH: "Free coffee from", closeH: "Until", price: "Pass price", currency: "Currency", saved: "Saved",
      lr: { served: "Served", relinked: "Moved to new phone", used_today: "Already used today", qr_used: "Code reused", qr_expired: "Old code / screenshot", not_aura: "Not an AURA pass", outside_hours: "Outside hours", expired: "Expired", suspended: "On hold", not_active: "Not activated", no_pass: "Unknown pass" },
      e: { wrong_pin: "Wrong PIN.", wrong_password: "Wrong password.", too_many_tries: "Too many tries. Wait 15 minutes.", login: "Please log in again.",
        name: "Enter the full name.", phone: "Enter a valid phone number.", photo: "Take a photo first.", pin: "PIN must be 6 digits.", name_taken: "That name is taken.",
        hours: "Closing hour must be after opening hour.", owner_only: "Owner only.", server: "Something went wrong.", net: "No connection." },
    },
    ar: {
      staffSub: "القهوة · الفريق", tScan: "مسح", tSell: "بطاقة جديدة", tMembers: "الأعضاء", tOwner: "المالك",
      hello: "مين عالكاونتر؟", pin: "أدخل الرمز من ٦ أرقام", ownerLogin: "دخول المالك", staffLogin: "دخول الفريق",
      ownerPw: "كلمة سر المالك", enter: "دخول", retry: "حاول مجدداً", notReady: "النظام غير متاح حالياً. تحقق من الإنترنت أو اسأل المالك.", noStaff: "لا يوجد فريق بعد. يضيفهم المالك من المالك ← الفريق.", logout: "خروج",
      servedToday: "فناجين اليوم", open: "مفتوح", closed: "مغلق",
      startScan: "ابدأ المسح", stopScan: "إيقاف", camHelp: "وجّه الكاميرا نحو بطاقة الزبون.",
      camDenied: "الكاميرا محجوبة. اسمح بالكاميرا لهذا الموقع من إعدادات المتصفح.",
      lastServed: "آخر من خُدم",
      okSign: "قدّم", noSign: "لا قهوة", checkFace: "تأكد أن الوجه يطابق الصورة",
      visitN: n => `القهوة رقم ${n}`, next: "الزبون التالي",
      r: {
        used_today: (t, by) => `أخذ قهوة اليوم الساعة ${t}${by ? " (" + by + ")" : ""}.`,
        qr_used: "هذا الرمز مُسح من قبل. اطلب البطاقة الحية مرة أخرى.",
        qr_expired: "رمز قديم (لقطة شاشة؟). اطلب البطاقة الحية المفتوحة بـ Face ID.",
        not_aura: "هذه ليست بطاقة قهوة AURA.", outside_hours: (o, c) => `القهوة المجانية فقط من ${o} حتى ${c}.`,
        expired: "انتهت البطاقة. اعرض التجديد.", suspended: "هذه البطاقة موقوفة. اتصل بالمالك.",
        not_active: "البطاقة غير مفعّلة بعد.", no_pass: "البطاقة غير موجودة.",
      },
      sellH: "بطاقة جديدة", photo: "التقط صورته", photoRetake: "أعد الصورة", name: "الاسم الكامل", phone: "الهاتف (واتساب)",
      cash: p => `استلمت ${p}$ نقداً`, create: "أنشئ البطاقة", creating: "جارٍ الإنشاء…",
      inviteH: n => `اطلب من ${n} مسح هذا الرمز`, inviteP: "بكاميرا هاتفه. ثم يقفل البطاقة بـ Face ID. الرمز يعمل مرة واحدة.",
      inviteExp: m => `ينتهي خلال ${m} دقيقة`, done: "تم",
      phoneTaken: n => `هذا الرقم لديه بطاقة (${n}).`, openMember: "افتح العضو",
      search: "ابحث بالاسم أو الهاتف", noMembers: "لا أعضاء بعد.", noResults: "لا نتائج.",
      st: { active: "فعّالة", pending: "غير مفعّلة", suspended: "موقوفة", expired: "منتهية" },
      validTo: "صالحة حتى", coffees: "فناجين", phoneLinked: "الهاتف", notLinked: "غير مربوط", since: "انضم", soldBy: "باعها",
      relink: "انقل إلى هاتف جديد", relinkQ: n => `هاتف ضائع أو جديد؟ تأكد أولاً أن الشخص أمامك هو ${n} (الصورة أعلاه). سيتوقف هاتفه القديم عن العمل.`,
      relinkGo: "تحققت من الوجه، انقلها", renew: p => `جدّد سنة (${p}$ نقداً)`, renewQ: p => `استلم ${p}$ نقداً ثم أكّد.`,
      renewed: "جُدّدت لسنة", suspend: "أوقف البطاقة", unsuspend: "أعد التفعيل", del: "احذف العضو", delQ: "حذف هذا العضو وكل سجله؟",
      cancel: "إلغاء", history: "سجل القهوة", noVisits: "لا قهوة بعد.",
      oOverview: "نظرة عامة", oLog: "سجل المسح", oStaff: "الفريق", oSettings: "الإعدادات",
      kToday: "اليوم", kWeek: "آخر ٧ أيام", kMonth: "آخر ٣٠ يوماً", kActive: "أعضاء فعّالون", kCash: "النقد المحصّل", kCashM: "نقد ٣٠ يوماً",
      kRefused: "مرفوض، ٧ أيام", kExpiring: "تنتهي خلال ٣٠ يوماً", kPending: "غير مفعّلة", last14: "فناجين آخر ١٤ يوماً", hoursH: "أكثر الساعات ازدحاماً", regulars: "الزبائن الدائمون",
      summary: s => `${s.served.today} فنجان اليوم. ${s.members.active} عضو فعّال. ${s.refusedWeek} مسح مرفوض هذا الأسبوع${s.refusedWeek ? " — راجع السجل" : ""}.`,
      showInvite: "اعرض رمز التفعيل",
      addStaff: "أضف موظفاً", role: "الدور", roleStaff: "باريستا", roleOwner: "مدير (صلاحيات المالك)", pin6: "رمز من ٦ أرقام", save: "حفظ",
      resetPin: "رمز جديد", deactivate: "عطّل", activate: "فعّل", served30: "قدّم", sold30: "باع",
      openH: "القهوة المجانية من", closeH: "حتى", price: "سعر البطاقة", currency: "العملة", saved: "تم الحفظ",
      lr: { served: "قُدّمت", relinked: "نُقلت لهاتف جديد", used_today: "استُخدمت اليوم", qr_used: "رمز مكرر", qr_expired: "رمز قديم / لقطة شاشة", not_aura: "ليست بطاقة AURA", outside_hours: "خارج الوقت", expired: "منتهية", suspended: "موقوفة", not_active: "غير مفعّلة", no_pass: "بطاقة مجهولة" },
      e: { wrong_pin: "رمز خاطئ.", wrong_password: "كلمة سر خاطئة.", too_many_tries: "محاولات كثيرة. انتظر ١٥ دقيقة.", login: "سجّل الدخول مجدداً.",
        name: "أدخل الاسم الكامل.", phone: "أدخل رقماً صحيحاً.", photo: "التقط صورة أولاً.", pin: "الرمز ٦ أرقام.", name_taken: "الاسم مستخدم.",
        hours: "ساعة الإغلاق يجب أن تكون بعد الفتح.", owner_only: "للمالك فقط.", server: "حدث خطأ.", net: "لا يوجد اتصال." },
    },
  };
  let lang = (() => { try { return localStorage.getItem("aura_staff_lang") } catch { return null } })() || "en";
  const t = (k, ...a) => { const v = T[lang][k] ?? T.en[k]; return typeof v === "function" ? v(...a) : v; };
  const E = k => T[lang].e[k] || T[lang].e.server;
  const fmtH = h => { const H = Math.floor(h) % 24, m = Math.round((h % 1) * 60), mm = m ? ":" + String(m).padStart(2, "0") : ""; return (H % 12 || 12) + mm + (H < 12 ? " AM" : " PM"); };   // 8 → "8 AM", 23.5 → "11:30 PM"
  const fmtDate = d => new Date(d).toLocaleDateString(lang === "ar" ? "ar-LB" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  const fmtTime = d => new Date(d).toLocaleString(lang === "ar" ? "ar-LB" : "en-GB", { timeZone: "Asia/Beirut", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  /* ---------------- session + api ---------------- */
  let S = (() => { try { return JSON.parse(sessionStorage.getItem("aura_s") || localStorage.getItem("aura_s") || "null") } catch { return null } })();
  const saveS = s => { S = s; try { s ? localStorage.setItem("aura_s", JSON.stringify(s)) : localStorage.removeItem("aura_s"); } catch {} };
  async function api(action, data = {}) {
    let r;
    try { r = await fetch("/api/staff", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, session: S?.session, ...data }) }); }
    catch { throw Object.assign(new Error("net"), { code: "net" }); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && j.error === "login" && S) { saveS(null); toast(E("login")); route(); throw Object.assign(new Error("login"), { code: "login", quiet: true }); }
    if (!r.ok) throw Object.assign(new Error(j.error || "server"), { code: j.error || "server", data: j });
    return j;
  }
  function toast(m) { const el = $("#toast"); el.textContent = m; el.classList.add("on"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("on"), 3500); }
  const oops = e => { if (!e.quiet) toast(E(e.code)); };

  /* ---------------- shell ---------------- */
  let tab = "scan";
  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    $("#lang").textContent = lang === "ar" ? "EN" : "ع";
    document.querySelectorAll("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
    route();
  }
  $("#lang").onclick = () => { lang = lang === "ar" ? "en" : "ar"; try { localStorage.setItem("aura_staff_lang", lang) } catch {} applyLang(); };
  $("#logout").onclick = () => { if (confirm(t("logout") + "?")) { stopCam(); saveS(null); route(); } };
  document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { tab = b.dataset.tab; route(); });

  function route() {
    stopCam(); closeSheet();
    const logged = !!S;
    $("#tabs").hidden = !logged; $("#logout").hidden = !logged;
    if (!logged) return loginView();
    $("#logout").textContent = S.name + " · " + t("logout");
    document.querySelector("[data-owner]").hidden = S.role !== "owner";
    if (tab === "owner" && S.role !== "owner") tab = "scan";
    document.querySelectorAll(".tabs button").forEach(b => b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
    ({ scan: scanView, sell: sellView, members: membersView, owner: ownerView })[tab]();
  }

  /* ---------------- login ---------------- */
  async function loginView(ownerMode = false) {
    if (ownerMode) {
      main.innerHTML = `<div class="login"><div class="h" style="font-size:34px">${t("ownerLogin")}</div>
        <form id="of" class="stack"><div class="field"><label for="ok">${t("ownerPw")}</label><input id="ok" type="password" autocomplete="current-password" required></div>
        <button class="pill pill-block">${t("enter")}</button></form><button class="link" id="back">${t("staffLogin")}</button></div>`;
      $("#back").onclick = () => loginView();
      $("#of").onsubmit = async e => {
        e.preventDefault();
        try { const r = await api("login", { ownerKey: $("#ok").value }); saveS(r); tab = "owner"; route(); } catch (x) { oops(x); }
      };
      return $("#ok").focus();
    }
    main.innerHTML = `<div class="login"><div class="h" style="font-size:34px">${t("hello")}</div><div class="names" id="names"><span class="spin"></span></div>
      <div id="pinArea" hidden><p class="mute" style="margin-bottom:12px">${t("pin")}</p><div class="pin-dots" id="dots">${"<i></i>".repeat(6)}</div></div>
      <div class="pad" id="pad" hidden>${[1, 2, 3, 4, 5, 6, 7, 8, 9, "", 0, "⌫"].map(k => k === "" ? "<span></span>" : `<button data-k="${k}">${k}</button>`).join("")}</div>
      <button class="link" id="own">${t("ownerLogin")}</button></div>`;
    $("#own").onclick = () => loginView(true);
    let who = null, pin = "";
    try {
      const { names } = await api("names");
      $("#names").innerHTML = names.length ? names.map(n => `<button aria-pressed="false">${esc(n)}</button>`).join("") : `<p class="mute">${t("noStaff")}</p>`;
      $("#names").querySelectorAll("button").forEach(b => b.onclick = () => {
        who = b.textContent; pin = ""; dots();
        $("#names").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
        $("#pinArea").hidden = $("#pad").hidden = false;
      });
      if (names.length === 1) $("#names button").click();
    } catch (e) {
      $("#names").innerHTML = `<div class="stack" style="justify-items:center"><p class="mute">${e.code === "net" ? E("net") : t("notReady")}</p>
        <button class="pill pill-sm pill-ghost" id="retry">${t("retry")}</button></div>`;
      $("#retry").onclick = () => loginView();
    }
    const dots = () => $("#dots").querySelectorAll("i").forEach((d, i) => d.classList.toggle("on", i < pin.length));
    $("#pad").onclick = async e => {
      const k = e.target.closest("button")?.dataset.k; if (k === undefined || !who) return;
      if (k === "⌫") pin = pin.slice(0, -1); else if (pin.length < 6) pin += k;
      dots();
      if (pin.length === 6) {
        try { const r = await api("login", { name: who, pin }); saveS(r); tab = "scan"; route(); }
        catch (x) { pin = ""; dots(); const d = $("#dots"); d.classList.remove("shake"); void d.offsetWidth; d.classList.add("shake"); oops(x); }
      }
    };
  }

  /* ---------------- scan ---------------- */
  let stream = null, raf = null, busyScan = false, lastText = "", lastAt = 0;
  function stopCam() { cancelAnimationFrame(raf); raf = null; stream?.getTracks().forEach(x => x.stop()); stream = null; }
  async function scanView() {
    main.innerHTML = `<div class="box today"><div><span class="kicker">${t("servedToday")}</span><br><b class="num" id="served">–</b></div><span class="badge" id="win">…</span></div>
      <div class="cam" id="cam"><div class="cam-off"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#fff" stroke-width="1.8"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/></svg>
      <button class="pill pill-white" id="go" style="background:#fff;color:#1E1B24;border-color:#fff">${t("startScan")}</button><small style="opacity:.75">${t("camHelp")}</small></div></div>
      <div class="box last"><span class="kicker">${t("lastServed")}</span><div id="last" class="last"></div></div>`;
    $("#go").onclick = startCam;
    refreshToday();
  }
  async function refreshToday() {
    try {
      const d = await api("today");
      if (!$("#served")) return;
      price = d.price; $("#served").textContent = d.served;
      $("#win").className = "badge " + (d.inWindow ? "ok" : "off");
      $("#win").innerHTML = `<i class="dot"></i>${d.inWindow ? t("open") : t("closed")} · ${fmtH(d.open)}–${fmtH(d.close)}`;
      $("#last").innerHTML = d.last.map(x => `<div class="row"><img src="${x.thumb}" alt=""><span class="grow">${esc(x.name)}</span><small class="mute num">${x.at}</small></div>`).join("") || `<small class="mute">–</small>`;
    } catch (e) { oops(e); }
  }
  async function startCam() {
    const cam = $("#cam");
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false }); }
    catch { cam.innerHTML = `<div class="cam-off"><p>${t("camDenied")}</p></div>`; return; }
    cam.innerHTML = `<video playsinline muted></video><div class="frame"></div><div class="laser"></div>`;
    const v = cam.querySelector("video"); v.srcObject = stream; await v.play().catch(() => {});
    const det = "BarcodeDetector" in window ? new BarcodeDetector({ formats: ["qr_code"] }) : null;
    const cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
    let last = 0;
    const tick = async now => {
      if (!stream) return;
      raf = requestAnimationFrame(tick);
      if (busyScan || now - last < 140 || v.readyState < 2) return;
      last = now;
      let text = null;
      try {
        if (det) { const c = await det.detect(v); text = c[0]?.rawValue; }
        else {
          const w = 480, h = Math.round(v.videoHeight / v.videoWidth * w) || 480;
          cv.width = w; cv.height = h; cx.drawImage(v, 0, 0, w, h);
          text = jsQR(cx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" })?.data;
        }
      } catch {}
      if (text && !(text === lastText && Date.now() - lastAt < 6000)) redeem(text);   // same card still in frame: ignore for 6s
    };
    raf = requestAnimationFrame(tick);
  }
  async function redeem(text) {
    busyScan = true; lastText = text; lastAt = Date.now();
    navigator.vibrate?.(40);
    try { verdict(await api("scan", { qr: text })); }
    catch (e) { busyScan = false; oops(e); }
  }
  function verdict(r) {
    const el = document.createElement("div");
    el.className = "verdict " + (r.ok ? "ok" : "no");
    const m = r.member;
    let why = "";
    if (!r.ok) {
      const f = T[lang].r[r.reason] || T.en.r[r.reason];
      why = typeof f === "function" ? (r.reason === "used_today" ? f(r.usedAt, r.usedBy) : f(fmtH(r.open ?? 8), fmtH(r.close ?? 23.5))) : f || r.reason;
    }
    el.innerHTML = `${m?.photo ? `<img class="ph" src="${m.photo}" alt="">` : ""}
      <div class="sign">${r.ok ? "✓ " + t("okSign") : "✕ " + t("noSign")}</div>
      ${m ? `<div class="nm">${esc(m.name)}</div>` : ""}
      ${r.ok ? `<div class="check">👀 ${t("checkFace")}</div><div>${t("visitN", m.visits)}</div>` : `<div class="why">${esc(why)}</div>`}
      <button class="pill" id="nx">${t("next")}</button>`;
    document.body.appendChild(el);
    if (r.ok) navigator.vibrate?.([60, 40, 60]); else navigator.vibrate?.([200]);
    const close = () => { el.remove(); lastAt = Date.now(); busyScan = false; refreshToday(); };
    el.querySelector("#nx").onclick = close;
    if (r.reason === "outside_hours" && r.open !== undefined) { el.querySelector(".why").textContent = T[lang].r.outside_hours(fmtH(r.open), fmtH(r.close)); }
  }

  /* ---------------- sell ---------------- */
  let shot = null, price = 10;
  function sellView() {
    shot = null;
    main.innerHTML = `<div class="title"><span class="h">${t("sellH")}</span></div>
      <form id="sf" class="box">
        <label class="shot" id="shotL"><input type="file" accept="image/*" capture="user" id="cam" class="sr"><span>📷 ${t("photo")}</span></label>
        <div class="field"><label for="nm">${t("name")}</label><input id="nm" autocomplete="off" required minlength="2" maxlength="60"></div>
        <div class="field"><label for="ph">${t("phone")}</label><input id="ph" type="tel" inputmode="tel" placeholder="+961 3 123 456" required></div>
        <label class="check-row"><input type="checkbox" id="paid" required><span id="paidL">${t("cash", 10)}</span></label>
        <button class="pill pill-block pill-purple" id="mk">${t("create")}</button>
      </form>`;
    api("today").then(r => { price = r.price; const l = $("#paidL"); if (l) l.textContent = t("cash", r.price); }).catch(() => {});
    const onPhoto = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { shot = await photoFrom(f); $("#shotL").innerHTML = `<img src="${shot.photo}" alt=""><input type="file" accept="image/*" capture="user" id="cam" class="sr">`; $("#cam").onchange = onPhoto; }
      catch { toast(E("photo")); }
    };
    $("#cam").onchange = onPhoto;
    $("#sf").onsubmit = async e => {
      e.preventDefault();
      if (!shot) return toast(E("photo"));
      const b = $("#mk"); b.disabled = true; b.innerHTML = `<span class="spin"></span>${t("creating")}`;
      try {
        const r = await api("sell", { name: $("#nm").value, phone: $("#ph").value, ...shot });
        showInvite(r.name, r.invite);
      } catch (x) {
        b.disabled = false; b.textContent = t("create");
        if (x.code === "phone_has_pass") {
          const m = x.data.member; toast(t("phoneTaken", m.name)); openMember(m.id);
        } else oops(x);
      }
    };
  }
  function photoFrom(file) {
    return new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const crop = (size, q) => {
          const c = document.createElement("canvas"); c.width = c.height = size;
          const s = Math.min(img.width, img.height), x = (img.width - s) / 2, y = (img.height - s) / 2;
          c.getContext("2d").drawImage(img, x, y, s, s, 0, 0, size, size);
          return c.toDataURL("image/jpeg", q);
        };
        URL.revokeObjectURL(url);
        res({ photo: crop(480, .8), thumb: crop(96, .7) });
      };
      img.onerror = rej; img.src = url;
    });
  }
  function showInvite(name, inv) {
    const qr = qrcode(0, "M"); qr.addData(inv.url); qr.make();
    const html = `<div class="invite"><div class="h" style="font-size:28px">${esc(t("inviteH", name.split(" ")[0]))}</div>
      <div class="qrbox">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>
      <p class="mute">${t("inviteP")}</p><span class="badge wait">⏱ ${t("inviteExp", inv.minutes)}</span>
      <button class="pill pill-block" id="dn">${t("done")}</button></div>`;
    openSheet(html);
    $("#dn").onclick = () => { closeSheet(); if (tab === "sell") sellView(); };
  }

  /* ---------------- members ---------------- */
  const status = m => m.status === "active" && m.expired ? "expired" : m.status;
  const badge = s => `<span class="badge ${{ active: "ok", pending: "wait", suspended: "no", expired: "off" }[s]}">${t("st")[s]}</span>`;
  function membersView() {
    main.innerHTML = `<div class="title"><span class="h">${t("tMembers")}</span></div>
      <div class="search"><input id="q" type="search" placeholder="${t("search")}" autocomplete="off"></div><div class="list" id="list"><span class="spin"></span></div>`;
    let tm; $("#q").oninput = () => { clearTimeout(tm); tm = setTimeout(load, 250); };
    const load = async () => {
      try {
        const { members } = await api("search", { q: $("#q").value });
        $("#list").innerHTML = members.map(m => `<button class="mrow" data-id="${m.id}">${m.thumb ? `<img src="${m.thumb}" alt="">` : `<span class="ph0"></span>`}
          <span class="grow"><b>${esc(m.name)}</b><small class="num">${esc(m.phone)} · ${m.visits} ☕</small></span>${badge(status(m))}</button>`).join("")
          || `<p class="empty">${$("#q").value ? t("noResults") : t("noMembers")}</p>`;
        $("#list").querySelectorAll(".mrow").forEach(b => b.onclick = () => openMember(b.dataset.id));
      } catch (e) { oops(e); }
    };
    load();
  }
  async function openMember(id) {
    openSheet(`<span class="spin"></span>`);
    let d; try { d = await api("member", { id }); } catch (e) { closeSheet(); return oops(e); }
    const m = d.member, s = status(m), owner = S.role === "owner";
    const soon = new Date(m.expires) - Date.now() < 30 * 864e5;
    $("#sheetIn").innerHTML = `<div class="grab"></div>
      <img class="big-photo" src="${m.photo}" alt="">
      <div style="text-align:center;margin-bottom:14px"><div class="h" style="font-size:26px">${esc(m.name)}</div>
      <a class="mute num" href="https://wa.me/${m.phone.replace(/\D/g, "")}" target="_blank" rel="noopener">${esc(m.phone)}</a><div style="margin-top:8px">${badge(s)}</div></div>
      <div class="kv">
        <div><span class="kicker">${t("validTo")}</span><b>${fmtDate(m.expires)}</b></div>
        <div><span class="kicker">${t("coffees")}</span><b class="num">${m.visits}</b></div>
        <div><span class="kicker">${t("phoneLinked")}</span><b>${d.device ? d.device.kind : t("notLinked")}</b></div>
        <div><span class="kicker">${t("since")}</span><b>${fmtDate(m.created)}</b></div>
      </div>
      <div class="actions">
        ${s !== "suspended" ? `<button class="pill pill-block" id="rl">${m.status === "pending" ? t("showInvite") : t("relink")}</button>` : ""}
        ${s === "expired" || soon ? `<button class="pill pill-block pill-purple" id="rn">${t("renew", price)}</button>` : ""}
        ${owner && m.status !== "pending" ? `<button class="pill pill-block pill-ghost" id="sp">${m.status === "suspended" ? t("unsuspend") : t("suspend")}</button>` : ""}
      </div>
      <div class="box" style="margin-top:14px"><span class="kicker">${t("history")}</span><div class="visits">${d.visits.map(v => `<div><span class="num">${fmtDate(v.day)}</span><span class="mute num">${v.at} · ${esc(v.staff || "")}</span></div>`).join("") || `<p class="mute">${t("noVisits")}</p>`}</div></div>
      ${owner && d.scans.length ? `<div class="box log" style="margin-top:10px"><span class="kicker">${t("oLog")}</span>${d.scans.map(logRow).join("")}</div>` : ""}
      ${owner ? `<div class="actions"><button class="link" id="dl">${t("del")}</button></div>` : ""}`;
    $("#rl") && ($("#rl").onclick = async () => {
      if (m.status !== "pending" && !confirm(t("relinkQ", m.name))) return;
      try { const r = await api("relink", { id }); showInvite(m.name, r.invite); } catch (e) { oops(e); }
    });
    $("#rn") && ($("#rn").onclick = async () => {
      if (!confirm(t("renewQ", price))) return;
      try { await api("renew", { id }); toast(t("renewed")); openMember(id); } catch (e) { oops(e); }
    });
    $("#sp") && ($("#sp").onclick = async () => {
      try { await api("setStatus", { id, status: m.status === "suspended" ? "active" : "suspended" }); openMember(id); } catch (e) { oops(e); }
    });
    $("#dl") && ($("#dl").onclick = async () => {
      if (!confirm(t("delQ"))) return;
      try { await api("remove", { id }); closeSheet(); if (tab === "members") membersView(); } catch (e) { oops(e); }
    });
  }
  const logRow = x => `<div class="row"><span class="badge ${x.ok ? "ok" : "no"}">${x.ok ? "✓" : "✕"}</span>
    <span class="grow">${x.name ? `<b>${esc(x.name)}</b> · ` : ""}${esc((T[lang].lr[x.reason]) || x.reason)}${x.staff ? ` <small class="mute">· ${esc(x.staff)}</small>` : ""}</span><time>${fmtTime(x.at)}</time></div>`;

  /* ---------------- owner ---------------- */
  let oTab = "overview";
  function ownerView() {
    main.innerHTML = `<div class="seg" id="seg">${["overview", "log", "staff", "settings"].map(k => `<button data-k="${k}" aria-pressed="${k === oTab}">${t("o" + k[0].toUpperCase() + k.slice(1))}</button>`).join("")}</div><div id="ov"><span class="spin"></span></div>`;
    $("#seg").onclick = e => { const k = e.target.closest("button")?.dataset.k; if (k) { oTab = k; ownerView(); } };
    ({ overview, log: logView, staff: staffView, settings: settingsView })[oTab]();
  }
  async function overview() {
    let s; try { s = await api("stats"); } catch (e) { return oops(e); }
    const money = n => (s.currency === "USD" ? "$" : "") + Math.round(n).toLocaleString("en") + (s.currency === "USD" ? "" : " " + s.currency);
    const k = (v, label, c, sub = "") => `<div class="kpi" style="--c:${c}"><small>${label}</small><b class="num">${v}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
    const days = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); days.push(d.toLocaleDateString("en-CA", { timeZone: "Asia/Beirut" })); }
    const max = Math.max(1, ...s.daily.map(d => d.n));
    const bars = days.map(d => { const n = (s.daily.find(x => x.day === d) || {}).n || 0; return `<div><em>${n || ""}</em><i style="height:${n / max * 100}%"></i><small>${+d.slice(8)}</small></div>`; }).join("");
    const hmax = Math.max(1, ...s.hours.map(h => h.n));
    const hrs = []; for (let h = 7; h < 24; h++) { const n = (s.hours.find(x => x.h === h) || {}).n || 0; hrs.push(`<div><em>${n || ""}</em><i style="height:${n / hmax * 100}%;--c:var(--blue)"></i><small>${h}</small></div>`); }
    $("#ov").innerHTML = `<p class="box plain" style="margin-bottom:12px">${esc(t("summary", s))}</p>
      <div class="kpis">
        ${k(s.served.today, t("kToday"), "var(--purple)")}${k(s.served.week, t("kWeek"), "var(--blue)")}${k(s.served.month, t("kMonth"), "var(--yellow)")}
        ${k(s.members.active, t("kActive"), "var(--green)")}${k(money(s.cash.total), t("kCash"), "var(--ink)")}${k(money(s.cash.month), t("kCashM"), "var(--ink)", s.cash.sold_month + " ×")}
        ${k(s.refusedWeek, t("kRefused"), "var(--red)")}${k(s.members.expiring, t("kExpiring"), "var(--yellow)")}${k(s.members.pending, t("kPending"), "var(--mute)")}
      </div>
      <div class="box" style="margin-top:12px"><span class="kicker">${t("last14")}</span><div class="chart">${bars}</div></div>
      <div class="box" style="margin-top:12px"><span class="kicker">${t("hoursH")}</span><div class="chart">${hrs.join("")}</div></div>
      <div class="box" style="margin-top:12px"><span class="kicker">${t("regulars")}</span><div class="list" style="margin-top:8px">${s.regulars.map(r => `<button class="mrow" data-id="${r.id}"><img src="${r.thumb}" alt=""><span class="grow"><b>${esc(r.name)}</b></span><span class="badge num">${r.n} ☕</span></button>`).join("") || `<small class="mute">–</small>`}</div></div>`;
    $("#ov").querySelectorAll(".mrow").forEach(b => b.onclick = () => openMember(b.dataset.id));
  }
  async function logView() {
    try { const { log } = await api("log"); $("#ov").innerHTML = `<div class="log">${log.map(logRow).join("") || `<p class="empty">–</p>`}</div>`; } catch (e) { oops(e); }
  }
  async function staffView() {
    let d; try { d = await api("staffList"); } catch (e) { return oops(e); }
    $("#ov").innerHTML = `<div class="list">${d.staff.map(x => `<div class="mrow"><span class="grow"><b>${esc(x.name)}</b><small>${x.role === "owner" ? t("roleOwner") : t("roleStaff")} · ${x.served30} ${t("served30")} · ${x.sold30} ${t("sold30")}</small></span>
        <button class="pill pill-sm pill-ghost" data-pin="${x.id}">${t("resetPin")}</button>
        <button class="pill pill-sm ${x.active ? "pill-ghost" : ""}" data-tog="${x.id}" data-a="${x.active}" data-r="${x.role}">${x.active ? t("deactivate") : t("activate")}</button></div>`).join("")}</div>
      <form class="box" id="af" style="margin-top:14px"><span class="kicker">${t("addStaff")}</span><div style="height:10px"></div>
        <div class="field"><label for="sn">${t("name")}</label><input id="sn" required maxlength="40"></div>
        <div class="field"><label for="sp6">${t("pin6")}</label><input id="sp6" inputmode="numeric" pattern="\\d{6}" maxlength="6" required></div>
        <div class="field"><label for="sr">${t("role")}</label><select id="sr"><option value="staff">${t("roleStaff")}</option><option value="owner">${t("roleOwner")}</option></select></div>
        <button class="pill pill-block">${t("save")}</button></form>`;
    $("#af").onsubmit = async e => { e.preventDefault(); try { await api("staffSave", { name: $("#sn").value, pin: $("#sp6").value, role: $("#sr").value }); toast(t("saved")); staffView(); } catch (x) { oops(x); } };
    $("#ov").querySelectorAll("[data-pin]").forEach(b => b.onclick = async () => {
      const pin = prompt(t("pin6")); if (!pin) return;
      try { await api("staffSave", { id: +b.dataset.pin, pin, active: true, role: d.staff.find(x => x.id === +b.dataset.pin).role }); toast(t("saved")); } catch (x) { oops(x); }
    });
    $("#ov").querySelectorAll("[data-tog]").forEach(b => b.onclick = async () => {
      try { await api("staffSave", { id: +b.dataset.tog, active: b.dataset.a !== "true", role: b.dataset.r }); staffView(); } catch (x) { oops(x); }
    });
  }
  async function settingsView() {
    let s; try { s = (await api("getSettings")).settings; } catch (e) { return oops(e); }
    const hours = (sel, from, to) => Array.from({ length: (to - from) * 2 + 1 }, (_, i) => from + i / 2).map(h => `<option value="${h}" ${h === sel ? "selected" : ""}>${h === 24 ? "Midnight" : fmtH(h)}</option>`).join("");
    $("#ov").innerHTML = `<form class="box" id="stf">
      <div class="field"><label for="o">${t("openH")}</label><select id="o">${hours(s.open, 0, 23.5)}</select></div>
      <div class="field"><label for="c">${t("closeH")}</label><select id="c">${hours(s.close, 0.5, 24)}</select></div>
      <div class="field"><label for="p">${t("price")}</label><input id="p" type="number" min="0" step="0.5" value="${s.price}"></div>
      <div class="field"><label for="cu">${t("currency")}</label><input id="cu" value="${esc(s.currency)}" maxlength="6"></div>
      <button class="pill pill-block">${t("save")}</button></form>`;
    $("#stf").onsubmit = async e => {
      e.preventDefault();
      try { await api("saveSettings", { settings: { open: +$("#o").value, close: +$("#c").value, price: +$("#p").value, currency: $("#cu").value } }); toast(t("saved")); } catch (x) { oops(x); }
    };
  }

  /* ---------------- sheet ---------------- */
  function openSheet(html) { $("#sheetIn").innerHTML = html; $("#sheet").hidden = false; }
  function closeSheet() { $("#sheet").hidden = true; $("#sheetIn").innerHTML = ""; }
  $("#sheet").onclick = e => { if (e.target.id === "sheet") closeSheet(); };

  applyLang();
})();
