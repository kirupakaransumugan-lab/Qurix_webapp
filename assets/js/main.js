(function () {
  "use strict";

  /* ---------- Loader: play the printing video, then reveal site ---------- */
  var loader = document.getElementById("loader");
  var video = document.getElementById("loaderVideo");
  var bar = document.getElementById("loaderBar");
  var pctEl = document.getElementById("loaderPct");
  var skip = document.getElementById("loaderSkip");
  var modelReady = false, videoDone = false, finished = false;
  var MIN_MS = 3000, MAX_MS = 12000, start = Date.now();

  function setPct(p) {
    p = Math.max(0, Math.min(100, Math.round(p)));
    bar.style.width = p + "%";
    pctEl.textContent = p + "%";
  }
  function finish() {
    if (finished) return;
    finished = true;
    setPct(100);
    setTimeout(function () {
      loader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      document.dispatchEvent(new CustomEvent("qurix:revealed"));   // starts the 3D particle intro
      try { video.pause(); } catch (e) {}
      revealNow();
    }, 350);
  }
  function check() {
    if (modelReady && videoDone && Date.now() - start >= MIN_MS) finish();
  }

  // The 3D hero (qurix3d.js) fires this after its first frame, or when WebGL is unavailable.
  document.addEventListener("qurix3d:ready", function () { modelReady = true; check(); });

  video.addEventListener("ended", function () { videoDone = true; check(); });
  video.addEventListener("error", function () { videoDone = true; check(); });
  var p = video.play && video.play();
  if (p && p.catch) p.catch(function () { videoDone = true; check(); }); // autoplay blocked

  (function tick() {
    if (finished) return;
    var vp = video.duration ? video.currentTime / video.duration : (Date.now() - start) / 10000;
    var target = vp * 90 + (modelReady ? 10 : 0);
    setPct(target);
    if (Date.now() - start > MAX_MS) { finish(); return; }
    requestAnimationFrame(tick);
  })();

  skip.addEventListener("click", finish);

  /* ---------- Nav ---------- */
  var nav = document.getElementById("nav");
  window.addEventListener("scroll", function () {
    nav.classList.toggle("is-scrolled", window.scrollY > 30);
  }, { passive: true });
  var burger = document.getElementById("burger"), links = document.getElementById("navLinks");
  function setMenu(open) {
    links.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  burger.addEventListener("click", function () { setMenu(!links.classList.contains("is-open")); });
  links.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  document.querySelectorAll(".lang button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".lang button").forEach(function (x) { x.classList.remove("is-active"); });
      b.classList.add("is-active");
    });
  });

  /* ---------- Scroll reveal ---------- */
  var io;
  function revealNow() {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
      return;
    }
    io = io || new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el, i) {
      el.style.transitionDelay = (i % 4) * 80 + "ms";
      io.observe(el);
    });
  }

  /* ---------- Chips, swatches, stepper ---------- */
  document.querySelectorAll(".chips, .filters, .swatches").forEach(function (g) {
    g.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      g.querySelectorAll("button").forEach(function (x) { x.classList.remove("is-on"); });
      b.classList.add("is-on");
    });
  });
  var copies = document.getElementById("copies");
  document.querySelectorAll("[data-step]").forEach(function (b) {
    b.addEventListener("click", function () {
      copies.value = copies.textContent = Math.max(1, +copies.textContent + +b.dataset.step);
    });
  });

  /* ---------- Upload drop zone ---------- */
  var drop = document.getElementById("drop"), fileIn = document.getElementById("fileIn");
  var dTitle = document.getElementById("dropTitle"), dSub = document.getElementById("dropSub"), est = document.getElementById("est");
  /* ---------- Service choice changes what the form asks for ---------- */
  var form = document.getElementById("quoteForm");
  var SERVICE = {
    "3D Printing": { files: "STL, OBJ, 3MF", ready: "Ready · checking size against 300 × 300 × 400 mm", est: "Calculating… (connect pricing API)" },
    "CNC":         { files: "STEP, IGES, DXF, DWG or a PDF drawing", ready: "Ready · our team will quote within 24 hours", est: "Quoted by our team within 24 h" },
    "Welding":     { files: "a drawing, sketch or photo (PDF, JPG, PNG)", ready: "Ready · our team will quote within 24 hours", est: "Quoted by our team within 24 h" },
    "Design":      { files: "a sketch, photo or reference (PDF, JPG, PNG)", ready: "Ready · our team will quote within 24 hours", est: "Quoted by our team within 24 h" }
  };
  var lastFiles = null;
  function setService(name) {
    if (!SERVICE[name]) return;
    form.dataset.service = name;
    form.querySelectorAll("#serviceChips .chip").forEach(function (c) { c.classList.toggle("is-on", c.textContent === name); });
    if (lastFiles) showFiles(lastFiles);
    else { dSub.textContent = "or click to browse · " + SERVICE[name].files; est.textContent = name === "3D Printing" ? "Upload a file to see price" : SERVICE[name].est; }
  }
  document.getElementById("serviceChips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (b) setService(b.textContent);
  });
  // "Quote a welding job" style links pre-select their service
  document.querySelectorAll("[data-service].link-arrow").forEach(function (a) {
    a.addEventListener("click", function () { setService(a.dataset.service); });
  });

  function showFiles(files) {
    if (!files || !files.length) return;
    lastFiles = files;
    var s = SERVICE[form.dataset.service] || SERVICE["3D Printing"];
    var big = Array.prototype.some.call(files, function (f) { return f.size > 120 * 1024 * 1024; });
    drop.classList.add("has-file");
    dTitle.textContent = files.length === 1 ? files[0].name : files.length + " files selected";
    dSub.textContent = big ? "A file is over 120 MB — please compress it" : s.ready;
    est.textContent = s.est;
  }
  fileIn.addEventListener("change", function () { showFiles(fileIn.files); });
  ["dragenter", "dragover"].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add("is-over"); });
  });
  ["dragleave", "drop"].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove("is-over"); });
  });
  drop.addEventListener("drop", function (e) { showFiles(e.dataTransfer.files); });

  /* ---------- Premium touches ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Intro statement: words light up as it scrolls through the viewport
  var intro = document.getElementById("introText");
  var words = [];
  if (intro && !reduceMotion) {
    intro.innerHTML = intro.textContent.trim().split(/\s+/).map(function (w) { return "<span>" + w + "</span>"; }).join(" ");
    words = intro.querySelectorAll("span");
    intro.classList.add("is-split");
  }
  var progress = document.getElementById("progress");
  function onScroll() {
    var max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
    if (words.length) {
      var r = intro.getBoundingClientRect();
      var p = (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35);
      var lit = Math.round(Math.max(0, Math.min(1, p)) * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle("on", i < lit);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  // Count-up for plain integer stats (real value is already in the HTML)
  if ("IntersectionObserver" in window && !reduceMotion) {
    var cio = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        var el = e.target, end = +el.dataset.count, t0 = performance.now();
        (function step(now) {
          var k = Math.min(1, (now - t0) / 1400);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll("[data-count]").forEach(function (el) { cio.observe(el); });
  }

  // Magnetic buttons: drift slightly toward the pointer
  if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".magnetic").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.25) + "px," + ((e.clientY - r.top - r.height / 2) * 0.35) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- Cart badge demo ---------- */
  var badge = document.querySelector(".badge");
  document.querySelectorAll(".add, #addCart").forEach(function (b) {
    b.addEventListener("click", function () { badge.textContent = +badge.textContent + 1; });
  });
})();
