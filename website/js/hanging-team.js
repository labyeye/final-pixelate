(() => {
  const API_URL = "https://backend.pixelatenest.com/api/public/about-team";
  const MAX_HOME_CARDS = 4;

  // Per-card hanging choreography: tilt angle, cord length, sway timing
  const HANG_PRESETS = [
    { tilt: -3.2, cord: 44, swayAmp: 1.15, swayDur: 5.4, swayDelay: -0.4 },
    { tilt: 2.2, cord: 68, swayAmp: 1.3, swayDur: 6.1, swayDelay: -2.1 },
    { tilt: -1.8, cord: 46, swayAmp: 1.05, swayDur: 5.7, swayDelay: -1.3 },
    { tilt: 3.1, cord: 62, swayAmp: 1.25, swayDur: 6.3, swayDelay: -3.0 },
  ];

  const escapeHtml = (value) =>
    String(value || "").replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

  const resolvePhotoUrl = (value) => {
    const url = typeof value === "string" ? value.trim() : "";
    if (/^https?:\/\//i.test(url)) return url;
    if (url.startsWith("/")) return `https://backend.pixelatenest.com${url}`;
    return url
      ? new URL(url.replace(/^\.?\//, ""), "https://www.pixelatenest.com/").href
      : "";
  };

  const formatNum = (index) => String(index + 1).padStart(2, "0");

  const getInitials = (name) => {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "P";
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (
      parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  };

  const buildTagline = (member) => {
    if (member.bio && String(member.bio).trim())
      return String(member.bio).trim();
    const role = (member.designation || "specialist").trim();
    const dept = (member.department || "Pixelate Nest").trim();
    return `Driving ${dept.toLowerCase()} craft as ${role.toLowerCase()} — building thoughtful work that ships.`;
  };

  const safeHref = (url) => {
    const trimmed = typeof url === "string" ? url.trim() : "";
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (trimmed.startsWith("/") || trimmed.startsWith("./")) return trimmed;
    return "";
  };

  const buildCardMarkup = (member, index) => {
    const preset = HANG_PRESETS[index % HANG_PRESETS.length];
    const toneClass = `ht-tone-${index % 4}`;
    const num = formatNum(index);

    const name = escapeHtml(member.name || "Team Member");
    const role = escapeHtml(
      member.designation || member.department || "Team Member",
    );
    const deptRaw = member.department || "Pixelate Nest";
    const dept = escapeHtml(deptRaw);
    const initials = escapeHtml(getInitials(member.name));
    const imageUrl = resolvePhotoUrl(member.imageUrl);
    const tagline = escapeHtml(buildTagline(member));

    const photoFront = imageUrl
      ? `<img src="${escapeHtml(imageUrl)}" alt="${name}" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="ht-avatar-fallback" hidden aria-hidden="true">${initials}</span>`
      : `<span class="ht-avatar-fallback" aria-hidden="true">${initials}</span>`;

    const photoBack = imageUrl
      ? `<img src="${escapeHtml(imageUrl)}" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden aria-hidden="true">${initials}</span>`
      : `<span aria-hidden="true">${initials}</span>`;

    const links = [];
    const linkedin = safeHref(member.socialLinks?.linkedin);
    const instagram = safeHref(member.socialLinks?.instagram);
    const facebook = safeHref(member.socialLinks?.facebook);
    if (linkedin) {
      links.push({ label: "LinkedIn", href: linkedin });
    }
    if (instagram) {
      links.push({ label: "Instagram", href: instagram });
    }
    if (facebook) {
      links.push({ label: "Facebook", href: facebook });
    }

    const socialSection = links.length
      ? links
          .map(
            (link) =>
              `<a class="ht-social-item" href="${escapeHtml(link.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)} <span aria-hidden="true">&nearr;</span></a>`,
          )
          .join("")
      : `<a class="ht-social-item" href="./pages/about.html">Meet full team <span aria-hidden="true">&nearr;</span></a>
         <a class="ht-social-item" href="./pages/contact.html">Start a project <span aria-hidden="true">&nearr;</span></a>`;

    const primaryHref = links[0]?.href || "./pages/team-leadership.html";
    const primaryAttrs = links[0]
      ? ' target="_blank" rel="noopener noreferrer"'
      : "";

    const styleVars = [
      `--ht-cord:${preset.cord}px`,
      `--ht-tilt:${preset.tilt}deg`,
      `--ht-sway-amp:${preset.swayAmp}deg`,
      `--ht-sway-dur:${preset.swayDur}s`,
      `--ht-sway-delay:${preset.swayDelay}s`,
    ].join(";");

    return `
      <div class="ht-slot ${toneClass}" role="button" tabindex="0" aria-pressed="false" aria-label="${name}, ${role}. Hover or tap to flip card." style="${styleVars}">
        <div class="ht-pivot">
          <span class="ht-string" aria-hidden="true"></span>
          <span class="ht-clip" aria-hidden="true">
            <span class="ht-clip-ring"></span>
            <span class="ht-clip-body"></span>
          </span>
          <div class="ht-card-inner">
            <article class="ht-face ht-face-front">
              <div class="ht-front-meta">
                <span class="ht-front-dept">TEAM &middot; ${dept}</span>
                <span class="ht-front-num">#${num}</span>
              </div>
              <div class="ht-photo-frame">${photoFront}</div>
              <div class="ht-front-info">
                <h3 class="ht-front-name">${name}</h3>
                <p class="ht-front-role">${role}</p>
              </div>
              <div class="ht-front-footer">
                <span>Hover to flip</span>
                <span class="ht-front-action-dot" aria-hidden="true">&nearr;</span>
              </div>
            </article>

            <article class="ht-face ht-face-back">
              <div class="ht-back-top">
                <span>PROFILE / ${num}</span>
                <span aria-hidden="true">&#10022;</span>
              </div>
              <div class="ht-back-profile">
                <div class="ht-back-avatar">${photoBack}</div>
                <div class="ht-back-identity">
                  <h3 class="ht-back-name">${name}</h3>
                  <p class="ht-back-role">${role}</p>
                </div>
              </div>
              <span class="ht-back-loc"><span class="ht-back-loc-dot" aria-hidden="true"></span>${dept} &middot; Pixelate Nest</span>
              <p class="ht-back-bio">${tagline}</p>
              <div class="ht-back-links">
                <span class="ht-back-label">${links.length ? "Connect" : "Explore"}</span>
                <div class="ht-social-list">${socialSection}</div>
              </div>
              <div class="ht-back-bottom">
                <div class="ht-back-cta">
                  <small>Let's connect</small>
                  <a href="${escapeHtml(primaryHref)}"${primaryAttrs}>pixelatenest.com</a>
                </div>
                <a class="ht-holo-badge" href="${escapeHtml(primaryHref)}"${primaryAttrs} aria-label="View profile for ${name}">PN &nearr;</a>
              </div>
            </article>
          </div>
        </div>
      </div>
    `;
  };

  const drawRopeAndAlign = (stage) => {
    const svg = stage.querySelector(".ht-rope-svg");
    const row = stage.querySelector(".ht-cards-row");
    if (!svg || !row) return;

    const slots = Array.from(row.querySelectorAll(".ht-slot"));
    if (!slots.length) return;

    // On mobile/tablet stacked layout, CSS renders horizontal rails
    if (window.matchMedia("(max-width: 820px)").matches) {
      svg.innerHTML = "";
      slots.forEach((slot) => {
        slot.style.setProperty("--ht-rope-offset", "0px");
      });
      return;
    }

    const stageRect = stage.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const width = stageRect.width;
    if (width <= 0) return;

    const startX = Math.max(8, stageRect.width * 0.03);
    const endX = width - startX;
    const midX = (startX + endX) / 2;

    // Gentle catenary curve: outer ends slightly higher, center dips smoothly
    const startY = 18;
    const sagControlY = 74;
    const ropeHeight = 120;

    svg.setAttribute("viewBox", `0 0 ${width} ${ropeHeight}`);
    svg.style.height = `${ropeHeight}px`;

    // Helper: Y coordinate along quadratic Bezier at horizontal position X
    // Since cx === (startX + endX) / 2, x(t) is strictly linear in t!
    const rowStyle = window.getComputedStyle(row);
    const rowContentTop =
      rowRect.top - stageRect.top + (parseFloat(rowStyle.paddingTop) || 0);
    const anchors = [];

    slots.forEach((slot) => {
      const slotRect = slot.getBoundingClientRect();
      const centerX = slotRect.left - stageRect.left + slotRect.width / 2;
      const t = Math.min(1, Math.max(0, (centerX - startX) / (endX - startX)));
      const oneMinusT = 1 - t;
      const ropeY =
        oneMinusT * oneMinusT * startY +
        2 * oneMinusT * t * sagControlY +
        t * t * startY;

      // Push slot's pivot down by (ropeY - rowContentTop) so its string starts ON the rope
      const offset = Math.max(0, ropeY - rowContentTop);
      slot.style.setProperty("--ht-rope-offset", `${offset.toFixed(1)}px`);
      anchors.push({ x: centerX, y: ropeY });
    });

    const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${midX.toFixed(1)} ${sagControlY.toFixed(1)} ${endX.toFixed(1)} ${startY.toFixed(1)}`;
    const dotsMarkup = anchors
      .map(
        (pt) =>
          `<circle class="ht-anchor-dot" cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.5"></circle>`,
      )
      .join("");

    svg.innerHTML = `
      <path class="ht-rope-shadow" d="${d}"></path>
      <path class="ht-rope-line" d="${d}"></path>
      ${dotsMarkup}
    `;
  };

  const bindCardInteractions = (stage) => {
    const slots = Array.from(stage.querySelectorAll(".ht-slot"));

    slots.forEach((slot) => {
      // Dynamic pointer-tracking holographic sheen on the back face
      slot.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const card = slot.querySelector(".ht-card-inner");
        if (!card) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        // Mirror X because back face is rotated 180deg along Y
        const rawX = ((event.clientX - rect.left) / rect.width) * 100;
        const x = Math.min(100, Math.max(0, 100 - rawX));
        const y = Math.min(
          100,
          Math.max(0, ((event.clientY - rect.top) / rect.height) * 100),
        );
        slot.style.setProperty("--ht-mx", `${x.toFixed(1)}%`);
        slot.style.setProperty("--ht-my", `${y.toFixed(1)}%`);
      });

      // Click / tap toggle (primarily for touch screens; ignore inner links)
      slot.addEventListener("click", (event) => {
        if (event.target.closest("a")) return;
        const canHover = window.matchMedia(
          "(hover: hover) and (pointer: fine)",
        ).matches;
        if (canHover) return;
        const flipped = slot.classList.toggle("is-flipped");
        slot.setAttribute("aria-pressed", String(flipped));
      });

      // Keyboard flip support
      slot.addEventListener("keydown", (event) => {
        if (event.target.closest("a")) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          const flipped = slot.classList.toggle("is-flipped");
          slot.setAttribute("aria-pressed", String(flipped));
        } else if (event.key === "Escape") {
          slot.classList.remove("is-flipped");
          slot.setAttribute("aria-pressed", "false");
        }
      });
    });
  };

  let outsideClickBound = false;
  const bindOutsideClick = (stage) => {
    if (outsideClickBound) return;
    outsideClickBound = true;
    document.addEventListener("click", (event) => {
      if (stage.contains(event.target)) return;
      stage.querySelectorAll(".ht-slot.is-flipped").forEach((slot) => {
        slot.classList.remove("is-flipped");
        slot.setAttribute("aria-pressed", "false");
      });
    });
  };

  const init = () => {
    const stage = document.getElementById("ht-stage");
    const row = document.getElementById("home-team-grid");
    const countEl = document.getElementById("ht-count-label");
    if (!stage || !row) return;

    const scheduleAlign = () =>
      window.requestAnimationFrame(() => drawRopeAndAlign(stage));

    // Align & bind fallback cards immediately so the rope looks great right away
    bindOutsideClick(stage);
    bindCardInteractions(stage);
    scheduleAlign();

    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(scheduleAlign);
      ro.observe(stage);
    }
    window.addEventListener("resize", scheduleAlign, { passive: true });
    window.addEventListener("load", scheduleAlign, { once: true });

    fetch(API_URL)
      .then((response) => {
        if (!response.ok) throw new Error("Team request failed");
        return response.json();
      })
      .then((members) => {
        if (!Array.isArray(members) || !members.length) return;
        const shown = members.slice(0, MAX_HOME_CARDS);
        row.innerHTML = shown.map(buildCardMarkup).join("");
        if (countEl) {
          const total = String(members.length).padStart(2, "0");
          countEl.textContent = `${total} ${members.length === 1 ? "Person" : "People"}, One Team`;
        }
        bindCardInteractions(stage);
        scheduleAlign();
      })
      .catch((error) => {
        console.error("Unable to load homepage team:", error);
      });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
