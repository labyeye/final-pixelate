!(function () {
  "use strict";

  function initializeContactButtons() {
    if (document.querySelector(".quick-contact-stack")) return;

    const styleEl = document.createElement("style");
    styleEl.textContent = `
      .quick-contact-stack {
        position: fixed;
        right: 18px;
        bottom: 24px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        z-index: 9998;
      }

      .quick-contact-btn {
        width: 42px;
        height: 42px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        color: #fff;
        font-size: 20px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        flex-shrink: 0;
      }

      .quick-contact-btn svg { width: 22px; height: 22px; fill: #fff; }

      .quick-contact-btn:hover {
        transform: translateY(-2px) scale(1.04);
        box-shadow: 0 10px 22px rgba(0, 0, 0, 0.28);
      }

      .quick-contact-whatsapp {
        background: #22c55e;
      }

      .quick-contact-call {
        background: #0f4ea8;
      }

      .quick-contact-instagram { background: radial-gradient(circle at 30% 107%, #fdf497 0%, #fd5949 45%, #d6249f 60%, #285aeb 90%); }
      .quick-contact-linkedin { background: #0a66c2; }
      .quick-contact-youtube { background: #ff0000; }
      .quick-contact-facebook { background: #1877f2; }
      .quick-contact-btn svg { width: 20px; height: 20px; }

      .quick-contact-upi {
        background: #f97316;
      }

      @media (max-width: 480px) {
        .quick-contact-stack {
          right: 12px;
          bottom: 16px;
          gap: 6px;
        }

        .quick-contact-btn {
          width: 38px;
          height: 38px;
          font-size: 18px;
        }
      }
    `;
    document.head.appendChild(styleEl);

    const container = document.createElement("div");
    container.className = "quick-contact-stack";
    container.setAttribute("aria-label", "Quick Contact Buttons");
    container.innerHTML = `
      <a
        class="quick-contact-btn quick-contact-whatsapp"
        href="https://wa.me/918406912345"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        title="WhatsApp"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.2.6 4.4 1.7 6.3L3 29l7.3-1.9c1.8 1 3.8 1.5 5.8 1.5 7 0 12.7-5.6 12.7-12.6S23 3 16 3zm0 23.1c-1.9 0-3.7-.5-5.3-1.4l-.4-.2-4.3 1.1 1.2-4.2-.3-.4a10.4 10.4 0 0 1-1.6-5.5C5.3 9.8 10.1 5.1 16 5.1s10.6 4.7 10.6 10.5S21.9 26.1 16 26.1zm5.8-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.7 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.7-.4z"/></svg>
      </a>
      <a
        class="quick-contact-btn quick-contact-call"
        href="tel:+918406912345"
        aria-label="Call Us"
        title="Call"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z"/></svg>
      </a>
      

      <a class="quick-contact-btn quick-contact-instagram" href="https://www.instagram.com/pixelate.nest/" target="_blank" rel="noopener noreferrer" aria-label="Instagram" title="Instagram">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.7a5.1 5.1 0 1 0 0 10.2 5.1 5.1 0 0 0 0-10.2zm0 8.4a3.3 3.3 0 1 1 0-6.6 3.3 3.3 0 0 1 0 6.6zm5.3-9.8a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"/></svg>
      </a>
      <a class="quick-contact-btn quick-contact-linkedin" href="https://www.linkedin.com/company/pixelate-nest/?viewAsMember=true" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" title="LinkedIn">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM9 9h3.8v1.7h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.7 4.8 6.1V21h-4v-5.5c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V21H9z"/></svg>
      </a>
      <a class="quick-contact-btn quick-contact-youtube" href="https://www.youtube.com/@nestpixelate" target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6z"/></svg>
      </a>
      <a class="quick-contact-btn quick-contact-facebook" href="https://www.facebook.com/p/Kalahanu-Tech-Studios-LLP-61587634310440/" target="_blank" rel="noopener noreferrer" aria-label="Facebook" title="Facebook">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8.5V6.6c0-.9.2-1.4 1.6-1.4H17V2.1C16.7 2.1 15.7 2 14.6 2 12.1 2 10.5 3.5 10.5 6.2v2.3H8v3.3h2.5V22H14V11.8h2.8l.4-3.3z"/></svg>
      </a>
    `;

    document.body.appendChild(container);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeContactButtons);
  } else {
    initializeContactButtons();
  }

  setTimeout(initializeContactButtons, 500);
})();
