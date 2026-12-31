// Prices set in the dashboard (Hosting > Billing & Discounts). The HTML holds the fallback.
(function () {
  var box = document.getElementById("vps-plans");
  if (!box) return;
  var rupees = function (n) { return "₹" + Number(n).toLocaleString("en-IN"); };
  var el = function (tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  fetch("https://backend.pixelatenest.com/api/public/vps-pricing")
    .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (data) {
      var grid = box.querySelector(".vps-grid");
      var old = Array.prototype.slice.call(grid.children);
      var cards = data.plans.map(function (p) {
        var short = p.name.replace(/ VPS$/, "");
        var was = old.filter(function (c) { return c.querySelector("h4").textContent === p.name; })[0];
        var card = el("div", was ? was.className : "vps-card");
        var badge = was && was.querySelector(".vps-badge");
        if (badge) card.appendChild(el("span", "vps-badge", badge.textContent));
        card.appendChild(el("h4", "", p.name));
        var specs = el("ul", "vps-specs");
        [[p.vcpu, " vCPU"], [p.ramGB, " GB DDR5 RAM"], [p.diskGB, " GB SSD"]].forEach(function (s) {
          if (s[0]) specs.appendChild(el("li", "", s[0] + s[1]));
        });
        if (p.transferGB) specs.appendChild(el("li", "", (p.transferGB >= 1024 ? +(p.transferGB / 1024).toFixed(1) + " TB" : p.transferGB + " GB") + " bandwidth"));
        card.appendChild(specs);
        [["monthly", "vps-m", "month", 1], ["yearly", "vps-y", "year", 12], ["two-yearly", "vps-t", "2 years", 24]].forEach(function (c) {
          var price = p.price[c[0]], renew = p.renewal[c[0]];
          var block = el("div", "vps-p " + c[1]);
          var amt = el("p", "vps-amt", price ? rupees(price) : "Ask us");
          if (price) amt.appendChild(el("small", "", "/" + c[2]));
          var save = p.price.monthly * c[3] - price;
          var note = c[3] === 1 ? "Billed monthly" : price && save > 0 ? "Save " + rupees(save) : "";
          if (price && renew && renew !== price) note += (note ? ", " : "") + "renews at " + rupees(renew);
          block.appendChild(amt);
          block.appendChild(el("p", "", note));
          card.appendChild(block);
        });
        var cta = el("a", "vps-cta", "Choose " + short);
        cta.href = "contact.html";
        card.appendChild(cta);
        return card;
      });
      grid.textContent = "";
      cards.forEach(function (c) { grid.appendChild(c); });
      var line = box.querySelector(".ps-head p");
      line.textContent = data.banner;
      line.hidden = !data.banner;
    })
    .catch(function () {});
})();
