(function () {
  function truncateText(t, n) {
    if (!t) return "";
    return t.length > n ? t.slice(0, n).trim() + "…" : t;
  }

  function renderGallery(items, grid, service, detailsUrl, placeholderUrl) {
    grid.innerHTML = "";

    const filtered = (items || []).filter((i) => i.showOn === service);

    if (filtered.length === 0) {
      grid.innerHTML =
        '<p class="p-text-01 text-white-60">No projects to show right now. Check back later.</p>';
      return;
    }

    for (const it of filtered) {
      const card = document.createElement("div");
      card.className = "portfolio-card w-inline-block";

      const imgWrap = document.createElement("div");
      imgWrap.className = "portfolio-image-wrapper";

      const img = document.createElement("img");
      img.className = "portfolio-image";
      img.alt = it.title || "Project";
      img.src =
        it.thumbnailBase64 || it.thumbnail || it.url || placeholderUrl;
      img.loading = "lazy";
      imgWrap.appendChild(img);

      const overlay = document.createElement("div");
      overlay.className = "portfolio-overlay";

      const h4 = document.createElement("h4");
      h4.className = "portfolio-title";
      h4.innerText = it.title || "Untitled";

      const desc = document.createElement("p");
      desc.className = "portfolio-desc";
      const fullDesc = (
        it.description ||
        it.summary ||
        it.excerpt ||
        ""
      ).trim();
      const MAX_DESC = 240;
      desc.innerText = truncateText(fullDesc, MAX_DESC);
      if (fullDesc && fullDesc.length > MAX_DESC) desc.title = fullDesc;

      const tagsDiv = document.createElement("div");
      tagsDiv.className = "portfolio-tags";
      (typeof it.tech === "string" ? it.tech : "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 5)
        .forEach((t) => {
          const s = document.createElement("span");
          s.className = "tag";
          s.innerText = t;
          tagsDiv.appendChild(s);
        });

      const stars = document.createElement("div");
      stars.className = "stars";
      const rating = Math.max(0, Math.min(5, Number(it.rating || 0)));
      for (let si = 1; si <= 5; si++) {
        const sp = document.createElement("span");
        sp.className = "star" + (si <= rating ? " filled" : "");
        sp.innerHTML = "&#9733;";
        stars.appendChild(sp);
      }

      overlay.appendChild(h4);
      overlay.appendChild(stars);
      overlay.appendChild(tagsDiv);
      overlay.appendChild(desc);

      const visitBtn = document.createElement("button");
      visitBtn.className = "visit-button";
      visitBtn.innerText = "Visit Website";
      if (it.link) {
        visitBtn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          try {
            window.open(it.link, "_blank", "noopener");
          } catch (err) {
            window.location.href = it.link;
          }
        });
      } else {
        visitBtn.disabled = true;
      }

      const detailsBtn = document.createElement("button");
      detailsBtn.className = "details-button";
      detailsBtn.innerText = "View Details";
      detailsBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        try {
          localStorage.setItem("pn_portfolio_item", JSON.stringify(it));
        } catch (err) {}
        window.location.href = detailsUrl;
      });

      const buttonsContainer = document.createElement("div");
      buttonsContainer.className = "portfolio-buttons-container";
      buttonsContainer.appendChild(visitBtn);
      buttonsContainer.appendChild(detailsBtn);
      overlay.appendChild(buttonsContainer);

      card.appendChild(imgWrap);
      card.appendChild(overlay);
      grid.appendChild(card);
    }
  }

  async function loadGallery(grid) {
    const service = grid.dataset.service || "web-development";
    const detailsUrl =
      grid.dataset.detailsUrl || "/pages/portfolio-details.html";
    const placeholderUrl =
      grid.dataset.placeholderUrl ||
      "https://www.pixelatenest.com/assets/placeholder.png";

    grid.innerHTML = `
      <div class="pn-grid-loader">
        <div class="pn-grid-loader-wrap">
          <div class="pn-grid-loader-ring">
            <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
              <circle class="pn-grid-loader-track" cx="60" cy="60" r="54"/>
              <circle class="pn-grid-loader-arc" cx="60" cy="60" r="54"/>
            </svg>
            <img
              src="https://www.pixelatenest.com/assets/images/logos/Logo_Color.webp"
              alt="Loading"
              class="pn-grid-loader-logo"
            />
          </div>
          <span class="pn-loading-text">Loading</span>
        </div>
      </div>`;

    try {
      const ctl = new AbortController();
      const tm = setTimeout(() => ctl.abort(), 8000);
      const res = await fetch(
        "https://backend.pixelatenest.com/api/work-gallery",
        { cache: "no-cache", signal: ctl.signal },
      ).finally(() => clearTimeout(tm));

      if (!res.ok) throw new Error("Failed to fetch gallery");

      const items = await res.json();
      renderGallery(items, grid, service, detailsUrl, placeholderUrl);
    } catch (e) {
      grid.innerHTML =
        '<p class="p-text-01 text-white-60">Failed to load projects. Please try again later.</p>';
    }
  }

  function init() {
    const grid = document.getElementById("portfolio-grid");
    if (!grid) return;
    if (!("IntersectionObserver" in window)) {
      loadGallery(grid);
      return;
    }
    const io = new IntersectionObserver(
      function (entries, obs) {
        if (entries[0].isIntersecting) {
          obs.disconnect();
          loadGallery(grid);
        }
      },
      { rootMargin: "200px" },
    );
    io.observe(grid);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
