/* Reels: rotating semicircle on desktop, linear carousel on mobile. */
function renderReels(reels) {
  const box = document.getElementById("reels-slider-container");
  if (!box) return;
  const list = reels
    .flatMap((r) =>
      (r.entries || []).map((e) => ({
        img: e.thumbnailBase64 || e.thumbnail,
        link: /^https?:\/\//.test(e.link || "") ? e.link : "",
        name: r.brandName || r.brand || r.name || "Reel",
      })),
    )
    .filter((e) => e.img);
  box.innerHTML = "";
  if (!list.length) return;

  box.innerHTML =
    '<div class="reel-arc"><div class="reel-arc-text"><h2>Reels We Create</h2>' +
    "<p>Short videos made to stop the scroll.</p></div>" +
    '<div class="reel-arc-track"></div></div>';
  const arc = box.firstChild;
  const track = arc.querySelector(".reel-arc-track");

  const STEP = 22; // degrees between cards
  // repeat until the hidden part of the wheel is long enough to loop unseen
  let items = list.slice();
  while (items.length * STEP < 260) items = items.concat(list);
  // play only the cards on screen
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const playing = new IntersectionObserver((list) =>
    list.forEach(({ target, isIntersecting }) =>
      isIntersecting ? target.play().catch(() => {}) : target.pause()));
  const cards = items.map((it) => {
    const a = document.createElement(it.link ? "a" : "div");
    a.className = "arc-card";
    if (it.link) {
      a.href = it.link;
      a.target = "_blank";
      a.rel = "noopener";
    }
    // muted preview at /assets/reels/<instagram code>.mp4; no file = thumbnail stays
    const code = (it.link.match(/instagram\.com\/(?:p|reel|reels)\/([\w-]+)/) || [])[1];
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
    track.appendChild(a);
    return a;
  });

  const mobile = window.matchMedia("(max-width: 767px)");
  const total = cards.length * STEP;
  let turn = 0,
    last = 0,
    paused = false,
    visible = true;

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
    cards.forEach((c, i) => {
      // angle from the top of the wheel, wrapped to [-total/2, total/2)
      const d =
        ((((i * STEP + turn + total / 2) % total) + total) % total) - total / 2;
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
  }

  function frame(t) {
    const dt = Math.min(50, t - last);
    last = t;
    if (visible && !paused && !mobile.matches && !still.matches) {
      turn += dt * 0.006; // 6 degrees per second
      place();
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
  }, 3000);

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

// pages without their own loader: <div id="reels-slider-container" data-auto>
(function () {
  const box = document.querySelector("#reels-slider-container[data-auto]");
  if (!box) return;
  fetch("https://backend.pixelatenest.com/api/reels")
    .then((r) => (r.ok ? r.json() : []))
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
    .catch(() => {});
})();
