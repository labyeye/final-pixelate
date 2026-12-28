(function () {
  var GAL_URL = "https://backend.pixelatenest.com/api/work-gallery";
  var GAL_KEY = "pn_gallery_v1";
  var GAL_TTL = 10 * 60 * 1000;
  var galPromise;

  // Cached in sessionStorage so pages reached after the home page render instantly.
  function fetchGallery() {
    if (galPromise) return galPromise;
    var ctl = new AbortController();
    var tm = setTimeout(function () {
      ctl.abort();
    }, 8000);
    galPromise = fetch(GAL_URL, { signal: ctl.signal })
      .then(function (r) {
        if (!r.ok) throw new Error("Failed to fetch gallery");
        return r.json();
      })
      .then(function (d) {
        try {
          sessionStorage.setItem(
            GAL_KEY,
            JSON.stringify({ t: Date.now(), d: d }),
          );
        } catch (e) {}
        return d;
      })
      .finally(function () {
        clearTimeout(tm);
        galPromise = null;
      });
    return galPromise;
  }

  async function getGallery() {
    try {
      var c = JSON.parse(sessionStorage.getItem(GAL_KEY) || "null");
      if (c && Date.now() - c.t < GAL_TTL) return c.d;
    } catch (e) {}
    return fetchGallery();
  }

  // Warm the cache in the background so later pages don't wait on the API.
  (function warm() {
    var conn = navigator.connection || {};
    if (conn.saveData || /2g/.test(conn.effectiveType || "")) return;
    var go = function () {
      getGallery().catch(function () {});
    };
    if ("requestIdleCallback" in window)
      requestIdleCallback(go, { timeout: 4000 });
    else setTimeout(go, 2000);
  })();

  function normalizeLocation(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function getProjectLocation(item) {
    const city = String(item?.location_city || item?.city || "").trim();
    const state = String(item?.location_state || item?.state || "").trim();
    if (city && state) return { city, state };

    const legacyLocation = String(item?.location || "")
      .split(",")
      .map((part) => part.trim());
    if (legacyLocation[0] && legacyLocation[1]) {
      return { city: legacyLocation[0], state: legacyLocation[1] };
    }

    return null;
  }

  function getPageLocation() {
    const segments = window.location.pathname
      .split("/")
      .filter(Boolean)
      .map((part) => {
        try {
          return decodeURIComponent(part);
        } catch {
          return part;
        }
      });

    if (segments[0] === "locations" && segments.length >= 3) {
      return { state: segments[1], city: segments[2] };
    }

    if (segments[0] === "states" && segments.length >= 3) {
      const page = segments[2].replace(/\.html$/i, "");
      return {
        state: segments[1],
        city: page === "web-development" ? "" : page,
      };
    }

    return null;
  }

  function filterItems(items, services, pageLocation, includeAllLocations) {
    const serviceSet = new Set(Array.isArray(services) ? services : [services]);
    return (Array.isArray(items) ? items : []).filter((item) => {
      if (!serviceSet.has(item?.showOn)) return false;
      if (includeAllLocations) return true;
      const projectLocation = getProjectLocation(item);
      if (!projectLocation) return false;
      if (!pageLocation?.state) return false;

      return (
        normalizeLocation(projectLocation.state) ===
          normalizeLocation(pageLocation.state) &&
        (!pageLocation.city ||
          normalizeLocation(projectLocation.city) ===
            normalizeLocation(pageLocation.city))
      );
    });
  }

  function formatProjectLocation(item) {
    const projectLocation = getProjectLocation(item);
    return projectLocation
      ? `${projectLocation.city}, ${projectLocation.state}`
      : "";
  }

  function renderEmptyState(grid) {
    grid.innerHTML = "";
    grid.style.display = "block";

    const emptyState = document.createElement("div");
    emptyState.className = "portfolio-empty-state";
    emptyState.setAttribute("role", "status");

    const heading = document.createElement("h3");
    heading.textContent = "No projects done here yet.";

    const description = document.createElement("p");
    description.textContent =
      "Be the first to get your work done. Tell us about your project.";

    const link = document.createElement("a");
    link.href = "/pages/contact.html";
    link.textContent = "Start your project";

    emptyState.append(heading, description, link);
    grid.appendChild(emptyState);
  }

  window.PNPortfolioLocation = {
    filterItems,
    formatProjectLocation,
    getPageLocation,
    getProjectLocation,
    renderEmptyState,
  };

  function truncateText(t, n) {
    if (!t) return "";
    return t.length > n ? t.slice(0, n).trim() + "…" : t;
  }

  function renderGallery(items, grid, services, detailsUrl, placeholderUrl) {
    grid.innerHTML = "";

    const filtered = filterItems(
      items,
      services,
      getPageLocation(),
      grid.dataset.locationScope === "all",
    );

    if (filtered.length === 0) {
      renderEmptyState(grid);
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
      img.src = it.thumbnailBase64 || it.thumbnail || it.url || placeholderUrl;
      img.loading = "lazy";
      imgWrap.appendChild(img);

      const overlay = document.createElement("div");
      overlay.className = "portfolio-overlay";

      const h4 = document.createElement("h4");
      h4.className = "portfolio-title";
      h4.innerText = it.title || "Untitled";
      overlay.appendChild(h4);

      const location = formatProjectLocation(it);
      if (location) {
        const locationLabel = document.createElement("span");
        locationLabel.className = "portfolio-location";
        locationLabel.textContent = `Location: ${location}`;
        overlay.appendChild(locationLabel);
      }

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
    const services = (
      grid.dataset.services ||
      grid.dataset.service ||
      "web-development"
    )
      .split(",")
      .map((service) => service.trim())
      .filter(Boolean);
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
      const items = await getGallery();
      renderGallery(items, grid, services, detailsUrl, placeholderUrl);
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

  if (!document.currentScript?.hasAttribute("data-helper-only")) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", init);
    } else {
      init();
    }
  }
})();
