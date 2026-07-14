/* ============================================================
   STACKLY — main.js  (plain JavaScript, no libraries)
   ============================================================ */
"use strict";

/* ---------- 1. Futuristic live canvas background ----------
   Particle constellation + rising market line, used in every
   hero and in the login / signup brand panels.             */
function stacklyCanvas(canvas) {
  const ctx = canvas.getContext("2d");
  let w, h, particles = [], t = 0, raf;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* the market line must not show through translucent panels (e.g. the
     home hero portfolio card), so its clip region punches a hole there */
  const holeEl = canvas.parentElement.querySelector(".hero-visual .glass-panel");

  function size() {
    const r = canvas.parentElement.getBoundingClientRect();
    w = canvas.width = r.width;
    h = canvas.height = r.height;
    const n = Math.min(90, Math.floor(w * h / 16000));
    particles = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - .5) * .45, vy: (Math.random() - .5) * .45,
      r: Math.random() * 1.8 + .6,
      z: Math.random()                       /* depth for 3D parallax */
    }));
  }

  function marketLine() {
    ctx.beginPath();
    const base = h * .72;
    for (let x = 0; x <= w; x += 8) {
      const y = base
        - Math.sin(x * .008 + t * .015) * 26
        - Math.sin(x * .02 - t * .01) * 12
        - (x / w) * h * .16;                 /* always trending up */
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(229,179,84,.05)");
    g.addColorStop(.5, "rgba(229,179,84,.5)");
    g.addColorStop(1, "rgba(46,230,168,.6)");
    ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    const f = ctx.createLinearGradient(0, h * .4, 0, h);
    f.addColorStop(0, "rgba(46,230,168,.08)");
    f.addColorStop(1, "rgba(46,230,168,0)");
    ctx.fillStyle = f; ctx.fill();
  }

  function drawMarketLine() {
    if (!holeEl) { marketLine(); return; }
    const pr = holeEl.getBoundingClientRect(), cr = canvas.getBoundingClientRect();
    const x = pr.left - cr.left, y = pr.top - cr.top;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    if (ctx.roundRect) ctx.roundRect(x, y, pr.width, pr.height, 22);
    else ctx.rect(x, y, pr.width, pr.height);
    ctx.clip("evenodd");
    marketLine();
    ctx.restore();
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    drawMarketLine();
    for (const p of particles) {
      p.x += p.vx * (0.5 + p.z); p.y += p.vy * (0.5 + p.z);
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.7 + p.z), 0, Math.PI * 2);
      ctx.fillStyle = p.z > .6 ? "rgba(229,179,84,.8)" : "rgba(255,255,255,.45)";
      ctx.fill();
    }
    for (let i = 0; i < particles.length; i++)
      for (let j = i + 1; j < particles.length; j++) {
        const a = particles[i], b = particles[j],
          d = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        if (d < 110 * 110) {
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(140,160,220,${(1 - d / 12100) * .28})`;
          ctx.lineWidth = .7; ctx.stroke();
        }
      }
    t++;
    raf = requestAnimationFrame(frame);
  }

  size();
  /* debounced + change-checked: mobile URL-bar show/hide fires resize
     constantly and would otherwise rebuild the particles every frame */
  let rsT;
  window.addEventListener("resize", () => {
    clearTimeout(rsT);
    rsT = setTimeout(() => {
      const r = canvas.parentElement.getBoundingClientRect();
      if (Math.abs(r.width - w) > 1 || Math.abs(r.height - h) > 1) size();
    }, 150);
  });
  if (reduced) { drawMarketLine(); } else { frame(); }
  /* pause when off-screen for performance */
  new IntersectionObserver(e => {
    if (e[0].isIntersecting) { cancelAnimationFrame(raf); if (!reduced) frame(); }
    else cancelAnimationFrame(raf);
  }).observe(canvas);
}
document.querySelectorAll(".hero-canvas").forEach(stacklyCanvas);

/* ---------- 2. Sticky header + mobile nav ---------- */
const header = document.querySelector(".site-header");
if (header) {
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 30);
  onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
}
const navToggle = document.querySelector(".nav-toggle"),
      navMenu   = document.querySelector(".nav-menu");
if (navToggle && navMenu) {
  const setMenu = open => {
    navMenu.classList.toggle("open", open);
    navToggle.classList.toggle("open", open);
    header && header.classList.toggle("menu-open", open);
    navToggle.setAttribute("aria-expanded", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  navToggle.addEventListener("click", () => setMenu(!navMenu.classList.contains("open")));
  navMenu.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  /* tap on the dimmed area beside the drawer closes it */
  document.addEventListener("click", e => {
    if (navMenu.classList.contains("open") && !navMenu.contains(e.target) && !navToggle.contains(e.target)) setMenu(false);
  });
  /* if the viewport grows past the mobile breakpoint (rotate / window
     resize) while the menu is open, reset it so scrolling isn't locked */
  window.addEventListener("resize", () => {
    if (window.innerWidth > 960 && navMenu.classList.contains("open")) setMenu(false);
  });
}

/* ---------- 3. Scroll reveal ---------- */
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: .12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

/* ---------- 4. Animated counters ---------- */
function animateCount(el) {
  const target = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0),
        pre = el.dataset.pre || "", suf = el.dataset.suf || "", dur = 1800,
        start = performance.now();
  function tick(now) {
    const p = Math.min((now - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
    el.textContent = pre + (target * e).toFixed(dec) + suf;
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
const cio = new IntersectionObserver(en => en.forEach(e => {
  if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
}), { threshold: .5 });
document.querySelectorAll("[data-count]").forEach(el => cio.observe(el));

/* ---------- 5. 3D tilt hover on cards ---------- */
document.querySelectorAll(".tilt").forEach(card => {
  card.addEventListener("mousemove", e => {
    const r = card.getBoundingClientRect(),
          x = (e.clientX - r.left) / r.width - .5,
          y = (e.clientY - r.top) / r.height - .5;
    card.style.transform = `perspective(800px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-6px)`;
  });
  card.addEventListener("mouseleave", () => { card.style.transform = ""; });
});

/* ---------- 6. Testimonial slider ---------- */
(function () {
  const track = document.querySelector(".testi-track");
  if (!track) return;
  const slides = track.children.length,
        dots = document.querySelectorAll(".testi-dots button");
  let i = 0, timer;
  function go(n) {
    i = (n + slides) % slides;
    track.style.transform = `translateX(-${i * 100}%)`;
    dots.forEach((d, k) => d.classList.toggle("on", k === i));
  }
  dots.forEach((d, k) => d.addEventListener("click", () => { go(k); reset(); }));
  function reset() { clearInterval(timer); timer = setInterval(() => go(i + 1), 5500); }
  /* swipe support on touch devices (CSS touch-action:pan-y keeps
     vertical page scrolling intact) */
  const slider = document.querySelector(".testi-slider");
  let sx = null;
  slider.addEventListener("pointerdown", e => { sx = e.clientX; });
  slider.addEventListener("pointerup", e => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { go(dx < 0 ? i + 1 : i - 1); reset(); }
  });
  reset();
})();

/* ---------- 7. Regex validation engine ---------- */
const RX = {
  name:    /^[A-Za-z][A-Za-z\s.'-]{2,49}$/,
  email:   /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  phone:   /^(\+91[-\s]?)?[6-9]\d{9}$/,
  password:/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=.]).{8,}$/,
  subject: /^[A-Za-z0-9][A-Za-z0-9\s,.'&()-]{3,79}$/,
  message: /^[\s\S]{10,600}$/,
  amount:  /^[1-9]\d{2,7}$/
};
function validateField(input) {
  const field = input.closest(".field"), rule = input.dataset.rx;
  let ok = true;
  if (rule && RX[rule]) ok = RX[rule].test(input.value.trim());
  if (input.dataset.match) {
    const other = document.getElementById(input.dataset.match);
    ok = input.value !== "" && input.value === other.value;
  }
  if (input.type === "checkbox" && "reqCheck" in input.dataset) ok = input.checked;
  if (input.tagName === "SELECT") ok = input.value !== "";
  /* inputs without a .field wrapper (e.g. footer newsletter) carry
     the invalid state themselves */
  (field || input).classList.toggle("invalid", !ok);
  return ok;
}
function wireForm(form, onValid) {
  if (!form) return;
  form.setAttribute("novalidate", "");
  form.querySelectorAll("input,textarea,select").forEach(i => {
    i.addEventListener("input", () => validateField(i));
    i.addEventListener("blur",  () => validateField(i));
  });
  form.addEventListener("submit", e => {
    e.preventDefault();
    let all = true;
    form.querySelectorAll("input,textarea,select").forEach(i => { if (!validateField(i)) all = false; });
    if (all) onValid(form);
    else form.querySelector(".field.invalid input,.field.invalid textarea,.field.invalid select,input.invalid")?.focus();
  });
}

/* success toast popup */
let toastEl, toastT;
function toast(msg) {
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  clearTimeout(toastT);
  requestAnimationFrame(() => toastEl.classList.add("show"));
  toastT = setTimeout(() => toastEl.classList.remove("show"), 3500);
}

/* contact + newsletter forms */
wireForm(document.getElementById("contactForm"), f => {
  f.reset(); f.querySelector(".form-ok").classList.add("show");
  setTimeout(() => f.querySelector(".form-ok").classList.remove("show"), 5000);
});
document.querySelectorAll(".footer-news").forEach(f => {
  const err = document.createElement("small");
  err.className = "news-err";
  err.textContent = "Enter a valid email address.";
  f.appendChild(err);
  wireForm(f, x => {
    x.reset(); x.querySelector("input").classList.remove("invalid");
    const b = x.querySelector(".btn"); const t = b.textContent;
    b.textContent = "✓ Subscribed"; setTimeout(() => b.textContent = t, 3000);
    toast("🎉 Subscribed successfully! The Stackly Sunday Brief is on its way to your inbox.");
  });
});

/* ---------- 7a. Custom dropdowns ----------
   Native select popups render outside the page and overflow small
   screens; replace with an in-field menu that scrolls internally. */
document.querySelectorAll(".field select").forEach(sel => {
  const shell = document.createElement("div");
  shell.className = "select-shell";
  sel.parentNode.insertBefore(shell, sel);
  shell.appendChild(sel);
  sel.style.display = "none";
  sel.tabIndex = -1;
  const btn = document.createElement("button");
  btn.type = "button"; btn.className = "select-display";
  btn.setAttribute("aria-haspopup", "listbox");
  const menu = document.createElement("ul");
  menu.className = "select-menu"; menu.setAttribute("role", "listbox");
  [...sel.options].forEach(o => {
    if (o.value === "") return;
    const li = document.createElement("li");
    li.textContent = o.textContent; li.setAttribute("role", "option");
    li.addEventListener("click", () => {
      sel.value = o.value;
      btn.textContent = o.textContent; btn.classList.remove("placeholder");
      menu.querySelectorAll("li").forEach(x => x.classList.remove("sel"));
      li.classList.add("sel");
      shell.classList.remove("open");
      sel.dispatchEvent(new Event("input", { bubbles: true }));
    });
    menu.appendChild(li);
  });
  const ph = sel.options[0] && sel.options[0].value === "" ? sel.options[0].textContent : "Select…";
  btn.textContent = sel.value ? sel.selectedOptions[0].textContent : ph;
  if (!sel.value) btn.classList.add("placeholder");
  btn.addEventListener("click", () => shell.classList.toggle("open"));
  document.addEventListener("click", e => { if (!shell.contains(e.target)) shell.classList.remove("open"); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") shell.classList.remove("open"); });
  shell.append(btn, menu);
});

/* ---------- 7b. Demo routing: CTAs & cards → 404 ----------
   On the main site pages (home, about, services, funds, insights,
   contact) every CTA button and every card navigates to 404.html.
   Real navigation keeps working: header menu, Log in / Open account,
   logos, footer quick links, and in-page controls (forms, sliders,
   testimonial dots, FAQ toggles). */
if (document.querySelector(".site-header") && !document.querySelector(".dash")) {
  /* CTA buttons and card links inside page content */
  document.querySelectorAll("main a.btn, main .card-link").forEach(a =>
    a.setAttribute("href", "404.html"));
  /* footer "Services" column links → 404 (Quick links stay real nav) */
  document.querySelectorAll(".footer-grid h4").forEach(h => {
    if (h.textContent.trim() === "Services")
      h.parentElement.querySelectorAll("a").forEach(a => a.setAttribute("href", "404.html"));
  });
  /* whole cards become clickable (links/buttons inside keep priority) */
  document.querySelectorAll("main .card, main .step").forEach(card => {
    card.style.cursor = "pointer";
    card.addEventListener("click", e => {
      if (e.target.closest("a,button,input,select,textarea,label")) return;
      window.location.href = "404.html";
    });
  });
}

/* ---------- 7c. Dead-click safety net ----------
   Any link without a destination, or button without a behavior,
   routes to 404.html on the site and 404dash.html in dashboards. */
document.addEventListener("click", e => {
  const el = e.target.closest("a,button");
  if (!el) return;
  const fallback = document.querySelector(".dash") ? "404dash.html" : "404.html";
  if (el.tagName === "A") {
    const href = el.getAttribute("href");
    if (!href || href === "#") { e.preventDefault(); window.location.href = fallback; }
  } else if (el.tagName === "BUTTON") {
    const known = el.type === "submit" || el.onclick ||
      /nav-toggle|pw-toggle|dash-burger|dash-close/.test(el.className) ||
      el.closest(".role-switch,.testi-dots,.mode-switch,form") ||
      el.hasAttribute("data-logout") || el.hasAttribute("data-dash-home");
    if (!known) window.location.href = fallback;
  }
});

/* ---------- 8. Role-based auth (demo, localStorage) ---------- */
const Auth = {
  users() { return JSON.parse(localStorage.getItem("stackly_users") || "null") || []; },
  save(u) { localStorage.setItem("stackly_users", JSON.stringify(u)); },
  session(s) { s ? sessionStorage.setItem("stackly_session", JSON.stringify(s))
                 : sessionStorage.removeItem("stackly_session"); },
  current() { return JSON.parse(sessionStorage.getItem("stackly_session") || "null"); }
};

/* 404dash "Back to dashboard" → the logged-in user's dashboard, Overview tab */
document.querySelectorAll("[data-dash-home]").forEach(b => b.addEventListener("click", () => {
  const s = Auth.current();
  if (!s) { window.location.href = "login.html"; return; }
  sessionStorage.setItem("stackly_view_" + s.role, "overview");
  window.location.href = s.role === "admin" ? "dashboard-admin.html" : "dashboard-customer.html";
}));

/* role pill switch (login & signup) */
document.querySelectorAll(".role-switch").forEach(sw => {
  const hidden = document.getElementById("roleInput");
  sw.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    sw.querySelectorAll("button").forEach(x => x.classList.remove("on"));
    b.classList.add("on"); if (hidden) hidden.value = b.dataset.role;
  }));
});
/* show / hide password */
document.querySelectorAll(".pw-toggle").forEach(t => t.addEventListener("click", () => {
  const i = t.previousElementSibling;
  i.type = i.type === "password" ? "text" : "password";
  t.textContent = i.type === "password" ? "SHOW" : "HIDE";
}));

/* login */
wireForm(document.getElementById("loginForm"), f => {
  const email = f.email.value.trim().toLowerCase(),
        pass  = f.password.value,
        role  = document.getElementById("roleInput").value,
        user  = Auth.users().find(u => u.email === email && u.password === pass),
        errBox = document.getElementById("authError");
  if (!user) { errBox.textContent = "No account matches that email and password. Create an account first."; errBox.style.background = "rgba(224,82,82,.1)"; errBox.style.color = "#c73e3e"; errBox.style.display = "block"; return; }
  if (user.role !== role) { errBox.textContent = `This account is registered as ${user.role}. Switch the role above and try again.`; errBox.style.display = "block"; return; }
  Auth.session({ name: user.name, email: user.email, role: user.role });
  window.location.href = user.role === "admin" ? "dashboard-admin.html" : "dashboard-customer.html";
});
/* success note after redirect from signup */
if (document.getElementById("loginForm") && new URLSearchParams(location.search).get("registered") === "1") {
  const box = document.getElementById("authError");
  box.textContent = "✓ Account created! Log in with your new credentials.";
  box.style.background = "rgba(46,230,168,.14)"; box.style.color = "#0d8f63";
  box.style.display = "block";
}

/* signup */
wireForm(document.getElementById("signupForm"), f => {
  const users = Auth.users(),
        email = f.email.value.trim().toLowerCase(),
        errBox = document.getElementById("authError");
  if (users.some(u => u.email === email)) {
    errBox.textContent = "An account with this email already exists. Try logging in.";
    errBox.style.display = "block"; return;
  }
  const user = { name: f.fullname.value.trim(), email, phone: f.phone.value.trim(),
                 password: f.password.value, role: document.getElementById("roleInput").value };
  users.push(user); Auth.save(users);
  window.location.href = "login.html?registered=1";
});

/* ---------- 9. Dashboard boot ---------- */
(function () {
  const dash = document.querySelector(".dash");
  if (!dash) return;
  const need = dash.dataset.role, s = Auth.current();
  if (!s || s.role !== need) { window.location.href = "login.html"; return; }
  document.querySelectorAll("[data-user-name]").forEach(el => el.textContent = s.name.split(" ")[0]);
  document.querySelectorAll("[data-user-initial]").forEach(el => el.textContent = s.name[0].toUpperCase());
  document.querySelectorAll("[data-user-email]").forEach(el => el.textContent = s.email);
  document.querySelectorAll("[data-logout]").forEach(b => b.addEventListener("click", () => {
    Auth.session(null); window.location.href = "login.html";
  }));
  const burger = document.querySelector(".dash-burger"), side = document.querySelector(".dash-side");
  burger && burger.addEventListener("click", e => { e.stopPropagation(); side.classList.toggle("open"); });
  if (side) {
    /* mobile drawer: close on outside tap or when a nav link is chosen */
    document.addEventListener("click", e => {
      if (side.classList.contains("open") && !side.contains(e.target)) side.classList.remove("open");
    });
    side.querySelectorAll(".dash-nav a").forEach(a => a.addEventListener("click", () => side.classList.remove("open")));
    const closeBtn = side.querySelector(".dash-close");
    closeBtn && closeBtn.addEventListener("click", () => side.classList.remove("open"));
  }

  /* tabbed sidebar views — each nav link opens its own section */
  const views = document.querySelectorAll(".dash-view"),
        vLinks = document.querySelectorAll(".dash-nav a[data-view]"),
        viewKey = "stackly_view_" + need;
  const showView = id => {
    views.forEach(v => v.classList.toggle("active", v.dataset.view === id));
    vLinks.forEach(x => x.classList.toggle("on", x.dataset.view === id));
    sessionStorage.setItem(viewKey, id);
    /* charts skip drawing while their view is hidden — nudge them */
    window.dispatchEvent(new Event("resize"));
  };
  vLinks.forEach(a => a.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    showView(a.dataset.view);
    side && side.classList.remove("open");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }));
  /* coming back from 404dash (history.back) reopens the view you left */
  const lastView = sessionStorage.getItem(viewKey);
  if (lastView && document.querySelector('.dash-view[data-view="' + lastView + '"]')) showView(lastView);

  /* line chart */
  const lc = document.getElementById("dashLine");
  if (lc) {
    const ctx = lc.getContext("2d"), pts = JSON.parse(lc.dataset.points);
    function draw() {
      const pw = lc.parentElement.clientWidth;
      if (pw < 40) return; /* view hidden — nothing to draw into */
      const w = lc.width = pw - 8, h = lc.height = 240,
            max = Math.max(...pts) * 1.15, step = w / (pts.length - 1);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(255,255,255,.08)";
      for (let y = 0; y <= 4; y++) { ctx.beginPath(); ctx.moveTo(0, h * y / 4); ctx.lineTo(w, h * y / 4); ctx.stroke(); }
      ctx.beginPath();
      pts.forEach((p, i) => { const x = i * step, y = h - (p / max) * h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, "#e5b354"); g.addColorStop(1, "#2ee6a8");
      ctx.strokeStyle = g; ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.stroke();
      ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
      const f = ctx.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, "rgba(46,230,168,.22)"); f.addColorStop(1, "rgba(46,230,168,0)");
      ctx.fillStyle = f; ctx.fill();
      pts.forEach((p, i) => { const x = i * step, y = h - (p / max) * h;
        ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fillStyle = "#0c1631";
        ctx.fill(); ctx.strokeStyle = "#e5b354"; ctx.lineWidth = 2; ctx.stroke(); });
    }
    draw(); window.addEventListener("resize", draw);
  }
  /* donut chart */
  const dc = document.getElementById("dashDonut");
  if (dc) {
    const ctx = dc.getContext("2d"),
          data = JSON.parse(dc.dataset.slices),
          colors = ["#e5b354", "#2ee6a8", "#6f86ff", "#c085ff"],
          total = data.reduce((a, b) => a + b.v, 0);
    const s = dc.width = dc.height = 210, r = 84, c = s / 2;
    let a = -Math.PI / 2;
    data.forEach((d, i) => {
      const ang = d.v / total * Math.PI * 2;
      ctx.beginPath(); ctx.arc(c, c, r, a, a + ang - .04);
      ctx.strokeStyle = colors[i]; ctx.lineWidth = 26; ctx.stroke();
      a += ang;
    });
    ctx.fillStyle = "#fff"; ctx.font = "700 22px Sora"; ctx.textAlign = "center";
    ctx.fillText("100%", c, c + 2);
    ctx.font = "12px Sora"; ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.fillText("allocated", c, c + 22);
  }
})();

/* ---------- 10. SIP calculator ---------- */
(function () {
  const amt = document.getElementById("sipAmt");
  if (!amt) return;
  const yrs = document.getElementById("sipYrs"), rate = document.getElementById("sipRate"),
        fmt = n => "₹" + Math.round(n).toLocaleString("en-IN");
  function calc() {
    const P = +amt.value, n = +yrs.value * 12, r = +rate.value / 1200,
          fv = P * ((Math.pow(1 + r, n) - 1) / r) * (1 + r),
          invested = P * n;
    document.getElementById("oAmt").textContent  = fmt(P);
    document.getElementById("oYrs").textContent  = yrs.value + " yrs";
    document.getElementById("oRate").textContent = rate.value + "%";
    document.getElementById("rFv").textContent   = fmt(fv);
    document.getElementById("rInv").textContent  = fmt(invested);
    document.getElementById("rGain").textContent = fmt(fv - invested);
  }
  [amt, yrs, rate].forEach(i => i.addEventListener("input", calc)); calc();
})();
