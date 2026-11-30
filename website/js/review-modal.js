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
