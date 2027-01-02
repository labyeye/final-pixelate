/* Reels: rotating semicircle on desktop, linear carousel on mobile. */
/* Soft tick each time the next reel reaches the top. Browsers only allow sound
   after a click/tap/key press, so it stays silent until the visitor interacts. */
const reelSound = (function () {
  let ctx = null;
  let buf = null; // /assets/sounds/reel-next.mp3 if it exists, else the synthesized tick below
  let on = true;
  try {
    on = localStorage.getItem("reelsSound") !== "off";
  } catch (e) {}
  function unlock() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (A) ctx = new A();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    if (ctx && buf === null) {
      buf = false; // tried once; stays false when there is no file
      fetch("/assets/sounds/reel-next.mp3")
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
        .then((b) => ctx.decodeAudioData(b))
        .then((d) => (buf = d))
        .catch(() => {});
    }
  }
  ["pointerdown", "keydown", "touchend"].forEach((ev) =>
    addEventListener(ev, unlock, { passive: true }),
  );
  return {
    get on() {
      return on;
    },
    set(v) {
      on = v;
      try {
        localStorage.setItem("reelsSound", v ? "on" : "off");
      } catch (e) {}
      if (v) {
        unlock();
        this.tick();
      }
    },
    tick() {
      if (!on || !ctx || ctx.state !== "running") return;
      const t = ctx.currentTime;
      if (buf) {
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = 0.6;
        src.buffer = buf;
        src.connect(gain).connect(ctx.destination);
        src.start(t);
        return;
      }
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(720, t);
      o.frequency.exponentialRampToValueAtTime(360, t + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.16);
    },
  };
})();

function reelPlatform(link) {
  if (/instagram\.com/i.test(link)) return "Instagram";
  if (/youtu(\.be|be\.com)/i.test(link)) return "YouTube";
  if (/facebook\.com|fb\.watch|fb\.com/i.test(link)) return "Facebook";
  return "";
}

// true when the photo opens; a slow one counts as fine
function reelPhotoOpens(src) {
  return new Promise((done) => {
    const i = new Image();
    i.onload = () => done(true);
    i.onerror = () => done(false);
    setTimeout(() => done(true), 4000);
    i.src = src;
  });
}

// A deleted reel's photo no longer opens: skip it, or its card would be plain black.
async function renderReels(reels) {
  const box = document.getElementById("reels-slider-container");
  if (!box) return;
  const all = reels
    .flatMap((r) =>
      (r.entries || []).map((e) => ({
        img: e.thumbnailBase64 || e.thumbnail,
        link: /^https?:\/\//.test(e.link || "") ? e.link : "",
        name: r.brandName || r.brand || r.name || "Reel",
      })),
    )
    .filter((e) => e.img);
  const opens = await Promise.all(all.map((e) => reelPhotoOpens(e.img)));
  const list = all.filter((e, i) => opens[i]);
  // the saved list is out of date: ask again on the next page
  if (list.length < all.length) window.PNReelsFetch.forget();
  box.innerHTML = "";
  if (!list.length) return;

  box.innerHTML =
    '<div class="reel-arc"><div class="reel-arc-text"><h2>Reels We Create</h2>' +
    "<p>Short videos made to stop the scroll.</p>" +
    '<div class="reel-nav">' +
    '<button type="button" class="reel-btn reel-prev" aria-label="Previous reel"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
    '<button type="button" class="reel-sound" aria-pressed="true"></button>' +
    '<button type="button" class="reel-btn reel-next" aria-label="Next reel"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
    "</div></div>" +
    '<div class="reel-arc-track"></div></div>';
  const arc = box.firstChild;
  const track = arc.querySelector(".reel-arc-track");
  const soundBtn = arc.querySelector(".reel-sound");
  function showSound() {
    soundBtn.setAttribute("aria-pressed", String(reelSound.on));
    soundBtn.textContent = reelSound.on ? "Sound on" : "Sound off";
  }
  soundBtn.addEventListener("click", () => {
    reelSound.set(!reelSound.on);
    showSound();
  });
  showSound();

  const STEP = 22; // degrees between cards
  // repeat until the hidden part of the wheel is long enough to loop unseen
  let items = list.slice();
  while (items.length * STEP < 260) items = items.concat(list);
  // play only the cards on screen
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const playing = new IntersectionObserver((list) =>
    list.forEach(({ target, isIntersecting }) =>
      isIntersecting ? target.play().catch(() => {}) : target.pause(),
    ),
  );
  const cards = items.map((it) => {
    const a = document.createElement(it.link ? "a" : "div");
    a.className = "arc-card";
    if (it.link) {
      a.href = it.link;
      a.target = "_blank";
      a.rel = "noopener";
    }
    // muted preview at /assets/reels/<instagram code>.mp4; no file = thumbnail stays
    const code = (it.link.match(/instagram\.com\/(?:p|reel|reels)\/([\w-]+)/) ||
      [])[1];
    const media = document.createElement(code ? "video" : "img");
    if (code) {
      media.muted = media.loop = media.playsInline = true;
      media.preload = "none";
      media.poster = it.img;
      media.src = "/assets/reels/" + code + ".mp4";
      media.setAttribute("aria-label", it.name + " reel");
      if (!still.matches) playing.observe(media);
    } else {
      media.src = it.img;
      media.alt = it.name + " reel";
    }
    a.appendChild(media);
    if (it.link) {
      const via = reelPlatform(it.link);
      a.setAttribute(
        "aria-label",
        "Watch " + it.name + " reel" + (via ? " on " + via : ""),
      );
      const ov = document.createElement("span");
      ov.className = "arc-play";
      ov.setAttribute("aria-hidden", "true");
      ov.innerHTML =
        '<svg viewBox="0 0 64 64"><circle class="arc-ring-bg" cx="32" cy="32" r="26"/>' +
        '<circle class="arc-ring" cx="32" cy="32" r="26"/><path class="arc-tri" d="M26 21l18 11-18 11z"/></svg>' +
        (via ? '<span class="arc-via">' + via + "</span>" : "");
      a.appendChild(ov);
    }
    track.appendChild(a);
    return a;
  });

  const mobile = window.matchMedia("(max-width: 767px)");
  const total = cards.length * STEP;
  let turn = 0,
    last = 0,
    paused = false,
    visible = true,
    topIdx = -1,
    goal = null; // set by the prev/next buttons: wheel eases to this angle

  function place() {
    if (mobile.matches) {
      cards.forEach((c) => (c.style.transform = c.style.visibility = ""));
      arc.style.height = "";
      return;
    }
    const w = arc.clientWidth;
    const cw = cards[0].offsetWidth,
      ch = cards[0].offsetHeight;
    const R = Math.min(600, (w - ch) / 2);
    arc.style.height = R + ch + "px";
    let best = 1e9,
      bestI = 0;
    cards.forEach((c, i) => {
      // angle from the top of the wheel, wrapped to [-total/2, total/2)
      const d =
        ((((i * STEP + turn + total / 2) % total) + total) % total) - total / 2;
      if (Math.abs(d) < best) {
        best = Math.abs(d);
        bestI = i;
      }
      const rad = (d * Math.PI) / 180;
      c.style.visibility = Math.abs(d) > 105 ? "hidden" : "";
      c.style.transform =
        "translate(" +
        (w / 2 + R * Math.sin(rad) - cw / 2) +
        "px," +
        (R + ch / 2 - R * Math.cos(rad) - ch / 2) +
        "px) rotate(" +
        d +
        "deg)";
    });
    return bestI;
  }

  function frame(t) {
    const dt = Math.min(50, t - last);
    last = t;
    if (goal !== null && !mobile.matches) {
      turn += (goal - turn) * Math.min(1, dt * 0.012);
      if (Math.abs(goal - turn) < 0.05) {
        turn = goal;
        goal = null;
      }
      const top = place();
      if (top !== topIdx) {
        if (topIdx !== -1) reelSound.tick();
        topIdx = top;
      }
    } else if (visible && !paused && !mobile.matches && !still.matches) {
      turn += dt * 0.006; // 6 degrees per second
      const top = place();
      if (top !== topIdx) {
        if (topIdx !== -1) reelSound.tick(); // next reel reached the top
        topIdx = top;
      }
    }
    requestAnimationFrame(frame);
  }

  // mobile: move one card every 3s
  setInterval(() => {
    if (!mobile.matches || paused || !visible || still.matches) return;
    const stepX = cards[1].offsetLeft - cards[0].offsetLeft;
    const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 5;
    track.scrollTo({
      left: end ? 0 : track.scrollLeft + stepX,
      behavior: "smooth",
    });
    reelSound.tick();
  }, 3000);

  // prev / next: one reel per click (wheel on desktop, scroll on mobile)
  function step(dir) {
    if (mobile.matches) {
      const stepX = cards[1].offsetLeft - cards[0].offsetLeft;
      track.scrollBy({ left: dir * stepX, behavior: "smooth" });
      reelSound.tick();
      return;
    }
    const base = goal !== null ? goal : turn;
    goal =
      (dir > 0
        ? Math.floor(base / STEP + 1e-6) + 1
        : Math.ceil(base / STEP - 1e-6) - 1) * STEP;
  }
  arc.querySelector(".reel-next").addEventListener("click", () => step(1));
  arc.querySelector(".reel-prev").addEventListener("click", () => step(-1));

  ["mouseover", "touchstart", "focusin"].forEach((ev) =>
    track.addEventListener(ev, () => (paused = true), { passive: true }),
  );
  ["mouseout", "touchend", "focusout"].forEach((ev) =>
    track.addEventListener(ev, () => (paused = false), { passive: true }),
  );
  new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(arc);
  new ResizeObserver(place).observe(arc); // width settles after first paint
  place();
  requestAnimationFrame(frame);
}

// Reels come from the backend; if it is slow or down, from the copy in /assets/reels.
window.PNReelsFetch = (function () {
  var LIVE = "https://backend.pixelatenest.com/api/public/media/reels";
  var SAVED = "/assets/reels/reels.json";
  var KEY = "pn_reels_v3";
  var TTL = 60 * 1000;
  var WAIT = 5000;
  var inflight = null;

  function getList(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("Reels fetch failed: " + r.status);
      return r.json().then(function (d) {
        if (!Array.isArray(d) || !d.length) throw new Error("No reels");
        return d;
      });
    });
  }

  function fetchReelsCached() {
    try {
      var cached = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (cached && Date.now() - cached.t < TTL && Array.isArray(cached.d)) {
        return Promise.resolve(cached.d);
      }
    } catch (e) {}
    if (inflight) return inflight;
    // A late answer is still kept for the next page.
    var live = getList(LIVE).then(function (d) {
      try {
        sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: d }));
      } catch (e) {}
      return d;
    });
    var tooSlow = new Promise(function (_, reject) {
      setTimeout(function () {
        reject(new Error("Reels are slow"));
      }, WAIT);
    });
    inflight = Promise.race([live, tooSlow])
      .catch(function () {
        return getList(SAVED).catch(function () {
          return live;
        });
      })
      .finally(function () {
        inflight = null;
      });
    return inflight;
  }
  fetchReelsCached.forget = function () {
    try {
      sessionStorage.removeItem(KEY);
    } catch (e) {}
  };
  return fetchReelsCached;
})();

// pages without their own loader: <div id="reels-slider-container" data-auto>
(function () {
  const box = document.querySelector("#reels-slider-container[data-auto]");
  if (!box) return;
  window
    .PNReelsFetch()
    .then((all) =>
      renderReels(
        all.filter(
          (r) =>
            !r.category ||
            r.category === "reel" ||
            r.category === "digital-marketing",
        ),
      ),
    )
    .catch(() => {
      box.innerHTML = "";
    });
})();
