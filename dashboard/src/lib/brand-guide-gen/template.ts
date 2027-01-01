// The fixed 13-page, 16:9 design. Preview and PDF both use this HTML, so they always match.
import { byRole, contrast, mix, readable, textOn, toCmyk, toRgb } from "./colours";
import type { GuideContent, GuideInput, Language } from "./config";
import { lightLogo, logoUri, oneColour, type Logo } from "./logo";

const W = 1456, H = 819;
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// [English, Hindi, Hinglish]
const WORDS = {
  guide: ["Brand guide", "ब्रांड गाइड", "Brand guide"],
  version: ["Version 1", "संस्करण 1", "Version 1"],
  page: ["page", "पेज", "page"],
  idea: ["The idea behind the logo", "लोगो के पीछे की सोच", "Logo ke peeche ki soch"],
  versions: ["Logo versions", "लोगो के रूप", "Logo ke versions"],
  main: ["Main logo", "मुख्य लोगो", "Main logo"], mainSub: ["First choice, wherever there is room", "जहाँ भी जगह हो, पहले यही लगाएँ", "Jahan bhi jagah ho, pehle yahi lagayein"],
  icon: ["Icon", "आइकन", "Icon"], iconSub: ["WhatsApp, social media, website tab", "व्हाट्सऐप, सोशल मीडिया, वेबसाइट टैब", "WhatsApp, social media, website tab"],
  light: ["Light logo", "हल्का लोगो", "Light logo"], lightSub: ["For dark backgrounds", "गहरे बैकग्राउंड के लिए", "Dark background ke liye"],
  black: ["One colour, black", "एक रंग, काला", "Ek colour, black"], blackSub: ["Stamps, bills and black-and-white print", "मुहर, बिल और ब्लैक-एंड-व्हाइट प्रिंट", "Stamp, bill aur black-and-white print"],
  white: ["One colour, white", "एक रंग, सफ़ेद", "Ek colour, white"], whiteSub: ["On any strong colour", "किसी भी गहरे रंग पर", "Kisi bhi strong colour par"],
  needSvg: ["For one-colour logos, please send the logo as an SVG with a clear background", "एक रंग वाले लोगो के लिए बिना बैकग्राउंड वाला SVG लोगो भेजें", "Ek colour wale logo ke liye bina background wala SVG logo bhejein"],
  space: ["Clear space and smallest size", "खाली जगह और सबसे छोटा साइज़", "Khaali jagah aur sabse chhota size"],
  space1: ["Keep space around it", "चारों ओर जगह छोड़ें", "Chaaron taraf jagah chhodein"], space1t: ["X is half the height of the logo. Keep text, photos and edges outside this line.", "X लोगो की ऊँचाई का आधा है। टेक्स्ट, फ़ोटो और किनारे इस लाइन के बाहर रखें।", "X logo ki height ka aadha hai. Text, photo aur kinare is line ke bahar rakhein."],
  space2: ["Smallest logo", "सबसे छोटा लोगो", "Sabse chhota logo"], space2t: ["{mm} mm wide in print, {px} px on screen.", "प्रिंट में {mm} mm चौड़ा, स्क्रीन पर {px} px।", "Print mein {mm} mm chauda, screen par {px} px."],
  space3: ["Smaller than that?", "इससे भी छोटा?", "Isse bhi chhota?"], space3t: ["Use only the icon, down to 8 mm or 24 px.", "केवल आइकन लगाएँ, 8 mm या 24 px तक।", "Sirf icon lagayein, 8 mm ya 24 px tak."], space3n: ["Do not go smaller. The logo will not be clear.", "इससे छोटा न करें। लोगो साफ़ नहीं दिखेगा।", "Isse chhota na karein. Logo saaf nahi dikhega."],
  bgs: ["Which logo on which background", "किस बैकग्राउंड पर कौन सा लोगो", "Kis background par kaunsa logo"],
  on: ["On {c}: {l}", "{c} पर: {l}", "{c} par: {l}"], onePrint: ["One-colour print: black logo", "एक रंग का प्रिंट: काला लोगो", "Ek colour print: black logo"], onPlate: ["On {c}: keep the logo on white", "{c} पर: लोगो सफ़ेद जगह पर रखें", "{c} par: logo white jagah par rakhein"],
  dont: ["Please do not", "कृपया ऐसा न करें", "Please aisa na karein"],
  d1: ["Stretch or squeeze it", "खींचना या दबाना", "Kheechna ya dabana"], d2: ["Change the colours", "रंग बदलना", "Colours badalna"], d3: ["Tilt or rotate it", "तिरछा करना", "Tirchha karna"],
  d4: ["Put the dark logo on a dark background", "गहरे बैकग्राउंड पर गहरा लोगो लगाना", "Dark background par dark logo"], d5: ["Retype the name in another font", "नाम दूसरे फ़ॉन्ट में लिखना", "Naam doosre font mein likhna"], d6: ["Crowd it with other text", "आसपास टेक्स्ट भरना", "Aas-paas text bharna"], offer: ["BEST PRICE! CALL NOW", "सबसे सस्ता! अभी कॉल करें", "BEST PRICE! CALL NOW"],
  always: ["Always", "हमेशा", "Hamesha"], also: ["Also avoid", "इनसे भी बचें", "Inse bhi bachein"],
  colours: ["Brand colours", "ब्रांड के रंग", "Brand colours"],
  much: ["How much of each colour", "कौन सा रंग कितना", "Kaunsa colour kitna"],
  m1: ["Body text", "सामान्य टेक्स्ट", "Body text"], m1t: ["Always {c} on a light background. It is the easiest to read.", "हमेशा हल्के बैकग्राउंड पर {c}। इसे पढ़ना सबसे आसान है।", "Hamesha light background par {c}. Padhna sabse aasan hai."],
  m2: ["Large headings", "बड़ी हेडिंग", "Badi headings"], m2t: ["{c} is for the logo and large headings. Do not use it for small text.", "{c} लोगो और बड़ी हेडिंग के लिए है। छोटे टेक्स्ट में न लगाएँ।", "{c} logo aur badi headings ke liye hai. Chhote text mein na lagayein."],
  m3: ["Buttons", "बटन", "Buttons"], m3t: ["Save {c} for the one thing you want people to click.", "{c} केवल उस चीज़ पर लगाएँ जिसे आप दबवाना चाहते हैं।", "{c} sirf us cheez par lagayein jis par click chahiye."],
  font1: ["One font: {f}", "एक फ़ॉन्ट: {f}", "Ek font: {f}"], font2: ["Fonts: {f} and {g}", "फ़ॉन्ट: {f} और {g}", "Fonts: {f} aur {g}"],
  free: ["Free from Google Fonts.", "Google Fonts से मुफ़्त।", "Google Fonts se free."], fh: ["Headings: {f} Bold", "हेडिंग: {f} Bold", "Headings: {f} Bold"], fs: ["Sub-headings: {f} SemiBold", "छोटी हेडिंग: {f} SemiBold", "Sub-headings: {f} SemiBold"], fb: ["Body text and tone of voice: {f} Regular", "सामान्य टेक्स्ट और बोलने का अंदाज़: {f} Regular", "Body text aur bolne ka andaaz: {f} Regular"],
  fno: ["Font not on the computer?", "कंप्यूटर में फ़ॉन्ट नहीं है?", "Computer mein font nahi hai?"], fnot: ["Use {f} for emails, bills and Word files.", "ईमेल, बिल और Word फ़ाइल में {f} लगाएँ।", "Email, bill aur Word files mein {f} lagayein."],
  shapes: ["Supporting shapes", "साथ के आकार", "Supporting shapes"],
  s1: ["Large logo shape", "बड़ा लोगो आकार", "Bada logo shape"], s1t: ["Crop it big and quiet behind a cover or a banner.", "कवर या बैनर के पीछे बड़ा और हल्का लगाएँ।", "Cover ya banner ke peeche bada aur halka lagayein."],
  s2: ["Equal boxes", "बराबर खाने", "Barabar boxes"], s2t: ["Use the grid to hold photos or facts.", "फ़ोटो या जानकारी इन खानों में रखें।", "Photo ya jaankari in boxes mein rakhein."],
  s3: ["Diagonal cut", "तिरछा कट", "Tirchha cut"], s3t: ["Two brand colours with one slant. Good for vehicle sides and banners.", "दो ब्रांड रंग, एक तिरछी लाइन। गाड़ी और बैनर के लिए अच्छा।", "Do brand colours, ek tirchhi line. Gaadi aur banner ke liye achha."],
  card: ["Visiting card and letterhead", "विज़िटिंग कार्ड और लेटरहेड", "Visiting card aur letterhead"],
  person: ["[Name]", "[नाम]", "[Naam]"], jobTitle: ["[Job title]", "[पद]", "[Job title]"], phone: ["[Phone number]", "[फ़ोन नंबर]", "[Phone number]"], email: ["[Email]", "[ईमेल]", "[Email]"], address: ["[Address]", "[पता]", "[Address]"],
  vehicle: ["Vehicle, board and profile picture", "गाड़ी, बोर्ड और प्रोफ़ाइल फ़ोटो", "Gaadi, board aur profile picture"],
  dp: ["Profile picture", "प्रोफ़ाइल फ़ोटो", "Profile picture"], dpt: ["On white, with room for the round crop.", "सफ़ेद पर, गोल कट के लिए जगह छोड़कर।", "White par, gol crop ke liye jagah chhodkar."], far: ["From a distance", "दूर से देखने पर", "Door se dekhne par"],
  files: ["Which file to send", "कौन सी फ़ाइल भेजें", "Kaunsi file bhejein"],
  t1: ["Where it will be used", "कहाँ लगेगा", "Kahan lagega"], t2: ["Format", "फ़ॉर्मेट", "Format"], t3: ["File name", "फ़ाइल का नाम", "File ka naam"],
  f1: ["Website, Word, WhatsApp message", "वेबसाइट, Word, व्हाट्सऐप मैसेज", "Website, Word, WhatsApp message"], f2: ["Printer, flex board, vehicle painter", "प्रिंटर, फ्लेक्स बोर्ड, गाड़ी पेंटर", "Printer, flex board, gaadi painter"], f3: ["Dark background", "गहरा बैकग्राउंड", "Dark background"], f4: ["Any strong colour", "कोई भी गहरा रंग", "Koi bhi strong colour"], f5: ["Rubber stamp, black-and-white bill", "रबर मुहर, ब्लैक-एंड-व्हाइट बिल", "Rubber stamp, black-and-white bill"], f6: ["WhatsApp and social profile", "व्हाट्सऐप और सोशल प्रोफ़ाइल", "WhatsApp aur social profile"],
  sample: ["Before a big print job, ask for one printed sample. Colours on paper look slightly different from the screen, and the CMYK values here are a starting point for the printer.", "बड़े प्रिंट से पहले एक सैंपल ज़रूर छपवाएँ। काग़ज़ पर रंग स्क्रीन से थोड़े अलग दिखते हैं, और यहाँ के CMYK नंबर प्रिंटर के लिए केवल शुरुआत हैं।", "Bade print se pehle ek sample zaroor chhapwayein. Paper par colours screen se thode alag dikhte hain, aur yahan ke CMYK numbers printer ke liye sirf shuruaat hain."],
} satisfies Record<string, [string, string, string]>;

export const LOGO_FILES = ["main", "light", "white", "black", "icon"] as const;
export type LogoFile = (typeof LOGO_FILES)[number];
export const fileBase = (company: string) => company.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "brand";

/** One logo file in the brand's colours; null when this upload cannot give it. */
export function logoFile(name: LogoFile, content: GuideContent, logo: Logo, icon: Logo | null): { kind: "svg" | "png"; data: string } | null {
  if (name === "main") return logo;
  if (name === "icon") return icon;
  if (!logo.vector) return null;
  const c = byRole(content.colours);
  if (name === "light") return { kind: "svg", data: lightLogo(logo.data, c.text.hex) };
  return { kind: "svg", data: name === "black" ? oneColour(logo.data, "#000000", "#FFFFFF") : oneColour(logo.data, "#FFFFFF", c.text.hex) };
}

export function guideHtml(guide: { input: GuideInput; content: GuideContent; logo: Logo; icon: Logo | null; createdAt: Date | string }, fonts = ""): string {
  const { input, content: g, logo, icon } = guide;
  const at = { English: 0, Hindi: 1, Hinglish: 2 }[input.language as Language] ?? 0;
  const t = (k: keyof typeof WORDS, v: Record<string, unknown> = {}) => esc(WORDS[k][at].replace(/\{(\w+)\}/g, (_, n) => String(v[n] ?? "")));
  const c = byRole(g.colours);
  const [bg, soft, ink, main, sup, btn] = [c.background.hex, c.soft.hex, c.text.hex, c.main.hex, c.supporting.hex, c.button.hex];
  const small = readable(main, [bg, soft], 4.5); // the brand colour when it is used for small titles
  const line = mix(ink, "#FFFFFF", 0.82);
  const mark = icon ?? logo;

  // each picture is stored once as a CSS class, however often the pages show it
  const css: string[] = [];
  const add = (name: string, l: { kind: "svg" | "png"; data: string }) => { css.push(`.${name}{background-image:url(${logoUri(l.kind, l.data)})}`); };
  const versions = (p: "l" | "i", l: Logo) => {
    add(`${p}-main`, l);
    if (!l.vector) return;
    add(`${p}-light`, { kind: "svg", data: lightLogo(l.data, ink) });
    add(`${p}-quiet`, { kind: "svg", data: oneColour(l.data, mix(ink, "#FFFFFF", 0.09), ink) });
    if (p === "i") return;
    add("l-black", { kind: "svg", data: oneColour(l.data, "#000000", "#FFFFFF") });
    for (const [n, paper] of [["ink", ink], ["sup", sup], ["btn", btn]]) add(`l-white-${n}`, { kind: "svg", data: oneColour(l.data, "#FFFFFF", paper) });
  };
  versions("l", logo);
  if (icon) versions("i", icon);

  const fit = (l: Logo, w: number, h: number) => { const s = Math.min(w / l.width, h / l.height); return [l.width * s, l.height * s]; };
  const pic = (cls: string, l: Logo, w: number, h: number, style = "") => { const [x, y] = fit(l, w, h); return `<i class="pic ${cls}" role="img" aria-label="${esc(input.company)} logo" style="width:${x.toFixed(1)}px;height:${y.toFixed(1)}px;${style}"></i>`; };
  const plate = (inner: string) => `<span class="plate">${inner}</span>`;
  const full = (w: number, h: number, style = "") => pic("l-main", logo, w, h, style);
  /** The logo on a dark or strong colour: recoloured when it is a vector, on a white plate when it is not. */
  const onDark = (w: number, h: number, cls = "l-light") => (logo.vector ? pic(cls, logo, w, h) : plate(full(w * 0.86, h * 0.86)));
  const symbol = (w: number, h: number) => pic(icon ? "i-main" : "l-main", mark, w, h);
  const symbolOnDark = (w: number, h: number) => (mark.vector ? pic(icon ? "i-light" : "l-light", mark, w, h) : plate(symbol(w * 0.86, h * 0.86)));
  const quiet = (style: string) => `<div class="quiet" style="${style}">${mark.vector ? `<i class="pic ${icon ? "i" : "l"}-quiet" style="position:absolute;inset:0"></i>` : `<b style="position:absolute;left:0;top:0;width:100%;aspect-ratio:1;border-radius:50%;background:${mix(ink, "#FFFFFF", 0.06)}"></b>`}</div>`;

  let n = 1;
  const page = (title: string, body: string, back = bg) => `<section style="background:${back}"><h1>${title}</h1>${body}<footer>${esc(input.company)}, ${t("guide").toLowerCase()}, ${t("page")} ${++n}</footer></section>`;
  const block = (title: string, text: string, colour = ink) => `<div class="block"><h3 style="color:${colour}">${title}</h3><p>${text}</p></div>`;
  const abs = (x: number, y: number, w: number, h: number, inner: string, style = "", cls = "") => `<div class="abs ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${style}">${inner}</div>`;
  const X = 97, COLS = [97, 526, 955];

  const date = new Date(guide.createdAt).toLocaleDateString(at === 1 ? "hi-IN" : "en-IN", { month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const coverBig = mark.width / mark.height;
  const pages: string[] = [];

  pages.push(`<section style="background:${ink};color:#fff">${quiet(`left:${coverBig > 1.6 ? 700 : 790}px;top:${coverBig > 1.6 ? 200 : 110}px;width:${coverBig > 1.6 ? 1500 : 900}px;height:${coverBig > 1.6 ? 1500 / coverBig : 900 / coverBig}px`)}
    ${abs(X, 86, 620, 130, onDark(560, 110), "display:flex;align-items:center")}
    ${abs(X, 440, 690, 290, `<div><div class="cover">${t("guide")}</div><p class="lead" style="color:#fff">${esc(g.brand_idea)}</p></div>`, "display:flex;align-items:flex-end")}
    <footer style="color:#fff;opacity:.75">${t("version")}, ${esc(date)}</footer></section>`);

  pages.push(page(t("idea"), abs(X, 215, 445, 450, symbol(445, 440), "", "mid") + abs(625, 190, 733, 500, `<div>${g.logo_meaning.map((m, i) => block(esc(m.title), esc(m.text), i === 1 ? small : ink)).join("")}</div>`, "display:flex;align-items:center")));

  const need = `<p class="need">${t("needSvg")}</p>`;
  const box = (i: number, inner: string, title: string, sub: string, back = bg, fg = ink) => abs(i % 2 ? 740 : 97, i < 2 ? 174 : 449, 619, 250, `<div class="show">${inner}</div><h3 style="color:${fg}">${title}</h3><small style="color:${fg}">${sub}</small>`, `background:${back};${back === bg ? "" : "border-color:transparent"}`, "box");
  pages.push(page(t("versions"),
    box(0, full(440, 110), t("main"), t("mainSub")) +
    (icon ? box(1, symbol(200, 110), t("icon"), t("iconSub")) : box(1, onDark(440, 110), t("light"), t("lightSub"), ink, "#FFFFFF")) +
    box(2, logo.vector ? pic("l-black", logo, 440, 110) : need, t("black"), t("blackSub")) +
    (logo.vector ? box(3, pic("l-white-ink", logo, 440, 110), t("white"), t("whiteSub"), ink, "#FFFFFF") : box(3, need, t("white"), t("whiteSub")))));

  const ratio = logo.width / logo.height;
  const lh = Math.min(834 / (ratio + 1), 230), lw = lh * ratio, ow = lw + lh, oh = lh * 2, ox = X + (834 - ow) / 2, oy = 436 - oh / 2;
  const xs = [[ow / 2, lh / 4], [ow / 2, oh - lh / 4], [lh / 4, oh / 2], [ow - lh / 4, oh / 2]].map(([x, y]) => `<b class="x" style="left:${x}px;top:${y}px">X</b>`).join("");
  const size = ratio >= 2 ? { mm: 30, px: 120 } : { mm: 15, px: 60 };
  pages.push(page(t("space"), abs(ox, oy, ow, oh, `<div style="position:absolute;inset:${lh / 2}px;outline:1.5px solid ${mix(ink, "#FFFFFF", 0.65)}">${full(lw, lh)}</div>${xs}`, `background:${soft};outline:2px dashed ${btn}`) +
    abs(986, 190, 373, 500, `<div>${block(t("space1"), t("space1t")) + block(t("space2"), t("space2t", size)) + block(t("space3"), t(icon ? "space3t" : "space3n"))}</div>`, "display:flex;align-items:center")));

  const tile = (i: number, inner: string, label: string, back: string, fg: string, top = 174, h = 250, gap = 275) => abs(COLS[i % 3], top + (i > 2 ? gap : 0), 404, h, `<div class="show">${inner}</div><p style="color:${fg}">${label}</p>`, `background:${back};border-color:${back === bg || back === "#FFFFFF" ? line : "transparent"}`, "box");
  const label = (role: typeof c.main, l: "main" | "light" | "white") => (logo.vector || l === "main" ? t("on", { c: role.name, l: WORDS[l === "white" ? "white" : l][at] }) : t("onPlate", { c: role.name }));
  pages.push(page(t("bgs"), [
    tile(0, full(304, 90), label(c.background, "main"), bg, ink), tile(1, full(304, 90), label(c.soft, "main"), soft, ink), tile(2, onDark(304, 90), label(c.text, "light"), ink, "#FFFFFF"),
    tile(3, onDark(304, 90, "l-white-sup"), label(c.supporting, "white"), sup, textOn(sup, ink)), tile(4, onDark(304, 90, "l-white-btn"), label(c.button, "white"), btn, textOn(btn, ink)),
    tile(5, logo.vector ? pic("l-black", logo, 304, 90) : need, t("onePrint"), "#FFFFFF", ink)].join("")));

  const bad = (i: number, inner: string, text: string, back = soft, fg = ink) => tile(i, inner, text, back, fg, 164, 205, 221);
  pages.push(page(t("dont"), [
    bad(0, full(230, 56, "transform:scale(.62,1.55)"), t("d1")), bad(1, full(250, 72, "filter:hue-rotate(150deg) saturate(1.8)"), t("d2")), bad(2, full(230, 66, "transform:rotate(-14deg)"), t("d3")),
    bad(3, full(250, 72), t("d4"), logo.clear ? ink : soft, logo.clear ? "#FFFFFF" : ink),
    bad(4, `${icon ? symbol(60, 60) : ""}<span style="font:38px 'Times New Roman',serif;color:${ink};margin-left:14px;white-space:nowrap">${esc(input.company.slice(0, 18))}</span>`, t("d5")),
    bad(5, `<div style="text-align:center;line-height:1.1;font-weight:700;font-size:18px">${t("offer")}<br>${full(250, 62, "margin:-4px 0")}<br>${t("offer")}</div>`, t("d6"))].join("") +
    abs(X, 606, 619, 130, `<h4 style="color:${small}">${t("always")}</h4><ul>${g.logo_dos.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`) + abs(740, 606, 619, 130, `<h4 style="color:${btn}">${t("also")}</h4><ul>${g.logo_donts.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`)));

  pages.push(page(t("colours"), g.colours.map((k, i) => { const fg = textOn(k.hex, ink); return abs(COLS[i % 3], i < 3 ? 174 : 449, 404, 250, `<h3 style="color:inherit">${esc(k.name)}</h3><small>${esc(k.use_for)}</small><div class="codes"><b>${k.hex}</b><br>RGB ${toRgb(k.hex).join(", ")}<br>CMYK ${toCmyk(k.hex).join(", ")}</div>`, `background:${k.hex};color:${fg};border-color:${contrast(k.hex, bg) < 1.1 ? line : "transparent"}`, "swatch"); }).join("")));

  pages.push(page(t("much"), abs(X, 174, 1261, 166, g.colours.map((k) => `<i style="flex:${k.percent} 0 0;background:${k.hex}"></i>`).join(""), `display:flex;outline:1.5px solid ${line}`) +
    abs(X, 368, 1261, 90, g.colours.map((k) => `<span class="key"><i style="background:${k.hex};outline:1px solid ${line}"></i>${esc(k.name)} <b>${k.percent}%</b></span>`).join(""), "display:flex;flex-wrap:wrap;align-content:flex-start;gap:10px 34px") +
    abs(97, 500, 380, 200, block(t("m1"), t("m1t", { c: c.text.name }))) + abs(532, 500, 380, 200, block(t("m2"), t("m2t", { c: c.main.name }), small)) + abs(967, 500, 390, 200, block(t("m3"), t("m3t", { c: c.button.name }), btn))));

  const { heading, body, fallback } = g.fonts;
  const two = heading !== body;
  pages.push(page(t(two ? "font2" : "font1", { f: heading, g: body }), abs(X, 215, 480, 470, `<div class="aa">Aa</div><div class="abc">${at === 1 ? "अ आ इ ई" : "ABC abc 123"}</div><p>${t("free")}</p>`) +
    abs(640, 190, 719, 510, `<div><small>${t("fh", { f: heading })}</small><div class="h">${esc(g.sample_headlines[0] ?? input.company)}</div><small>${t("fs", { f: heading })}</small><div class="sh">${esc(g.sample_headlines[1] ?? g.sample_headlines[0] ?? input.company)}</div><small>${t("fb", { f: body })}</small><p style="margin:2px 0 26px">${esc(g.tone_of_voice)}</p><small>${t("fno")}</small><p style="font-family:'${esc(fallback)}',Arial,'Noto Sans Devanagari',sans-serif">${t("fnot", { f: fallback })}</p></div>`, "display:flex;align-items:center")));

  const shape = (i: number, inner: string, title: string, text: string, back: string) => abs(COLS[i], 174, 404, 318, inner, `background:${back};border-radius:12px;overflow:hidden`) + abs(COLS[i], 510, 404, 190, `<h3>${title}</h3><p>${text}</p>`);
  const qw = coverBig > 1.6 ? 640 : 430;
  pages.push(page(t("shapes"), shape(0, quiet(`left:${coverBig > 1.6 ? 60 : 88}px;top:${coverBig > 1.6 ? 110 : 58}px;width:${qw}px;height:${qw / coverBig}px`), t("s1"), t("s1t"), ink) +
    shape(1, `<div class="grid">${Array.from({ length: 12 }, (_, i) => `<i style="background:${i === 5 ? main : ink}"></i>`).join("")}</div>`, t("s2"), t("s2t"), soft) +
    shape(2, `<svg viewBox="0 0 404 318" width="404" height="318"><path d="M50 45H344L117 273H50Z" fill="${ink}"/><path d="M354 45V273H126Z" fill="${main}"/></svg>`, t("s3"), t("s3t"), soft)));

  const who = (k: "person" | "jobTitle" | "phone" | "email" | "address") => (input.contact[k] ? esc(input.contact[k]) : t(k));
  const bars = [46, 100, 100, 87, 100, 66].map((w, i) => `<i style="display:block;height:6px;margin-bottom:15px;width:${w}%;background:${mix(ink, "#FFFFFF", i ? 0.85 : 0.72)}"></i>`).join("");
  pages.push(page(t("card"), abs(X, 174, 455, 241, `<div style="padding:28px 30px">${full(230, 46)}<h3 style="margin-top:22px">${who("person")}</h3><small style="display:block;line-height:1.55">${who("jobTitle")}<br>${who("phone")}, ${who("email")}<br>${who("address")}</small></div>`, "background:#fff;overflow:hidden") +
    abs(X, 436, 455, 241, symbolOnDark(260, 125), `background:${ink}`, "mid") +
    abs(601, 174, 356, 503, `<div style="padding:30px;height:100%;box-sizing:border-box;position:relative">${full(190, 40)}<div style="position:absolute;left:30px;right:30px;top:208px">${bars}</div><i style="position:absolute;left:30px;right:30px;bottom:30px;height:8px;background:${main}"></i></div>`, "background:#fff") +
    abs(1006, 174, 353, 503, `<ul class="notes">${g.stationery_notes.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`, "display:flex;align-items:center"), soft));

  const wheel = (x: number) => `<circle cx="${x}" cy="380" r="47" fill="#1B2733"/><circle cx="${x}" cy="380" r="20" fill="#C3CAD1"/>`;
  pages.push(page(t("vehicle"), abs(X, 200, 740, 430, `<svg viewBox="0 0 740 430" width="740" height="430"><rect x="8" y="61" width="531" height="296" rx="7" fill="#fff" stroke="${line}" stroke-width="2"/><path d="M8 312H539V350q0 7-7 7H15q-7 0-7-7Z" fill="${main}"/><path d="M551 145H652q14 0 21 13L713 236q27 9 27 35V357H551Z" fill="${ink}"/><path d="M592 168H645q9 0 13 8L689 236H592Z" fill="#DDE5EC"/><rect x="8" y="357" width="732" height="17" fill="${mix(ink, "#000000", 0.25)}"/>${wheel(122)}${wheel(235)}${wheel(637)}</svg>
      <div class="abs mid" style="left:8px;top:80px;width:531px;height:145px">${full(440, 125)}</div><div class="abs mid" style="left:8px;top:232px;width:531px;height:64px;font-size:32px;font-weight:600;white-space:nowrap">${who("phone")}</div>`) +
    abs(904, 203, 455, 166, onDark(365, 92), `background:${ink};border-radius:10px`, "mid") + abs(904, 400, 144, 144, symbol(icon ? 88 : 108, 80), "background:#fff;border-radius:50%", "mid") +
    abs(1073, 410, 286, 130, `<h3>${t("dp")}</h3><p>${t("dpt")}</p>`, "display:flex;flex-direction:column;justify-content:center") +
    abs(904, 566, 455, 170, `<h3>${t("far")}</h3><p style="font-size:19px;line-height:1.4">${g.signage_notes.map(esc).join(" ")}</p>`), soft));

  const base = `${fileBase(input.company)}-logo`;
  const vec = logo.kind === "svg";
  const rows: [keyof typeof WORDS, string, string][] = [["f1", "PNG", `${base}-main.png`], ...(vec ? [["f2", "SVG", `${base}-main.svg`] as [keyof typeof WORDS, string, string]] : []),
    ...(logo.vector ? ([["f3", "PNG, SVG", `${base}-light`], ["f4", "PNG, SVG", `${base}-white`], ["f5", "SVG", `${base}-black.svg`]] as [keyof typeof WORDS, string, string][]) : []), ["f6", "PNG", `${base}-${icon ? "icon" : "main"}.png`]];
  pages.push(page(t("files"), abs(X, 174, 1262, 540, `<table><tr style="background:${ink};color:#fff"><th>${t("t1")}</th><th>${t("t2")}</th><th>${t("t3")}</th></tr>${rows.map(([w, f, name]) => `<tr><td>${t(w)}</td><td>${f}</td><td>${esc(name)}</td></tr>`).join("")}</table>${logo.vector ? "" : `<p style="margin-top:22px;font-weight:600">${t("needSvg")}.</p>`}<p style="margin-top:22px">${t("sample")}</p>`)));

  return `<!DOCTYPE html><html lang="${at === 1 ? "hi" : "en"}"><head><meta charset="utf-8"><title>${esc(input.company)} brand guide</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:">
<style>${fonts}
@page{size:${W}px ${H}px;margin:0}*{box-sizing:border-box}html,body{margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 22px/1.45 '${esc(body)}','Noto Sans Devanagari',Arial,sans-serif;color:${ink};width:${W}px}
section{position:relative;width:${W}px;height:${H}px;overflow:hidden;break-after:page;break-inside:avoid}section:last-child{break-after:auto}
h1,h3,h4,.cover,.aa,.abc,.h,.sh{font-family:'${esc(heading)}','Noto Sans Devanagari',Arial,sans-serif}
h1{position:absolute;left:97px;top:78px;margin:0;font-size:46px;line-height:1.35;font-weight:700;letter-spacing:-.01em;white-space:nowrap}
h3{margin:0;font-size:25px;line-height:1.35;font-weight:600}h4{margin:0 0 2px;font-size:20px;font-weight:600}p{margin:0;text-wrap:pretty;overflow-wrap:anywhere}small{font-size:18px}
footer{position:absolute;left:97px;bottom:45px;font-size:18px;opacity:.8}.abs{position:absolute}.mid{display:flex;align-items:center;justify-content:center}
.pic{display:inline-block;background:center/contain no-repeat;flex:none;vertical-align:middle}.plate{display:inline-flex;background:#fff;border-radius:10px;padding:14px 20px}.quiet{position:absolute}
.cover{font-size:78px;line-height:1.2;font-weight:700;letter-spacing:-.01em}.lead{font-size:25px;line-height:1.48;margin-top:16px}.block+.block{margin-top:30px}
.box{border:1.5px solid ${line};border-radius:12px;padding:18px 24px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden}.box .show{min-height:112px;display:flex;align-items:center;justify-content:center;margin-bottom:10px}.box p{font-size:19px;line-height:1.35}
.need{max-width:420px;font-size:17px!important;opacity:.85}.x{position:absolute;transform:translate(-50%,-50%);color:${btn};font-size:22px}
ul{margin:0;padding-left:22px;font-size:17px;line-height:1.5}.notes{font-size:22px;line-height:1.45}.notes li+li{margin-top:26px}
.swatch{border:1.5px solid;border-radius:12px;padding:26px 28px}.swatch small{display:block;line-height:1.35}.codes{position:absolute;left:28px;bottom:24px;font-size:19px;line-height:1.42}
.key{white-space:nowrap}.key i{display:inline-block;width:18px;height:18px;border-radius:4px;margin-right:10px;vertical-align:-2px}
.aa{font-size:200px;line-height:1.1;font-weight:700}.abc{font-size:50px;font-weight:600;margin:6px 0 18px}.h{font-size:44px;line-height:1.25;font-weight:700;margin:2px 0 24px}.sh{font-size:25px;font-weight:600;margin:2px 0 24px}
.grid{position:absolute;left:46px;top:42px;width:312px;height:234px;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
table{width:100%;border-collapse:collapse;font-size:21px}th,td{text-align:left;padding:10px 18px;border-bottom:1.5px solid ${line}}th{font-weight:600}
${css.join("\n")}
</style></head><body>${pages.join("\n")}</body></html>`;
}
