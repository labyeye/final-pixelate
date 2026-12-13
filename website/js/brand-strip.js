/* Client logo strip: moving marquee, managed from the dashboard (Client Logos). */
(function () {
  var API = "https://backend.pixelatenest.com/api/brand-logos";

  function category() {
    var p = location.pathname.toLowerCase();
    var f = p.split("/").pop() || "";
    var map = [
      ["attendance", "attendance"],
      ["lead-", "lead"],
      ["gym-", "gym"],
      ["academy-", "academy"],
      ["clinic-", "clinic"],
      ["counter-billing", "counter-billing"],
      ["fmcg", "fmcg"],
      ["gst-billing", "gst-billing"],
      ["hotel-", "hotel"],
      ["library-", "library"],
      ["school-", "school"],
      ["transport-", "transport"],
      ["website-development", "web-development"],
      ["web-development", "web-development"],
      ["app-development", "app-development"],
      ["software-development", "software-development"],
      ["digital-marketing", "digital-marketing"],
      ["content-creation", "video-editing"], // dashboard category key
      ["uiux-branding", "uiux-branding"],
      ["hosting-maintenance", "hosting-maintenance"],
    ];
    for (var i = 0; i < map.length; i++) {
      if (f.indexOf(map[i][0]) === 0 || f.indexOf(map[i][0]) > -1)
        return map[i][1];
    }
    return "general";
  }

  function fetchLogos(cat) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () {
      if (ctl) ctl.abort();
    }, 5000);
    return fetch(
      API + "?category=" + encodeURIComponent(cat),
      ctl ? { signal: ctl.signal } : {},
    )
      .then(function (r) {
        clearTimeout(t);
        if (!r.ok) throw new Error("bad");
        return r.json();
      })
      .then(function (a) {
        return Array.isArray(a) ? a : [];
      });
  }

  function existing(el) {
    var seen = {},
      out = [];
    el.querySelectorAll("img").forEach(function (img) {
      var src = img.getAttribute("src");
      if (!src || seen[src]) return;
      seen[src] = 1;
      out.push({ image: src, name: img.getAttribute("alt") || "" });
    });
    return out;
  }

  function slide(l) {
    var d = document.createElement("div");
    d.className = "brand-logo-slide";
    var i = document.createElement("img");
    i.className = "brand-logo-img";
    i.src = l.image;
    i.alt = (l.name || "Client") + " – Pixelate Nest client";
    i.decoding = "async";
    d.appendChild(i);
    return d;
  }

  function build(track, logos) {
    track.textContent = "";
        // too few logos to scroll without visible repeats: show each once, centred
    var scroll = logos.length >= 10;
    var all = scroll ? logos.concat(logos) : logos;
    all.forEach(function (l) {
      track.appendChild(slide(l));
    });
    track.classList.toggle("pn-marquee", scroll);
    track.classList.toggle("pn-static", !scroll);
    if (!scroll) return;
    track.style.setProperty("--pn-dur", Math.max(20, logos.length * 4) + "s");
    if (track.parentElement)
      track.parentElement.classList.add("pn-marquee-wrap");
  }

  function init() {
    var tracks = [].slice.call(
      document.querySelectorAll(".hero-brands-section .brands-carousel"),
    );
    var strips = [].slice.call(document.querySelectorAll(".nh-brand-strip"));
    var bubbles = document.querySelector(".nh-proof-bubbles");
    if (!tracks.length && !strips.length && !bubbles) return;

    // strips become the same marquee markup
    strips.forEach(function (s) {
      var fallback = existing(s);
      var wrap = document.createElement("div");
      wrap.className = "brands-carousel-wrapper pn-strip-wrap";
      var track = document.createElement("div");
      track.className = "brands-carousel";
      wrap.appendChild(track);
      s.parentNode.replaceChild(wrap, s);
      track.__fallback = fallback;
      tracks.push(track);
    });

    var cat = category();
    fetchLogos(cat)
      .then(function (a) {
        return a.length || cat === "general" ? a : fetchLogos("general");
      })
      .catch(function () {
        return [];
      })
      .then(function (api) {
        if (bubbles && api.length) {
          bubbles.textContent = "";
          api.forEach(function (l) {
            var li = document.createElement("li");
            li.appendChild(slide(l).firstChild);
            bubbles.appendChild(li);
          });
        }
        tracks.forEach(function (t) {
          var logos = api.length ? api : t.__fallback || existing(t);
          if (!logos.length) return;
          build(t, logos);
        });
      });
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
