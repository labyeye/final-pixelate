/* Shared Pixelate Nest loader (logo ring + "Loading…").
   Include: <script src="../js/pn-loader.js"></script>
   Use:     el.innerHTML = pnLoader();   // replaced when data arrives */
(function () {
  var css =
    ".pn-ldr{display:flex;align-items:center;justify-content:center;padding:60px 20px;width:100%;grid-column:1/-1;flex:0 0 100%}" +
    ".pn-ldr-wrap{display:flex;flex-direction:column;align-items:center;gap:18px}" +
    ".pn-ldr-ring{position:relative;width:120px;height:120px;display:flex;align-items:center;justify-content:center}" +
    ".pn-ldr-ring svg{position:absolute;inset:0;width:100%;height:100%;animation:pn-ldr-spin 1.6s linear infinite}" +
    ".pn-ldr-track{fill:none;stroke:rgba(255,255,255,.1);stroke-width:5}" +
    ".pn-ldr-arc{fill:none;stroke:#1a3c8f;stroke-width:5;stroke-linecap:round;stroke-dasharray:339.292;stroke-dashoffset:254}" +
    ".pn-ldr-logo{width:62px;height:62px;object-fit:contain;position:relative;z-index:1;animation:pn-ldr-pulse 1.6s ease-in-out infinite}" +
    ".pn-ldr-text{font-size:.95rem;font-weight:500;color:#1a3c8f;letter-spacing:.04em}" +
    ".pn-ldr-text::after{content:'';animation:pn-ldr-dots 1.5s steps(3,end) infinite}" +
    "@keyframes pn-ldr-spin{to{transform:rotate(360deg)}}" +
    "@keyframes pn-ldr-pulse{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.9);opacity:.75}}" +
    "@keyframes pn-ldr-dots{0%{content:'.'}33%{content:'..'}66%{content:'...'}100%{content:'...'}}";
  var s = document.createElement("style");
  s.textContent = css;
  document.head.appendChild(s);

  window.pnLoader = function () {
    return (
      '<div class="pn-ldr" role="status" aria-live="polite"><div class="pn-ldr-wrap">' +
      '<div class="pn-ldr-ring"><svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">' +
      '<circle class="pn-ldr-track" cx="60" cy="60" r="54"/><circle class="pn-ldr-arc" cx="60" cy="60" r="54"/></svg>' +
      '<img src="https://www.pixelatenest.com/assets/images/logos/Logo_Color.webp" alt="Loading" class="pn-ldr-logo"></div>' +
      '<span class="pn-ldr-text">Loading</span></div></div>'
    );
  };
})();
