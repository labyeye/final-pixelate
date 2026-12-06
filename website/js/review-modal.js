// Testimonial cards carousel (tilted cards, focused card centred) + optional reviewer photo.
// Loaded on every page via review-modal.js. main.js / testimonials.js hand rendering to PNTestimonials.load().
(function () {
  "use strict";
  const BASE =
    window.DASHBOARD_API_BASE && window.DASHBOARD_API_BASE.trim()
      ? window.DASHBOARD_API_BASE.replace(/\/$/, "")
      : "https://backend.pixelatenest.com";

  // ---------- optional photo in the review form ----------
  let photo = "";
  // data: URLs only: the site CSP (img-src 'self' data: https:) blocks blob: images
  function toDataUrl(file) {
    return new Promise((ok, no) => {
      const fr = new FileReader();
      fr.onerror = () => no(new Error("read failed"));
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const S = 240, m = Math.min(im.width, im.height);
          const c = document.createElement("canvas");
          c.width = c.height = S;
          c.getContext("2d").drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, S, S);
          ok(c.toDataURL("image/jpeg", 0.82));
        };
        im.onerror = () => no(new Error("bad image"));
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function clearPhoto() {
    photo = "";
    const f = document.getElementById("reviewPhoto"), p = document.getElementById("pnPhotoPreview"), b = document.getElementById("pnPhotoClear");
    if (f) f.value = "";
    if (p) { p.hidden = true; p.removeAttribute("src"); }
    if (b) b.hidden = true;
    const m = document.getElementById("pnPhotoMsg");
    if (m) m.textContent = "";
  }
  function photoField() {
    const form = document.getElementById("reviewForm");
    if (!form || document.getElementById("reviewPhoto")) return;
    const g = document.createElement("div");
    g.className = "form-group";
    g.innerHTML =
      '<label for="reviewPhoto">Your photo <span style="font-weight:400;color:#888">(optional)</span></label>' +
      '<div style="display:flex;align-items:center;gap:12px">' +
      '<img id="pnPhotoPreview" alt="" hidden style="width:56px;height:56px;border-radius:12px;object-fit:cover;flex:none">' +
      '<input type="file" id="reviewPhoto" accept="image/jpeg,image/png,image/webp">' +
      '<button type="button" id="pnPhotoClear" hidden style="flex:none;border:0;background:none;color:#0f4ea8;cursor:pointer;font-size:14px">Remove</button></div>' +
      '<small id="pnPhotoMsg" style="color:#777">Shown next to your testimonial once approved. JPG, PNG or WebP.</small>';
    form.insertBefore(g, form.querySelector(".form-actions"));
    const input = g.querySelector("#reviewPhoto"), msg = g.querySelector("#pnPhotoMsg");
    g.querySelector("#pnPhotoClear").addEventListener("click", clearPhoto);
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return clearPhoto();
      if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
        clearPhoto();
        msg.textContent = "Please choose a JPG, PNG or WebP image under 10 MB.";
        return;
      }
      try {
        photo = await toDataUrl(file);
        const p = g.querySelector("#pnPhotoPreview");
        p.src = photo; p.hidden = false;
        g.querySelector("#pnPhotoClear").hidden = false;
        msg.textContent = "";
      } catch (e) {
        clearPhoto();
        msg.textContent = "Could not read that image. Try another one.";
      }
    });
  }
  window.PNPhoto = { field: photoField, get: () => photo, clear: clearPhoto };

  // ---------- carousel ----------
  const CSS = `
.pn-t-vp{overflow:hidden !important;padding:84px 0 36px !important}
.pn-t-track{display:flex !important;align-items:center;gap:30px !important;will-change:transform}
.pn-t-track.pn-t-snap{transition:none !important}
.pn-t-card{position:relative;flex:0 0 clamp(250px,24vw,310px);box-sizing:border-box;background:#e3ebff;color:#1b2440;border-radius:20px;padding:50px 22px 24px;box-shadow:0 10px 28px rgba(15,40,100,.10);transition:transform .6s cubic-bezier(.4,0,.2,1),background .4s,color .4s;cursor:pointer;text-align:left;font-style:normal}
.pn-t-card:nth-child(odd){transform:rotate(-3deg) scale(.94)}
.pn-t-card:nth-child(even){transform:rotate(3deg) scale(.94)}
.pn-t-card.on{background:#f87018;color:#fff;transform:rotate(0) scale(1.06);z-index:2;box-shadow:0 18px 40px rgba(248,112,24,.35);cursor:default}
.pn-t-av{position:absolute;top:-36px;left:22px;width:72px;height:72px;border-radius:14px;object-fit:cover;border:3px solid #fff;box-shadow:0 6px 16px rgba(0,0,0,.15);display:flex;align-items:center;justify-content:center;color:#fff;font:600 24px/1 inherit;background:#6b7a99;transition:left .6s cubic-bezier(.4,0,.2,1),margin .6s}
.pn-t-card.on .pn-t-av{left:50%;margin-left:-36px}
.pn-t-name{margin:0;font-size:16px;font-weight:600;line-height:1.3;color:inherit}
.pn-t-stars{margin:8px 0 0;font-size:17px;letter-spacing:2px;color:#3b4256}
.pn-t-card.on .pn-t-stars{color:#fff}
.pn-t-msg{margin:12px 0 0;font-size:14px;line-height:1.6;color:inherit;font-style:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:6;overflow:hidden}
.pn-t-card.on .pn-t-msg{-webkit-line-clamp:unset;display:block;overflow:visible}
.pn-t-svc{margin:12px 0 0;font-size:12px;opacity:.7;color:inherit}
.pn-t-empty{width:100%;text-align:center;padding:30px 0;color:#667}
.pn-t-wrap .carousel-btn{background:#fff !important;color:#1b2440 !important;border:1px solid #d6dbe3 !important;box-shadow:0 4px 12px rgba(0,0,0,.08)}
@media (max-width:640px){.pn-t-card{flex-basis:76vw}.pn-t-track{gap:20px !important}}
@media (prefers-reduced-motion:reduce){.pn-t-card,.pn-t-av,.pn-t-track{transition:none !important}}`;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const okPhoto = (u) => /^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"'<>]+)$/.test(u || "") ? u : "";
  const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const hue = (n) => [...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;

  let track, vp, items = [], n = 0, idx = 0, loop = false, timer = null, wired = false;

  function cardHtml(r) {
    const src = okPhoto(r.photo);
    const av = src
      ? `<img class="pn-t-av" src="${esc(src)}" alt="${esc(r.name)}" loading="lazy">`
      : `<div class="pn-t-av" style="background:hsl(${hue(r.name)} 45% 42%)">${esc(initials(r.name))}</div>`;
    const rating = Math.max(1, Math.min(5, Number(r.rating) || 5));
    return (
      `<article class="pn-t-card">${av}` +
      `<h4 class="pn-t-name">${esc(r.name)}${r.brand ? ", " + esc(r.brand) : ""}</h4>` +
      `<div class="pn-t-stars" aria-label="${rating} out of 5">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</div>` +
      `<p class="pn-t-msg">${esc(r.message)}</p>` +
      (r.workDone ? `<p class="pn-t-svc">${esc(r.workDone)}</p>` : "") +
      "</article>"
    );
  }

  function place(animate) {
    if (!track || !track.children.length) return;
    const cards = track.children;
    [...cards].forEach((c, i) => c.classList.toggle("on", i === idx));
    track.classList.toggle("pn-t-snap", !animate);
    const c = cards[idx];
    track.style.transform = `translateX(${vp.clientWidth / 2 - (c.offsetLeft + c.offsetWidth / 2)}px)`;
  }
  function go(to) {
    idx = to;
    place(true);
    restart();
  }
  function step(d) {
    const len = track.children.length;
    go(loop ? idx + d : (idx + d + len) % len);
  }
  function restart() {
    clearInterval(timer);
    if (n > 1) timer = setInterval(() => step(1), 5000);
  }

  function render(list) {
    items = list;
    n = list.length;
    loop = n >= 3;
    const all = loop ? [...list, ...list, ...list] : list;
    track.innerHTML = all.map(cardHtml).join("");
    idx = loop ? n : 0;
    [...track.children].forEach((c, i) => c.addEventListener("click", () => { if (i !== idx) go(i); }));
    const ind = document.getElementById("carouselIndicators");
    if (ind) ind.innerHTML = "";
    place(false);
    requestAnimationFrame(() => place(false));
    restart();
  }

  function wire() {
    if (wired) return;
    wired = true;
    track.addEventListener("transitionend", (e) => {
      if (!loop || e.target !== track) return;
      if (idx >= 2 * n || idx < n) {
        idx = idx >= 2 * n ? idx - n : idx + n;
        place(false);
      }
    });
    const wrap = document.querySelector(".testimonials-carousel-wrap") || vp;
    wrap.classList.add("pn-t-wrap");
    wrap.addEventListener("mouseenter", () => clearInterval(timer));
    wrap.addEventListener("mouseleave", restart);
    document.querySelector(".prev-btn")?.addEventListener("click", () => n && step(-1));
    document.querySelector(".next-btn")?.addEventListener("click", () => n && step(1));
    let x0 = null;
    track.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    track.addEventListener("touchend", (e) => {
      if (x0 == null || !n) return;
      const dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    });
    let t;
    window.addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => place(false), 120); });
  }

  let inflight = null;
  function load() {
    if (!inflight) inflight = run().finally(() => { inflight = null; });
    return inflight;
  }
  async function run() {
    track = document.getElementById("testimonialsTrack");
    if (!track) return;
    vp = track.parentElement;
    if (!document.getElementById("pn-t-style")) {
      const st = document.createElement("style");
      st.id = "pn-t-style";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    vp.classList.add("pn-t-vp");
    track.classList.add("pn-t-track");
    wire();
    try {
      // data-review-filter="A|B" on the section shows only reviews whose workDone matches
      const f = (document.querySelector("[data-review-filter]")?.dataset.reviewFilter || "").toLowerCase().split("|").filter(Boolean);
      const res = await fetch(`${BASE}/api/reviews?approved=true&limit=${f.length ? 500 : 50}`);
      if (!res.ok) throw new Error("fetch failed");
      const all = await res.json();
      const list = all.filter((r) => r.approved === true && (!f.length || f.includes(String(r.workDone || "").toLowerCase())));
      if (!list.length) {
        track.style.transform = "";
        track.innerHTML = '<p class="pn-t-empty">No reviews yet. Be the first to share your experience!</p>';
        return;
      }
      render(list);
    } catch (e) {
      track.style.transform = "";
      track.innerHTML = '<p class="pn-t-empty">Unable to load reviews at the moment. Please try again later.</p>';
    }
  }
  window.PNTestimonials = { load };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load);
  else load();
})();

(function () {
  "use strict";

  // Pages that only carry the footer stars (no modal markup) get the modal injected,
  // and every page gets black text in the form fields (global.css makes them white).
  // #reviewModal prefix + !important: beats the older .review-modal rules in global.css
  const CSS = `
#reviewModal{display:none !important;position:fixed !important;inset:0 !important;background:rgba(10,20,40,.55) !important;z-index:2147482000 !important;align-items:center !important;justify-content:center !important;padding:16px !important;box-sizing:border-box;overflow:auto}
#reviewModal.active{display:flex !important}
#reviewModal *{box-sizing:border-box}
#reviewModal .review-modal-content{background:#fff !important;color:#111 !important;border-radius:16px;padding:32px !important;max-width:640px;width:100%;max-height:calc(100vh - 32px) !important;overflow-y:auto !important;position:relative;box-shadow:0 24px 64px rgba(0,0,0,.25);margin:auto}
#reviewModal .modal-close{position:absolute;top:14px;right:14px;background:#f3f4f6;border:none;border-radius:50%;font-size:22px;cursor:pointer;color:#555;width:36px;height:36px;line-height:36px;padding:0;text-align:center}
#reviewModal .modal-title{margin:0 40px 6px 0 !important;font-size:26px !important;font-weight:700;color:#f47a20 !important;line-height:1.2}
#reviewModal .modal-subtitle{margin:0 0 24px !important;color:#666 !important;font-size:15px}
#reviewModal .review-form{display:flex;flex-direction:column;gap:18px}
#reviewModal .form-row{display:flex;gap:16px}
#reviewModal .form-row .form-group{flex:1;min-width:0}
#reviewModal .form-group{display:flex;flex-direction:column;gap:8px;margin:0 !important}
#reviewModal .form-group label{font-weight:500;font-size:14px;color:#222 !important}
#reviewModal input,#reviewModal select,#reviewModal textarea{padding:12px 14px !important;border:1px solid #d6dbe3 !important;border-radius:8px !important;font-size:15px !important;font-family:inherit;color:#111 !important;background:#fff !important;width:100% !important;height:auto !important;margin:0 !important}
#reviewModal input::placeholder,#reviewModal textarea::placeholder{color:#9aa1ad}
#reviewModal input:focus,#reviewModal select:focus,#reviewModal textarea:focus{outline:none;border-color:#0f4ea8 !important;box-shadow:0 0 0 3px rgba(15,78,168,.12)}
#reviewModal textarea{resize:vertical;min-height:110px}
#reviewModal .modal-stars{display:flex;gap:8px}
#reviewModal .modal-star{cursor:pointer;transition:transform .15s}
#reviewModal .modal-star:hover{transform:scale(1.1)}
#reviewModal .form-actions{display:flex;gap:12px;justify-content:flex-end;margin:4px 0 0 !important}
#reviewModal .btn-primary,#reviewModal .btn-secondary{flex:0 0 auto;width:auto !important;padding:12px 26px !important;border-radius:8px !important;font-size:15px !important;font-weight:600;cursor:pointer;border:1px solid transparent;line-height:1.2 !important;height:auto !important}
#reviewModal .btn-primary{background:#0f4ea8 !important;color:#fff !important}
#reviewModal .btn-primary:disabled{opacity:.6;cursor:wait}
#reviewModal .btn-secondary{background:#fff !important;color:#333 !important;border-color:#d6dbe3 !important}
#reviewModal .form-message{display:none;padding:10px 12px;border-radius:8px;font-size:14px}
#reviewModal .form-message.error{display:block;background:#fee2e2;color:#991b1b}
#reviewModal .pn-thanks{text-align:center;padding:24px 8px 8px}
#reviewModal .pn-thanks-icon{width:64px;height:64px;border-radius:50%;background:#dcfce7;color:#16a34a;font-size:34px;line-height:64px;margin:0 auto 16px}
#reviewModal .pn-thanks h3{margin:0 0 8px;font-size:24px;color:#111}
#reviewModal .pn-thanks p{margin:0 0 24px;color:#555;font-size:15px}
@media (max-width:640px){#reviewModal .form-row{flex-direction:column}#reviewModal .review-modal-content{padding:22px !important}#reviewModal .form-actions .btn-primary,#reviewModal .form-actions .btn-secondary{flex:1}}`;

  const STAR =
    '<path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="#FFD700" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>';
  const stars = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        '<svg class="modal-star" data-rating="' +
        n +
        '" width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        STAR +
        "</svg>",
    )
    .join("");

  const HTML =
    '<div class="review-modal" id="reviewModal" aria-hidden="true"><div class="review-modal-content">' +
    '<button type="button" class="modal-close" id="closeModal" aria-label="Close modal">&times;</button>' +
    '<h2 class="modal-title">Share Your Experience</h2>' +
    '<p class="modal-subtitle">We\'d love to hear about your experience working with us</p>' +
    '<form id="reviewForm" class="review-form">' +
    '<div class="form-row"><div class="form-group"><label for="reviewName">Your Name *</label><input type="text" id="reviewName" name="name" required placeholder="John Doe" /></div>' +
    '<div class="form-group"><label for="reviewEmail">Email Address *</label><input type="email" id="reviewEmail" name="email" required placeholder="john@example.com" /></div></div>' +
    '<div class="form-row"><div class="form-group"><label for="reviewBrand">Your Brand/Company *</label><input type="text" id="reviewBrand" name="brand" required placeholder="Company Name" /></div>' +
    '<div class="form-group"><label for="reviewWorkDone">What Service Did We Provide? *</label><select id="reviewWorkDone" name="workDone" required><option value="">Select a service...</option>' +
    '<option>Video Editing</option><option>Web Development</option><option>App Development</option><option>Software Development</option><option>Digital Marketing</option><option value="UI/UX Design">UI/UX Design</option><option>Hosting &amp; Maintenance</option>' +
    '<optgroup label="Products">' +
    [
      "School Management System",
      "Counter Billing Software",
      "FMCG Retail and Wholesale Software",
      "Library Management Software",
      "Transport Management Software",
      "Lead Generation Software",
      "Hotel Management Software",
      "GST Billing Software",
      "Attendance &amp; Payroll Software",
      "Academy Management Software",
      "Gym Management Software",
      "Clinic Management Software",
    ]
      .map((p) => "<option>" + p + "</option>")
      .join("") +
    "</optgroup><option>Other</option></select></div></div>" +
    '<div class="form-group"><label>Your Rating *</label><div class="modal-stars" id="modalStars">' +
    stars +
    '</div><input type="hidden" id="reviewRating" name="rating" /></div>' +
    '<div class="form-group"><label for="reviewMessage">Your Testimonial *</label><textarea id="reviewMessage" name="message" required rows="5" placeholder="Tell us about your experience working with Pixelate Nest..."></textarea></div>' +
    '<div class="form-actions"><button type="button" class="btn-secondary" id="cancelReview">Cancel</button><button type="submit" class="btn-primary" id="submitReview">Submit Review</button></div>' +
    '<div class="form-message" id="formMessage"></div></form></div></div>';

  function ensureModal() {
    if (!document.getElementById("footer-review-stars")) return;
    if (!document.getElementById("pn-review-style")) {
      const st = document.createElement("style");
      st.id = "pn-review-style";
      st.textContent = CSS;
      document.head.appendChild(st);
    }
    const existing = document.getElementById("reviewModal");
    if (!existing) {
      document.body.insertAdjacentHTML("beforeend", HTML);
    } else if (existing.parentNode !== document.body) {
      document.body.appendChild(existing); // static markup inside a section gets trapped under the navbar
    }
  }

  function boot() {
    ensureModal();
    if (window.PNPhoto) window.PNPhoto.field();

    const reviewModal = document.getElementById("reviewModal");
    const closeModalBtn = document.getElementById("closeModal");
    const cancelReviewBtn = document.getElementById("cancelReview");
    const reviewForm = document.getElementById("reviewForm");
    const footerStars = document.getElementById("footer-review-stars");
    const modalStars = document.querySelectorAll(".modal-star");
    const reviewRatingInput = document.getElementById("reviewRating");
    const formMessage = document.getElementById("formMessage");

    if (!reviewModal || !footerStars) return;

    let selectedRating = 0;

    if (footerStars) {
      footerStars.addEventListener("click", (e) => {
        if (e.target.classList.contains("star")) {
          openModal();
        }
      });

      const footerStarElements = footerStars.querySelectorAll(".star");
      footerStarElements.forEach((star) => {
        star.addEventListener("mouseenter", function () {
          const hoverValue = this.getAttribute("data-value");
          updateFooterStarDisplay(hoverValue);
        });

        star.addEventListener("click", function () {
          openModal();
        });
      });

      footerStars.addEventListener("mouseleave", () => {
        updateFooterStarDisplay(5);
      });
      updateFooterStarDisplay(5);
    }

    if (modalStars.length) {
      modalStars.forEach((star) => {
        star.addEventListener("click", function () {
          selectedRating = parseInt(this.getAttribute("data-rating"), 10);
          reviewRatingInput.value = selectedRating;
          updateModalStarDisplay();
        });

        star.addEventListener("mouseenter", function () {
          const hoverValue = parseInt(this.getAttribute("data-rating"), 10);
          updateModalStarPreview(hoverValue);
        });
      });

      document
        .getElementById("modalStars")
        .addEventListener("mouseleave", () => {
          updateModalStarDisplay();
        });
    }

    function openModal() {
      if (reviewModal) {
        reviewModal.classList.add("active");
        reviewModal.setAttribute("aria-hidden", "false");
        document.body.style.overflow = "hidden";

        const firstInput = reviewForm.querySelector("input");
        if (firstInput) firstInput.focus();
      }
    }

    function showThanks() {
      const box = reviewModal.querySelector(".review-modal-content");
      box
        .querySelectorAll(":scope > :not(.modal-close)")
        .forEach((el) => (el.style.display = "none"));
      const t = document.createElement("div");
      t.className = "pn-thanks";
      t.innerHTML =
        '<div class="pn-thanks-icon">&#10003;</div><h3>Thank you for your feedback!</h3>' +
        "<p>Your review will appear on our website once our team approves it.</p>" +
        '<button type="button" class="btn-primary">Close</button>';
      t.querySelector("button").addEventListener("click", closeModal);
      box.appendChild(t);
    }

    function closeModal() {
      const t = reviewModal && reviewModal.querySelector(".pn-thanks");
      if (t) {
        t.remove();
        reviewModal
          .querySelectorAll(".review-modal-content > :not(.modal-close)")
          .forEach((el) => (el.style.display = ""));
        if (formMessage) formMessage.className = "form-message";
      }
      if (reviewModal) {
        reviewModal.classList.remove("active");
        reviewModal.setAttribute("aria-hidden", "true");
        document.body.style.overflow = "";
      }
    }

    function updateFooterStarDisplay(rating) {
      const stars = footerStars.querySelectorAll(".star");
      stars.forEach((star) => {
        const value = parseInt(star.getAttribute("data-value"), 10);
        star.style.color = value <= rating ? "#fbbf24" : "#d1d5db";
      });
    }

    function updateModalStarDisplay() {
      if (!modalStars.length) return;
      modalStars.forEach((star) => {
        const rating = parseInt(star.getAttribute("data-rating"), 10);
        if (rating <= selectedRating) {
          star.style.fill = "#FFD700";
          star.style.stroke = "#FFD700";
        } else {
          star.style.fill = "none";
          star.style.stroke = "#FFD700";
        }
      });
    }

    function updateModalStarPreview(hoverValue) {
      if (!modalStars.length) return;
      modalStars.forEach((star) => {
        const rating = parseInt(star.getAttribute("data-rating"), 10);
        if (rating <= hoverValue) {
          star.style.fill = "#FFD700";
          star.style.stroke = "#FFD700";
          star.style.opacity = "1";
        } else {
          star.style.fill = "none";
          star.style.stroke = "#FFD700";
          star.style.opacity = "0.5";
        }
      });
    }

    if (closeModalBtn) {
      closeModalBtn.addEventListener("click", closeModal);
    }

    if (cancelReviewBtn) {
      cancelReviewBtn.addEventListener("click", closeModal);
    }

    if (reviewModal) {
      reviewModal.addEventListener("click", (e) => {
        if (e.target === reviewModal) {
          closeModal();
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (
        e.key === "Escape" &&
        reviewModal &&
        reviewModal.classList.contains("active")
      ) {
        closeModal();
      }
    });

    if (reviewForm) {
      reviewForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (!selectedRating) {
          alert("Please select a rating");
          return;
        }

        const formData = {
          name: document.getElementById("reviewName").value,
          email: document.getElementById("reviewEmail").value,
          brand: document.getElementById("reviewBrand").value,
          workDone: document.getElementById("reviewWorkDone").value,
          rating: selectedRating,
          message: document.getElementById("reviewMessage").value,
          photo: (window.PNPhoto && window.PNPhoto.get()) || undefined,
          timestamp: new Date().toISOString(),
        };

        const submitBtn = document.getElementById("submitReview");
        if (submitBtn)
          ((submitBtn.disabled = true),
            (submitBtn.textContent = "Submitting..."));
        try {
          const API_BASE =
            window.DASHBOARD_API_BASE && window.DASHBOARD_API_BASE.trim()
              ? window.DASHBOARD_API_BASE.replace(/\/$/, "")
              : "https://backend.pixelatenest.com";

          const response = await fetch((API_BASE || "") + "/api/reviews", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formData),
          });

          if (response.ok) {
            reviewForm.reset();
            if (window.PNPhoto) window.PNPhoto.clear();
            selectedRating = 0;
            updateModalStarDisplay();
            showThanks();
          } else {
            showMessage("Error submitting review. Please try again.", "error");
          }
        } catch (err) {
          showMessage(
            "Could not reach the server. Please check your connection and try again.",
            "error",
          );
        } finally {
          if (submitBtn)
            ((submitBtn.disabled = false),
              (submitBtn.textContent = "Submit Review"));
        }
      });
    }

    function showMessage(message, type) {
      if (formMessage) {
        formMessage.textContent = message;
        formMessage.className = "form-message " + type;
        formMessage.style.display = "";
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
