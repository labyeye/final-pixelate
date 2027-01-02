/* Component motion for every page: headings rise, two-column blocks come from their own side,
   cards follow one another, FAQs and lists slide in. Nothing in the HTML needs to change.
   A section is prepared shortly before it reaches the screen, so text is never hidden on load,
   for search engines, or if this file fails. Add data-no-motion to keep an element still. */
(function () {
  var root = document.documentElement;
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var OWN = /(^|[\s_-])(slide-(up|left|right)|section-animate|reveal(-\w+)?|mzp-reveal|nhw-rv|svc-reveal-ready|ind-card|js-anim|marquee|pn-marquee)(\s|$)/;
  var SKIP =
    "nav,script,style,link,template,noscript,dialog,[role=dialog],[aria-modal],[data-no-motion],.svc-carousel-section,.p-carousel,.w-dropdown-list";
  var WHOLE =
    "h1,h2,h3,h4,h5,h6,p,img,picture,figure,video,iframe,svg,canvas,table,form,details,button,a,blockquote,pre,input,label";

  function all(q, el) {
    return Array.prototype.slice.call((el || document).querySelectorAll(q));
  }

  /* ---- elements that carry their own CSS entrance and only wait for a class ---- */
  function ownReveals() {
    [
      [".mzp-reveal,.ind-card", "is-visible"],
      [".slide-up,.slide-left,.slide-right,.section-animate", "in-view"],
    ].forEach(function (row) {
      var els = all(row[0]);
      if (reduced || !("IntersectionObserver" in window)) {
        els.forEach(function (el) {
          el.classList.add(row[1]);
        });
        return;
      }
      var io = new IntersectionObserver(
        function (es) {
          es.forEach(function (e) {
            if (!e.isIntersecting) return;
            e.target.classList.add(row[1]);
            io.unobserve(e.target);
          });
        },
        { threshold: 0.05 },
      );
      els.forEach(function (el) {
        io.observe(el);
      });
    });
  }

  var css = document.createElement("style");
  css.textContent =
    "body{overflow-x:clip}" +
    "[data-pn-in]{opacity:0!important}" +
    "@media print{[data-pn-in]{opacity:1!important}}" +
    "@media (hover:hover) and (prefers-reduced-motion:no-preference){" +
    ".lc-card,.vg-card,.crm-card,.faq-item{transition:translate .3s,box-shadow .3s}" +
    ".lc-card:not(.lc-faqs):hover,.vg-card:hover,.crm-card:hover{translate:0 -5px;box-shadow:0 16px 32px rgb(15 42 90/.12)}" +
    ".lc-cta{transition:translate .25s,box-shadow .25s}" +
    ".lc-cta:hover{translate:0 -2px;box-shadow:0 10px 22px rgb(15 42 90/.2)}" +
    ".lc-cta:active{translate:0 0;box-shadow:none}}";

  /* ---- movement: individual translate/scale, so an element's own transform is kept ---- */
  var EASE = "cubic-bezier(.25,.6,.3,1)";
  function frames(kind) {
    var phone = innerWidth < 760;
    var from = { opacity: 0 };
    if (kind === "left") from.translate = (phone ? "-32px" : "-72px") + " 0";
    else if (kind === "right") from.translate = (phone ? "32px" : "72px") + " 0";
    else if (kind === "rise") from.translate = "0 " + (phone ? 48 : 72) + "px";
    else if (kind === "pop") from.scale = ".86";
    else from.translate = "0 40px";
    return [from, { opacity: 1, translate: "0 0", scale: "1" }];
  }

  function box(el) {
    return el.getBoundingClientRect();
  }
  function kids(el) {
    return Array.prototype.filter.call(el.children, function (c) {
      if (c.matches(SKIP)) return false;
      var s = getComputedStyle(c);
      if (s.display === "none" || s.visibility === "hidden") return false;
      if (s.position === "fixed" || s.position === "absolute") return false;
      var b = box(c);
      return b.width > 0 && b.height > 0;
    });
  }
  function hasText(el) {
    return Array.prototype.some.call(el.childNodes, function (n) {
      return n.nodeType === 3 && n.nodeValue.trim();
    });
  }
  // Already moving, already waiting for its own entrance, or pinned to the screen.
  function busy(el) {
    if (OWN.test(el.getAttribute("class") || "")) return true;
    var s = getComputedStyle(el);
    return (
      parseFloat(s.opacity) < 1 ||
      s.animationName !== "none" ||
      /sticky|fixed|absolute/.test(s.position)
    );
  }

  function framed(el) {
    var s = getComputedStyle(el);
    return s.boxShadow !== "none" || (parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0);
  }
  // Too tall to arrive in one piece. Cards stay whole for longer than plain columns.
  function tall(el) {
    return box(el).height > innerHeight * (framed(el) ? 2 : 1.1);
  }

  /* Walks down from a section until it reaches the pieces a visitor sees as one thing. */
  function collect(el, kind, out, depth) {
    if (el.matches(SKIP) || (depth && busy(el))) return;
    var s = getComputedStyle(el);
    var inner = kids(el);
    var h = box(el).height;
    if (
      el.matches(WHOLE) ||
      hasText(el) ||
      !inner.length ||
      depth > 9 ||
      (/auto|scroll|hidden|clip/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 8)
    ) {
      out.push([el, el.matches("details") ? "right" : el.matches("img,picture,figure,svg") ? "pop" : kind || "up"]);
      return;
    }
    if (inner.length === 1) return collect(inner[0], kind, out, depth + 1);

    var row =
      /grid/.test(s.display) ||
      (/flex/.test(s.display) && s.flexDirection.indexOf("row") === 0);
    if (row) {
      var a = box(inner[0]),
        b = box(inner[1]);
      var sideBySide = Math.abs(a.top - b.top) < a.height / 2 + b.height / 2 && b.left >= a.right - 4;
      if (inner.length === 2 && sideBySide && Math.min(a.width, b.width) > innerWidth * 0.2) {
        [["left", a], ["right", b]].forEach(function (side, i) {
          // A column taller than the screen is revealed piece by piece instead of all at once.
          if (tall(inner[i])) collect(inner[i], side[0], out, depth + 1);
          else if (!busy(inner[i])) out.push([inner[i], side[0]]);
        });
        return;
      }
      // Chips, tags and icon rows read as one item.
      var small = inner.every(function (c) {
        return box(c).height < 90;
      });
      if (small && (h < 130 || inner.length > 12)) {
        out.push([el, kind || "up"]);
        return;
      }
      inner.forEach(function (c) {
        if (tall(c)) collect(c, kind, out, depth + 1);
        else if (!busy(c)) out.push([c, c.matches("details") ? "right" : "rise"]);
      });
      return;
    }
    if (el.matches("ul,ol") && inner.length > 12) {
      out.push([el, kind || "up"]);
      return;
    }
    if (h < 110) {
      if (!inner.some(busy)) out.push([el, kind || "up"]);
      return;
    }
    // A framed box is one component unless it is very tall.
    if (depth > 0 && framed(el) && !tall(el)) {
      out.push([el, kind || "rise"]);
      return;
    }
    inner.forEach(function (c) {
      collect(c, kind || (c.matches("li") ? "left" : ""), out, depth + 1);
    });
  }

  function start() {
    document.head.appendChild(css);
    ownReveals();
    if (reduced || !("IntersectionObserver" in window) || !root.animate) return;

    var jobs = new Map();
    var seen = new IntersectionObserver(
      function (es) {
        var order = new Map();
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          if (e.intersectionRatio < 0.1 && e.intersectionRect.height < 90) return;
          var el = e.target;
          seen.unobserve(el);
          // Items that arrive together within one group follow each other.
          var i = order.get(el.parentNode) || 0;
          order.set(el.parentNode, i + 1);
          var kind = jobs.get(el);
          jobs.delete(el);
          el.animate(frames(kind), {
            duration: kind === "up" ? 850 : 1000,
            delay: Math.min(i, 6) * 110,
            easing: EASE,
            fill: "backwards",
          });
          el.removeAttribute("data-pn-in");
        });
      },
      { threshold: [0, 0.1, 0.3] },
    );

    var near = new IntersectionObserver(
      function (es) {
        var found = [];
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          near.unobserve(e.target);
          // Older pages fade whole sections: show those now and move their contents instead.
          if (e.target.matches("section.section-animate,section.slide-up")) {
            e.target.style.cssText += ";transition:none;opacity:1;transform:none";
            e.target.classList.add("in-view");
          }
          collect(e.target, "", found, 0);
        });
        // Read everything first, then write, so the page is laid out only once.
        found
          .filter(function (f) {
            var b = box(f[0]);
            return b.top >= innerHeight || b.bottom <= 0; // on screen already: leave it
          })
          .forEach(function (f) {
            if (jobs.has(f[0])) return;
            jobs.set(f[0], f[1]);
            f[0].setAttribute("data-pn-in", "");
            seen.observe(f[0]);
          });
      },
      { rootMargin: "60% 0px 60% 0px" },
    );
    // Sections, plus any plain blocks that sit beside them (legal text, manuals, articles).
    (function walk(parent) {
      Array.prototype.forEach.call(parent.children, function (el) {
        if (el.matches(SKIP) || el.matches("header") || /\bnav-wrap\b/.test(el.getAttribute("class") || "")) return;
        if (el.matches("section,footer,article")) {
          if (!el.querySelector(".svc-pin-wrapper")) near.observe(el);
        } else if (el.querySelector("section,footer,article")) walk(el);
        else if (el.matches("div,main,form,h1,h2,p,ul,table")) near.observe(el);
      });
    })(document.body);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
