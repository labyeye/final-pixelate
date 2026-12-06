// ponytail: copy of the reviews block in main.js, for pages that load product-main.js instead
(function () {
  const e = "https://backend.pixelatenest.com/api/reviews";
  let t,
    n = 0,
    o = [],
    a = 0;
  async function s() {
    // cards + carousel live in review-modal.js (PNTestimonials); this file only keeps its modal wiring
    if (document.readyState !== "complete")
      await new Promise((r) => addEventListener("load", r, { once: true }));
    if (window.PNTestimonials) return window.PNTestimonials.load();
    try {
      // data-review-filter="A|B" on the section shows only reviews whose workDone matches
      const f = (
        document.querySelector("[data-review-filter]")?.dataset.reviewFilter ||
        ""
      )
        .toLowerCase()
        .split("|")
        .filter(Boolean);
      const t = await fetch(`${e}?approved=true&limit=${f.length ? 500 : 50}`);
      if (!t.ok) throw new Error("Failed to fetch testimonials");
      const n = await t.json();
      ((o = n.filter(
        (e) =>
          !0 === e.approved &&
          (!f.length || f.includes(String(e.workDone || "").toLowerCase())),
      )),
        0 === o.length
          ? (function () {
              const e = document.getElementById("testimonialsTrack");
              if (!e) return;
              e.innerHTML =
                '\n      <div class="testimonial-card">\n        <div class="no-reviews-message">\n          <p class="testimonial-message">No reviews yet. Be the first to share your experience!</p>\n        </div>\n      </div>\n    ';
            })()
          : (!(function () {
              const e = document.getElementById("testimonialsTrack");
              if (!e || 0 === o.length) return;
              ((e.innerHTML = o
                .map(
                  (e, t) =>
                    `\n      <div class="testimonial-card" data-index="${t}">\n        <div class="testimonial-stars">\n          ${(function (
                      e,
                    ) {
                      let t = "";
                      for (let n = 1; n <= 5; n++)
                        t += `\n      <svg class="testimonial-star ${n <= e ? "filled" : ""}" \n           width="20" height="20" \n           viewBox="0 0 24 24" \n           fill="${n <= e ? "var(--secondary-900)" : "none"}" \n           xmlns="http:\n        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" \n              stroke="var(--secondary-900)" \n              stroke-width="1.5" \n              stroke-linecap="round" \n              stroke-linejoin="round"/>\n      </svg>\n    `;
                      return t;
                    })(
                      e.rating,
                    )}\n        </div>\n        <p class="testimonial-message">"${r(e.message)}"</p>\n        <div class="testimonial-author">\n          <div class="author-info">\n            <h4 class="author-name">${r(e.name)}</h4>\n            <p class="author-brand">${r(e.brand)}</p>\n            <span class="service-badge">${r(e.workDone)}</span>\n          </div>\n        </div>\n      </div>\n    `,
                )
                .join("")),
                l());
            })(),
            i(),
            d()));
    } catch (e) {
      !(function () {
        const e = document.getElementById("testimonialsTrack");
        if (!e) return;
        e.innerHTML =
          '\n      <div class="testimonial-card">\n        <div class="error-message">\n          <p class="testimonial-message">Unable to load reviews at the moment. Please try again later.</p>\n        </div>\n      </div>\n    ';
      })();
    }
  }
  function r(e) {
    const t = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return e.replace(/[&<>"']/g, (e) => t[e]);
  }
  function c() {
    const e = window.innerWidth;
    return e <= 640 ? 1 : e <= 1024 ? 2 : 3;
  }
  function i() {
    const e = document.getElementById("carouselIndicators");
    if (!e || 0 === o.length) return;
    const t = c(),
      a = Math.max(1, Math.ceil(o.length / t));
    ((e.innerHTML = Array.from(
      { length: a },
      (e, o) =>
        `\n      <span class="indicator ${o === Math.floor(n / t) ? "active" : ""}" data-page="${o}"></span>\n    `,
    ).join("")),
      e.querySelectorAll(".indicator").forEach((e, o) => {
        e.addEventListener("click", () => {
          ((n = o * t), l(), i());
        });
      }));
  }
  function l() {
    const e = document.getElementById("testimonialsTrack");
    if (!e) return;
    const t = c(),
      a = e.querySelectorAll(".testimonial-card");
    if (!a.length) return;
    const s = a[0].getBoundingClientRect(),
      r = window.getComputedStyle(e),
      i = r.gap ? parseFloat(r.gap) : 16,
      l = s.width + i,
      d = Math.max(0, o.length - t);
    n > d && (n = d);
    const u = n * l;
    e.style.transform = `translateX(${-u}px)`;
  }
  function d() {
    u();
    const e = c();
    o.length > e &&
      (t = setInterval(() => {
        (n < o.length - e ? n++ : (n = 0), l(), i());
      }, 5e3));
  }
  function u() {
    t && (clearInterval(t), (t = null));
  }
  (document.querySelector(".prev-btn")?.addEventListener("click", () => {
    (u(), (n = n > 0 ? Math.max(0, n - 1) : 0), l(), i(), d());
  }),
    document.querySelector(".next-btn")?.addEventListener("click", () => {
      u();
      const e = c();
      ((n = n < o.length - e ? Math.min(o.length - e, n + 1) : 0),
        l(),
        i(),
        d());
    }),
    window.addEventListener("resize", () => {
      const e = c();
      (n > Math.max(0, o.length - e) && (n = Math.max(0, o.length - e)),
        l(),
        i());
    }),
    (function () {
      const e = document.getElementById("testimonialsTrack");
      if (!e) return;
      let t = 0,
        a = !1;
      (e.addEventListener(
        "touchstart",
        (e) => {
          e.touches &&
            e.touches.length &&
            ((t = e.touches[0].clientX), (a = !1), u());
        },
        { passive: !0 },
      ),
        e.addEventListener(
          "touchmove",
          (e) => {
            if (!e.touches || !e.touches.length) return;
            const n = e.touches[0].clientX - t;
            Math.abs(n) > 10 && (a = !0);
          },
          { passive: !0 },
        ),
        e.addEventListener("touchend", (e) => {
          if (!a) return void d();
          const s =
              (e.changedTouches && e.changedTouches[0]
                ? e.changedTouches[0].clientX
                : 0) - t,
            r = c();
          (s > 50
            ? (n = Math.max(0, n - 1))
            : s < -50 &&
              (n = n < o.length - r ? Math.min(o.length - r, n + 1) : 0),
            l(),
            i(),
            d());
        }));
    })());
  const m = document.querySelector(".testimonials-carousel-wrap");
  (m?.addEventListener("mouseenter", u), m?.addEventListener("mouseleave", d));
  const h = document.getElementById("reviewModal"),
    f = document.getElementById("closeModal"),
    p = document.getElementById("cancelReview"),
    g = document.getElementById("reviewForm"),
    y = document.getElementById("footerStars"),
    v = document.getElementById("modalStars"),
    w = document.getElementById("formMessage");
  function E() {
    ((h.style.display = "none"),
      (document.body.style.overflow = "auto"),
      g.reset(),
      (a = 0),
      b(0),
      (w.textContent = ""),
      (w.className = "form-message"));
  }
  function b(e, t = !1) {
    v?.querySelectorAll(".modal-star").forEach((t, n) => {
      const o = n + 1,
        a = t.querySelector("path");
      o <= e
        ? a.setAttribute("fill", "#FFD700")
        : a.setAttribute("fill", "none");
    });
  }
  function L(e, t) {
    ((w.textContent = e), (w.className = `form-message ${t}`));
  }
  (y?.addEventListener("click", () => {
    ((h.style.display = "flex"), (document.body.style.overflow = "hidden"));
  }),
    f?.addEventListener("click", E),
    p?.addEventListener("click", E),
    h?.addEventListener("click", (e) => {
      e.target === h && E();
    }),
    v?.querySelectorAll(".modal-star").forEach((e) => {
      (e.addEventListener("click", function () {
        ((a = parseInt(this.dataset.rating)),
          (document.getElementById("reviewRating").value = a),
          b(a));
      }),
        e.addEventListener("mouseenter", function () {
          b(parseInt(this.dataset.rating), !0);
        }));
    }),
    v?.addEventListener("mouseleave", () => {
      b(a);
    }),
    g?.addEventListener("submit", async (t) => {
      if ((t.preventDefault(), 0 === a))
        return void L("Please select a rating", "error");
      const n = document.getElementById("submitReview"),
        o = n?.textContent,
        r = {
          name: document.getElementById("reviewName").value.trim(),
          email: document.getElementById("reviewEmail").value.trim(),
          brand: document.getElementById("reviewBrand").value.trim(),
          workDone: document.getElementById("reviewWorkDone").value,
          rating: a,
          message: document.getElementById("reviewMessage").value.trim(),
        };
      if (r.name && r.email && r.brand && r.workDone && r.message) {
        n && ((n.disabled = !0), (n.textContent = "Submitting..."));
        try {
          const t = await fetch(e, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(r),
          });
          if (!t.ok) {
            const e = await t.json().catch(() => ({}));
            throw new Error(e.error || "Failed to submit review");
          }
          await t.json();
          (L(
            "Thank you for your review! It will be published after our team approves it.",
            "success",
          ),
            setTimeout(() => {
              s();
            }, 1e3),
            setTimeout(() => {
              E();
            }, 3e3));
        } catch (e) {
          L(
            e.message || "Failed to submit review. Please try again later.",
            "error",
          );
        } finally {
          n && ((n.disabled = !1), (n.textContent = o || "Submit Review"));
        }
      } else L("Please fill in all required fields", "error");
    }),
    s());
})();
