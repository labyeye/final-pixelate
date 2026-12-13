import fs from "fs";
import path from "path";
import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

const PAGE_W = 595.28; // A4 width pt
const PAGE_H = 841.89; // A4 height pt
const MARGIN_X = 42;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const HEADER_H = 62;
const TOP_Y = PAGE_H - HEADER_H - 26;
const BOTTOM_Y = 46;

const INK = rgb(0.07, 0.07, 0.07);
const MUTED = rgb(0.35, 0.35, 0.37);
const FAINT = rgb(0.58, 0.58, 0.6);
const BLUE = rgb(0.016, 0.294, 0.671); // #044bab
const BRIGHT_BLUE = rgb(0.145, 0.388, 0.922); // #2563EB
const ORANGE = rgb(0.953, 0.435, 0.129); // #F36F21
const BORDER = rgb(0.898, 0.906, 0.922); // #e5e7eb
const DARK_BORDER = rgb(0.16, 0.16, 0.18);
const ROW_ALT = rgb(0.98, 0.98, 0.98);
const WHITE = rgb(1, 1, 1);

function loadAsset(relPaths: string[]): Buffer | null {
  for (const rel of relPaths) {
    const full = path.join(process.cwd(), rel);
    if (fs.existsSync(full)) return fs.readFileSync(full);
  }
  return null;
}

function sanitizeText(raw: unknown): string {
  return String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\t/g, "  ")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
}

function wrapText(
  rawText: unknown,
  font: PDFFont,
  size: number,
  maxW: number,
): string[] {
  const text = sanitizeText(rawText);
  if (!text.trim()) return [];
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    for (const w of words) {
      const candidate = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, size) <= maxW) {
        line = candidate;
      } else {
        if (line) out.push(line);
        // Break extra-long unspaced tokens if wider than maxW
        if (font.widthOfTextAtSize(w, size) > maxW) {
          let chunk = "";
          for (const ch of w) {
            if (font.widthOfTextAtSize(chunk + ch, size) <= maxW) {
              chunk += ch;
            } else {
              if (chunk) out.push(chunk);
              chunk = ch;
            }
          }
          line = chunk;
        } else {
          line = w;
        }
      }
    }
    if (line) out.push(line);
  }
  return out;
}

export async function generateQuotationPdfBytes(
  quotation: any,
  client: any,
  settings: any,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  const regBytes = loadAsset(["public/fonts/NotoSans-Regular.ttf"]);
  const boldBytes = loadAsset(["public/fonts/NotoSans-Bold.ttf"]);
  if (!regBytes || !boldBytes) {
    throw new Error("PDF font files missing in public/fonts/");
  }

  const font = await doc.embedFont(regBytes, { subset: true });
  const bold = await doc.embedFont(boldBytes, { subset: true });

  const coverLogoBytes = loadAsset([
    "public/assets/images/Logo_Color_Name_Large.png",
    "src/assets/images/Logo_Color_Name_Large.png",
  ]);
  const headerLogoBytes = loadAsset([
    "public/assets/images/logo-transparent.png",
    "src/assets/images/logo-transparent.png",
  ]);
  const signBytes = loadAsset([
    "public/assets/images/sign.png",
    "src/assets/images/sign.png",
  ]);

  const coverLogo: PDFImage | null = coverLogoBytes
    ? await doc.embedPng(coverLogoBytes)
    : null;
  const headerLogo: PDFImage | null = headerLogoBytes
    ? await doc.embedPng(headerLogoBytes)
    : null;
  const signImg: PDFImage | null = signBytes
    ? await doc.embedPng(signBytes)
    : null;

  const clientName = sanitizeText(
    client?.businessName || client?.name || quotation?.clientName || "Valued Client",
  );
  const agencyName = sanitizeText(settings?.name || "Pixelate Nest");
  const generatedAt = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const formattedDate = new Date(quotation?.date || Date.now()).toLocaleDateString(
    "en-GB",
    { day: "2-digit", month: "long", year: "numeric" },
  );

  const services: any[] = Array.isArray(quotation?.services)
    ? quotation.services
    : [];
  const scope: string[] = Array.isArray(quotation?.scope) ? quotation.scope : [];
  const deliverables: string[] = Array.isArray(quotation?.deliverables)
    ? quotation.deliverables
    : [];
  const timeline: any[] = Array.isArray(quotation?.timeline)
    ? quotation.timeline
    : [];
  const modules: any[] = Array.isArray(quotation?.modules)
    ? quotation.modules
    : [];
  const terms: string[] = settings?.terms?.length
    ? settings.terms
    : [
        "Payment terms: 50% advance, 50% on completion",
        "Project timeline is subject to timely feedback and approvals",
        "Revisions beyond agreed scope will be charged separately",
        "All deliverables remain property of agency until full payment",
        "Client must provide necessary content and assets on time",
      ];

  const grandTotal = services.reduce(
    (s, i) => s + Number(i?.price || 0) * Number(i?.qty || 1),
    0,
  );

  // ── Helper to draw standard header on inner pages ──────────────────────────
  const drawHeader = (pg: PDFPage) => {
    const lineY = PAGE_H - HEADER_H;
    pg.drawRectangle({
      x: 0,
      y: lineY,
      width: PAGE_W,
      height: HEADER_H,
      color: WHITE,
    });
    pg.drawLine({
      start: { x: 0, y: lineY },
      end: { x: PAGE_W, y: lineY },
      thickness: 1.5,
      color: BORDER,
    });
    if (headerLogo) {
      const h = 32;
      const w = (headerLogo.width / headerLogo.height) * h;
      pg.drawImage(headerLogo, {
        x: MARGIN_X,
        y: lineY + (HEADER_H - h) / 2,
        width: w,
        height: h,
      });
    } else {
      pg.drawText(agencyName, {
        x: MARGIN_X,
        y: lineY + 24,
        size: 13,
        font: bold,
        color: BLUE,
      });
    }
    const cText = clientName.toUpperCase();
    const cw = bold.widthOfTextAtSize(cText, 9.5);
    pg.drawText(cText, {
      x: PAGE_W - MARGIN_X - cw,
      y: lineY + 33,
      size: 9.5,
      font: bold,
      color: INK,
    });
    const dText = `Generated: ${generatedAt}`;
    const dw = font.widthOfTextAtSize(dText, 8.5);
    pg.drawText(dText, {
      x: PAGE_W - MARGIN_X - dw,
      y: lineY + 20,
      size: 8.5,
      font,
      color: FAINT,
    });
  };

  // ── Page 1: Cover ──────────────────────────────────────────────────────────
  const cover = doc.addPage([PAGE_W, PAGE_H]);
  if (coverLogo) {
    const h = 50;
    const w = (coverLogo.width / coverLogo.height) * h;
    cover.drawImage(coverLogo, { x: 44, y: PAGE_H - 36 - h, width: w, height: h });
  }

  // Wordmark centered: Pixelate Nest
  const wmSize = 36;
  const parts: Array<{ text: string; color: ReturnType<typeof rgb> }> = [
    { text: "P", color: BRIGHT_BLUE },
    { text: "ixelate ", color: INK },
    { text: "N", color: ORANGE },
    { text: "est", color: INK },
  ];
  const wmTotalW = parts.reduce(
    (s, p) => s + bold.widthOfTextAtSize(p.text, wmSize),
    0,
  );
  let wmX = (PAGE_W - wmTotalW) / 2;
  let coverY = PAGE_H - 220;
  for (const p of parts) {
    cover.drawText(p.text, { x: wmX, y: coverY, size: wmSize, font: bold, color: p.color });
    wmX += bold.widthOfTextAtSize(p.text, wmSize);
  }
  coverY -= 46;

  // Quotation Title (centered)
  const titleLines = wrapText(quotation?.title || "Quotation", bold, 38, 440);
  for (const tl of titleLines.slice(0, 4)) {
    const tw = bold.widthOfTextAtSize(tl, 38);
    cover.drawText(tl, { x: (PAGE_W - tw) / 2, y: coverY, size: 38, font: bold, color: INK });
    coverY -= 44;
  }

  if (quotation?.subtitle) {
    coverY -= 4;
    for (const sl of wrapText(quotation.subtitle, font, 12.5, 420).slice(0, 2)) {
      const sw = font.widthOfTextAtSize(sl, 12.5);
      cover.drawText(sl, { x: (PAGE_W - sw) / 2, y: coverY, size: 12.5, font, color: FAINT });
      coverY -= 18;
    }
  }

  // Prepared For + Client Name
  const prepY = Math.min(coverY - 70, 260);
  const prepLabel = "Prepared For";
  const plw = font.widthOfTextAtSize(prepLabel, 18);
  cover.drawText(prepLabel, { x: (PAGE_W - plw) / 2, y: prepY, size: 18, font, color: INK });

  let cSize = 28;
  while (bold.widthOfTextAtSize(clientName, cSize) > 460 && cSize > 16) cSize -= 1;
  const cnw = bold.widthOfTextAtSize(clientName, cSize);
  cover.drawText(clientName, { x: (PAGE_W - cnw) / 2, y: prepY - 38, size: cSize, font: bold, color: INK });

  const fdw = font.widthOfTextAtSize(formattedDate, 14);
  cover.drawText(formattedDate, { x: (PAGE_W - fdw) / 2, y: 46, size: 14, font, color: INK });

  // ── Content page state & TOC tracking ──────────────────────────────────────
  let page!: PDFPage;
  let y = TOP_Y;
  const innerPages: PDFPage[] = [];
  const tocEntries: { title: string; page: number }[] = [];

  const newInnerPage = () => {
    page = doc.addPage([PAGE_W, PAGE_H]);
    drawHeader(page);
    innerPages.push(page);
    y = TOP_Y;
  };
  const ensure = (needed: number) => {
    if (y - needed < BOTTOM_Y) newInnerPage();
  };
  const currentContentPageNum = () => doc.getPageCount() + 1; // +1 reserves Page 2 for TOC

  const drawSectionHead = (title: string) => {
    ensure(48);
    page.drawText("SECTION", { x: MARGIN_X, y, size: 8.5, font: bold, color: ORANGE });
    y -= 20;
    page.drawText(title, { x: MARGIN_X, y, size: 18, font: bold, color: INK });
    y -= 18;
  };

  // ── Section: About Us ──────────────────────────────────────────────────────
  newInnerPage();
  tocEntries.push({ title: "About Us", page: currentContentPageNum() });
  page.drawText(`About ${agencyName}`, { x: MARGIN_X, y: y - 4, size: 24, font: bold, color: INK });
  y -= 32;

  const intro =
    "In 2026, Pixelate Nest was founded with a clear mission: to help ambitious brands navigate the digital world with confidence. We started by combining our passions for cinematic storytelling and cutting-edge web technology, creating a single, integrated agency where creative ideas can truly take flight.";
  for (const l of wrapText(intro, font, 10, CONTENT_W)) {
    ensure(15);
    page.drawText(l, { x: MARGIN_X, y, size: 10, font, color: MUTED });
    y -= 15;
  }
  y -= 10;

  if (settings?.aboutUs) {
    const abLines = wrapText(settings.aboutUs, font, 10, CONTENT_W - 14);
    ensure(abLines.length * 15 + 12);
    const barTop = y + 9;
    for (const l of abLines) {
      page.drawText(l, { x: MARGIN_X + 12, y, size: 10, font, color: MUTED });
      y -= 15;
    }
    page.drawLine({
      start: { x: MARGIN_X, y: barTop },
      end: { x: MARGIN_X, y: y + 10 },
      thickness: 2.5,
      color: ORANGE,
    });
    y -= 12;
  }

  // Mission / Vision / Goal 3 cards
  const mvg = [
    {
      label: "MISSION",
      text:
        settings?.mission ||
        "To deliver exceptional digital solutions that exceed client expectations.",
    },
    {
      label: "VISION",
      text:
        settings?.vision ||
        "To be the leading creative digital agency transforming businesses globally.",
    },
    {
      label: "GOAL",
      text:
        settings?.goal ||
        "To empower 1000+ businesses with cutting-edge digital solutions.",
    },
  ];
  const cardGap = 10;
  const cardW = (CONTENT_W - cardGap * 2) / 3;
  const mvgWrapped = mvg.map((m) => ({
    label: m.label,
    lines: wrapText(m.text, font, 9, cardW - 20),
  }));
  const maxMvgLines = Math.max(...mvgWrapped.map((m) => m.lines.length), 2);
  const mvgBoxH = 34 + maxMvgLines * 13 + 10;
  ensure(mvgBoxH + 16);
  mvgWrapped.forEach((m, idx) => {
    const cx = MARGIN_X + idx * (cardW + cardGap);
    page.drawRectangle({
      x: cx,
      y: y - mvgBoxH,
      width: cardW,
      height: mvgBoxH,
      borderWidth: 1,
      borderColor: DARK_BORDER,
      color: WHITE,
    });
    page.drawText(m.label, {
      x: cx + 10,
      y: y - 18,
      size: 8.5,
      font: bold,
      color: INK,
    });
    let ly = y - 34;
    for (const l of m.lines) {
      page.drawText(l, { x: cx + 10, y: ly, size: 9, font, color: INK });
      ly -= 13;
    }
  });
  y -= mvgBoxH + 18;

  // Contact box
  const contacts = [
    { label: "EMAIL", value: sanitizeText(settings?.email || "info@pixelatenest.com") },
    { label: "PHONE", value: sanitizeText(settings?.phone || "+91 XXXXXXXXXX") },
    {
      label: "ADDRESS",
      value: sanitizeText(settings?.address || "Kala Bhawan, Muzaffarpur, Bihar"),
    },
    { label: "WEBSITE", value: sanitizeText(settings?.website || "www.pixelatenest.com") },
  ];
  const contactBoxH = 128;
  ensure(contactBoxH);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - contactBoxH,
    width: CONTENT_W,
    height: contactBoxH,
    borderWidth: 1,
    borderColor: DARK_BORDER,
    color: WHITE,
  });
  page.drawLine({
    start: { x: MARGIN_X + 14, y: y - 14 },
    end: { x: MARGIN_X + 14, y: y - 28 },
    thickness: 2.5,
    color: BLUE,
  });
  page.drawText("CONTACT", { x: MARGIN_X + 24, y: y - 24, size: 9.5, font: bold, color: INK });
  contacts.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGIN_X + 16 + col * ((CONTENT_W - 32) / 2);
    const cy = y - 48 - row * 38;
    page.drawText(c.label, { x: cx, y: cy, size: 8.5, font: bold, color: INK });
    for (const l of wrapText(c.value, font, 9.5, (CONTENT_W - 44) / 2).slice(0, 2)) {
      page.drawText(l, { x: cx, y: cy - 13, size: 9.5, font, color: INK });
    }
  });

  // ── Section: Client Information ────────────────────────────────────────────
  newInnerPage();
  tocEntries.push({ title: "Client Information", page: currentContentPageNum() });
  drawSectionHead("Client Information");

  const addrLines = client?.address
    ? wrapText(client.address, font, 9.5, CONTENT_W - 28)
    : [];
  const infoH = 66 + (addrLines.length ? 22 + addrLines.length * 13 : 0);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - infoH,
    width: CONTENT_W,
    height: infoH,
    borderWidth: 1,
    borderColor: BORDER,
    color: ROW_ALT,
  });
  const col3W = (CONTENT_W - 28) / 3;
  [
    { label: "CLIENT NAME", val: sanitizeText(client?.name || clientName), isBold: true },
    { label: "EMAIL", val: sanitizeText(client?.email || "N/A"), isBold: false },
    { label: "PHONE", val: sanitizeText(client?.phone || "N/A"), isBold: false },
  ].forEach((c, idx) => {
    const cx = MARGIN_X + 14 + idx * col3W;
    page.drawText(c.label, { x: cx, y: y - 20, size: 8, font: bold, color: INK });
    const vLine = wrapText(c.val, c.isBold ? bold : font, 10, col3W - 8)[0] || "N/A";
    page.drawText(vLine, { x: cx, y: y - 36, size: 10, font: c.isBold ? bold : font, color: INK });
  });
  if (addrLines.length) {
    page.drawText("ADDRESS", { x: MARGIN_X + 14, y: y - 60, size: 8, font: bold, color: INK });
    let ay = y - 74;
    for (const al of addrLines) {
      page.drawText(al, { x: MARGIN_X + 14, y: ay, size: 9.5, font, color: INK });
      ay -= 13;
    }
  }
  y -= infoH + 20;

  if (quotation?.objective) {
    drawSectionHead("Project Objective");
    for (const l of wrapText(quotation.objective, font, 10, CONTENT_W)) {
      ensure(15);
      page.drawText(l, { x: MARGIN_X, y, size: 10, font, color: MUTED });
      y -= 15;
    }
    y -= 14;
  }

  if (quotation?.purpose) {
    drawSectionHead("Purpose");
    for (const l of wrapText(quotation.purpose, font, 10, CONTENT_W)) {
      ensure(15);
      page.drawText(l, { x: MARGIN_X, y, size: 10, font, color: MUTED });
      y -= 15;
    }
  }

  // ── Conditional Section: Scope of Work ─────────────────────────────────────
  if (scope.length > 0) {
    newInnerPage();
    tocEntries.push({ title: "Scope of Work", page: currentContentPageNum() });
    drawSectionHead("Scope of Work");

    for (let idx = 0; idx < scope.length; idx++) {
      const lines = wrapText(scope[idx], font, 9.5, CONTENT_W - 46);
      const rowH = Math.max(26, lines.length * 14 + 12);
      ensure(rowH);
      page.drawRectangle({
        x: MARGIN_X,
        y: y - rowH,
        width: CONTENT_W,
        height: rowH,
        borderWidth: 0.75,
        borderColor: BORDER,
        color: idx % 2 === 0 ? WHITE : ROW_ALT,
      });
      page.drawText(`${String(idx + 1).padStart(2, "0")}.`, {
        x: MARGIN_X + 12,
        y: y - 16,
        size: 9.5,
        font: bold,
        color: ORANGE,
      });
      let ly = y - 16;
      for (const l of lines) {
        page.drawText(l, { x: MARGIN_X + 36, y: ly, size: 9.5, font, color: INK });
        ly -= 14;
      }
      y -= rowH;
    }
  }

  // ── Section: Deliverables & Services ───────────────────────────────────────
  newInnerPage();
  tocEntries.push({ title: "Deliverables & Services", page: currentContentPageNum() });

  if (deliverables.length > 0) {
    drawSectionHead("Deliverables");
    for (let idx = 0; idx < deliverables.length; idx++) {
      const lines = wrapText(deliverables[idx], font, 9.5, CONTENT_W - 40);
      const rowH = Math.max(24, lines.length * 14 + 10);
      ensure(rowH);
      page.drawRectangle({
        x: MARGIN_X,
        y: y - rowH,
        width: CONTENT_W,
        height: rowH,
        borderWidth: 0.75,
        borderColor: BORDER,
        color: idx % 2 === 0 ? WHITE : ROW_ALT,
      });
      page.drawText("✓", {
        x: MARGIN_X + 12,
        y: y - 15,
        size: 10,
        font: bold,
        color: ORANGE,
      });
      let ly = y - 15;
      for (const l of lines) {
        page.drawText(l, { x: MARGIN_X + 28, y: ly, size: 9.5, font, color: INK });
        ly -= 14;
      }
      y -= rowH;
    }
    y -= 20;
  }

  if (services.length > 0) {
    drawSectionHead("Services Breakdown");
    const cQty = 45;
    const cPrice = 95;
    const cTotal = 100;
    const cSvc = CONTENT_W - cQty - cPrice - cTotal;

    const drawSvcHeader = () => {
      ensure(32);
      page.drawRectangle({
        x: MARGIN_X,
        y: y - 28,
        width: CONTENT_W,
        height: 28,
        borderWidth: 1.5,
        borderColor: INK,
        color: WHITE,
      });
      page.drawText("SERVICE", { x: MARGIN_X + 10, y: y - 18, size: 9, font: bold, color: INK });
      const qw = bold.widthOfTextAtSize("QTY", 9);
      page.drawText("QTY", { x: MARGIN_X + cSvc + (cQty - qw) / 2, y: y - 18, size: 9, font: bold, color: INK });
      const pw = bold.widthOfTextAtSize("PRICE", 9);
      page.drawText("PRICE", { x: MARGIN_X + cSvc + cQty + cPrice - pw - 8, y: y - 18, size: 9, font: bold, color: INK });
      const tw = bold.widthOfTextAtSize("TOTAL", 9);
      page.drawText("TOTAL", { x: MARGIN_X + CONTENT_W - tw - 10, y: y - 18, size: 9, font: bold, color: INK });
      y -= 28;
    };

    drawSvcHeader();

    for (let idx = 0; idx < services.length; idx++) {
      const item = services[idx];
      const qty = Number(item?.qty || 1);
      const price = Number(item?.price || 0);
      const total = price * qty;
      const nameLines = wrapText(item?.serviceName || "Service", bold, 9.5, cSvc - 16);
      const rowH = Math.max(26, nameLines.length * 14 + 12);
      if (y - rowH < BOTTOM_Y) {
        newInnerPage();
        drawSvcHeader();
      }
      page.drawRectangle({
        x: MARGIN_X,
        y: y - rowH,
        width: CONTENT_W,
        height: rowH,
        borderWidth: 0.5,
        borderColor: BORDER,
        color: idx % 2 === 0 ? WHITE : ROW_ALT,
      });
      let ly = y - 16;
      for (const nl of nameLines) {
        page.drawText(nl, { x: MARGIN_X + 10, y: ly, size: 9.5, font: bold, color: INK });
        ly -= 14;
      }
      const qStr = String(qty);
      const qStrW = font.widthOfTextAtSize(qStr, 9.5);
      page.drawText(qStr, {
        x: MARGIN_X + cSvc + (cQty - qStrW) / 2,
        y: y - 16,
        size: 9.5,
        font,
        color: MUTED,
      });
      const pStr = `Rs.${price.toLocaleString("en-IN")}`;
      const pStrW = font.widthOfTextAtSize(pStr, 9.5);
      page.drawText(pStr, {
        x: MARGIN_X + cSvc + cQty + cPrice - pStrW - 8,
        y: y - 16,
        size: 9.5,
        font,
        color: MUTED,
      });
      const tStr = `Rs.${total.toLocaleString("en-IN")}`;
      const tStrW = bold.widthOfTextAtSize(tStr, 9.5);
      page.drawText(tStr, {
        x: MARGIN_X + CONTENT_W - tStrW - 10,
        y: y - 16,
        size: 9.5,
        font: bold,
        color: INK,
      });
      y -= rowH;
    }

    ensure(34);
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: MARGIN_X + CONTENT_W, y },
      thickness: 1.5,
      color: INK,
    });
    const gtStr = `Rs.${grandTotal.toLocaleString("en-IN")}`;
    const gtW = bold.widthOfTextAtSize(gtStr, 13);
    page.drawText(gtStr, {
      x: MARGIN_X + CONTENT_W - gtW - 10,
      y: y - 22,
      size: 13,
      font: bold,
      color: INK,
    });
    const lblStr = "GRAND TOTAL";
    const lblW = bold.widthOfTextAtSize(lblStr, 10);
    page.drawText(lblStr, {
      x: MARGIN_X + CONTENT_W - gtW - lblW - 26,
      y: y - 21,
      size: 10,
      font: bold,
      color: INK,
    });
  }

  // ── Section: Project Timeline ──────────────────────────────────────────────
  newInnerPage();
  tocEntries.push({ title: "Project Timeline", page: currentContentPageNum() });
  drawSectionHead("Project Timeline");

  const tPhaseW = 135;
  const tDurW = 95;
  const tDescW = CONTENT_W - tPhaseW - tDurW;

  const drawTimelineHeader = () => {
    ensure(28);
    page.drawText("PHASE", { x: MARGIN_X + 10, y: y - 16, size: 9, font: bold, color: INK });
    page.drawText("DESCRIPTION", { x: MARGIN_X + tPhaseW + 8, y: y - 16, size: 9, font: bold, color: INK });
    const dw = bold.widthOfTextAtSize("DURATION", 9);
    page.drawText("DURATION", { x: MARGIN_X + CONTENT_W - dw - 10, y: y - 16, size: 9, font: bold, color: INK });
    page.drawLine({
      start: { x: MARGIN_X, y: y - 24 },
      end: { x: MARGIN_X + CONTENT_W, y: y - 24 },
      thickness: 1.5,
      color: INK,
    });
    y -= 24;
  };

  drawTimelineHeader();

  for (let idx = 0; idx < timeline.length; idx++) {
    const item = timeline[idx];
    const pLines = wrapText(item?.phase || "", bold, 9.5, tPhaseW - 16);
    const dLines = wrapText(item?.description || "", font, 9.5, tDescW - 16);
    const durLines = wrapText(item?.duration || "", bold, 9.5, tDurW - 14);
    const maxL = Math.max(pLines.length, dLines.length, durLines.length, 1);
    const rowH = Math.max(26, maxL * 14 + 12);
    if (y - rowH < BOTTOM_Y) {
      newInnerPage();
      drawTimelineHeader();
    }
    page.drawRectangle({
      x: MARGIN_X,
      y: y - rowH,
      width: CONTENT_W,
      height: rowH,
      borderWidth: 0.5,
      borderColor: BORDER,
      color: idx % 2 === 0 ? WHITE : ROW_ALT,
    });
    let ly = y - 16;
    for (const pl of pLines) {
      page.drawText(pl, { x: MARGIN_X + 10, y: ly, size: 9.5, font: bold, color: INK });
      ly -= 14;
    }
    ly = y - 16;
    for (const dl of dLines) {
      page.drawText(dl, { x: MARGIN_X + tPhaseW + 8, y: ly, size: 9.5, font, color: MUTED });
      ly -= 14;
    }
    ly = y - 16;
    for (const dr of durLines) {
      const drW = bold.widthOfTextAtSize(dr, 9.5);
      page.drawText(dr, { x: MARGIN_X + CONTENT_W - drW - 10, y: ly, size: 9.5, font: bold, color: ORANGE });
      ly -= 14;
    }
    y -= rowH;
  }

  // ── Conditional Section: Modules & Features ────────────────────────────────
  if (modules.length > 0) {
    newInnerPage();
    tocEntries.push({ title: "Modules & Features", page: currentContentPageNum() });
    drawSectionHead("Modules & Features");

    const modGap = 10;
    const modW = (CONTENT_W - modGap) / 2;
    for (let i = 0; i < modules.length; i += 2) {
      const pair = modules.slice(i, i + 2);
      const prepared = pair.map((m) => ({
        nameLines: wrapText(m?.moduleName || "Module", bold, 10, modW - 86),
        descLines: wrapText(m?.description || "", font, 9, modW - 22),
        status: sanitizeText(m?.status || "Planned"),
      }));
      const maxH = Math.max(
        ...prepared.map(
          (p) => 16 + p.nameLines.length * 14 + p.descLines.length * 13 + 12,
        ),
        62,
      );
      ensure(maxH + 10);

      prepared.forEach((p, colIdx) => {
        const mx = MARGIN_X + colIdx * (modW + modGap);
        page.drawRectangle({
          x: mx,
          y: y - maxH,
          width: modW,
          height: maxH,
          borderWidth: 1,
          borderColor: BORDER,
          color: WHITE,
        });

        const badgeBg =
          p.status === "Completed"
            ? INK
            : p.status === "Ongoing"
              ? BLUE
              : rgb(0.95, 0.96, 0.97);
        const badgeFg = p.status === "Planned" ? INK : WHITE;
        const stUpper = p.status.toUpperCase();
        const bTextW = bold.widthOfTextAtSize(stUpper, 7.5);
        const badgeW = bTextW + 12;
        page.drawRectangle({
          x: mx + modW - badgeW - 10,
          y: y - 22,
          width: badgeW,
          height: 15,
          color: badgeBg,
        });
        page.drawText(stUpper, {
          x: mx + modW - badgeW - 4,
          y: y - 17,
          size: 7.5,
          font: bold,
          color: badgeFg,
        });

        let ly = y - 18;
        for (const nl of p.nameLines) {
          page.drawText(nl, { x: mx + 11, y: ly, size: 10, font: bold, color: INK });
          ly -= 14;
        }
        ly -= 4;
        for (const dl of p.descLines) {
          page.drawText(dl, { x: mx + 11, y: ly, size: 9, font, color: MUTED });
          ly -= 13;
        }
      });

      y -= maxH + 10;
    }
  }

  // ── Final Section: Terms & Conditions + Signatures ─────────────────────────
  newInnerPage();
  tocEntries.push({ title: "Terms & Conditions", page: currentContentPageNum() });

  if (quotation?.paymentTerms || quotation?.notes) {
    drawSectionHead("Additional Information");
    const ptLines = quotation?.paymentTerms
      ? wrapText(quotation.paymentTerms, font, 9.5, CONTENT_W - 28)
      : [];
    const nLines = quotation?.notes
      ? wrapText(quotation.notes, font, 9.5, CONTENT_W - 28)
      : [];
    const boxH =
      18 +
      (ptLines.length ? 16 + ptLines.length * 14 + 6 : 0) +
      (nLines.length ? 16 + nLines.length * 14 : 0);
    ensure(boxH + 12);
    page.drawRectangle({
      x: MARGIN_X,
      y: y - boxH,
      width: CONTENT_W,
      height: boxH,
      borderWidth: 1,
      borderColor: BORDER,
      color: ROW_ALT,
    });
    let by = y - 18;
    if (ptLines.length) {
      page.drawText("PAYMENT TERMS", { x: MARGIN_X + 14, y: by, size: 8, font: bold, color: FAINT });
      by -= 14;
      for (const l of ptLines) {
        page.drawText(l, { x: MARGIN_X + 14, y: by, size: 9.5, font, color: MUTED });
        by -= 14;
      }
      by -= 6;
    }
    if (nLines.length) {
      page.drawText("NOTES", { x: MARGIN_X + 14, y: by, size: 8, font: bold, color: FAINT });
      by -= 14;
      for (const l of nLines) {
        page.drawText(l, { x: MARGIN_X + 14, y: by, size: 9.5, font, color: MUTED });
        by -= 14;
      }
    }
    y -= boxH + 18;
  }

  drawSectionHead("Terms & Conditions");
  const termEntries = terms.map((t, idx) => ({
    num: `${idx + 1}.`,
    lines: wrapText(t, font, 9.5, CONTENT_W - 44),
  }));
  const termsTotalH =
    18 + termEntries.reduce((s, e) => s + Math.max(1, e.lines.length) * 14 + 4, 0);
  ensure(termsTotalH + 140);
  page.drawRectangle({
    x: MARGIN_X,
    y: y - termsTotalH,
    width: CONTENT_W,
    height: termsTotalH,
    borderWidth: 1,
    borderColor: BORDER,
    color: ROW_ALT,
  });
  let ty = y - 18;
  for (const te of termEntries) {
    page.drawText(te.num, { x: MARGIN_X + 14, y: ty, size: 9.5, font: bold, color: ORANGE });
    for (const l of te.lines) {
      page.drawText(l, { x: MARGIN_X + 30, y: ty, size: 9.5, font, color: MUTED });
      ty -= 14;
    }
    ty -= 4;
  }

  // Signature block + footer at bottom of final page
  ensure(150);
  const sigTop = 165;
  page.drawLine({
    start: { x: MARGIN_X, y: sigTop },
    end: { x: PAGE_W - MARGIN_X, y: sigTop },
    thickness: 1.5,
    color: INK,
  });

  const colW = (CONTENT_W - 36) / 2;
  if (signImg) {
    const sh = 40;
    const sw = (signImg.width / signImg.height) * sh;
    page.drawImage(signImg, { x: MARGIN_X, y: sigTop - 52, width: sw, height: sh });
  }
  const lineY = sigTop - 58;
  page.drawLine({
    start: { x: MARGIN_X, y: lineY },
    end: { x: MARGIN_X + colW, y: lineY },
    thickness: 1,
    color: INK,
  });
  page.drawText("AUTHORIZED SIGNATORY", { x: MARGIN_X, y: lineY - 14, size: 8.5, font: bold, color: INK });
  page.drawText(agencyName, { x: MARGIN_X, y: lineY - 28, size: 9, font, color: MUTED });

  const rightX = MARGIN_X + colW + 36;
  page.drawLine({
    start: { x: rightX, y: lineY },
    end: { x: PAGE_W - MARGIN_X, y: lineY },
    thickness: 1,
    color: INK,
  });
  page.drawText("CLIENT SIGNATURE", { x: rightX, y: lineY - 14, size: 8.5, font: bold, color: INK });
  page.drawText(clientName, { x: rightX, y: lineY - 28, size: 9, font, color: MUTED });
  page.drawText("Date: __________________", { x: rightX, y: lineY - 41, size: 8, font, color: FAINT });

  // Footer strip
  page.drawLine({
    start: { x: MARGIN_X, y: 54 },
    end: { x: PAGE_W - MARGIN_X, y: 54 },
    thickness: 0.75,
    color: BORDER,
  });
  const ft1 = sanitizeText(
    settings?.footerText || `© 2026 ${agencyName}. All Rights Reserved.`,
  );
  const ft1W = font.widthOfTextAtSize(ft1, 8.5);
  page.drawText(ft1, { x: (PAGE_W - ft1W) / 2, y: 40, size: 8.5, font, color: FAINT });
  const ft2 = `${sanitizeText(settings?.phone || "+91 84069 12345")} | ${sanitizeText(settings?.email || "support@pixelatenest.com")} | ${sanitizeText(settings?.website || "www.pixelatenest.com")}`;
  const ft2W = font.widthOfTextAtSize(ft2, 8);
  page.drawText(ft2, { x: (PAGE_W - ft2W) / 2, y: 28, size: 8, font, color: FAINT });

  // ── Insert Page 2: Table of Contents ───────────────────────────────────────
  const tocPage = doc.insertPage(1, [PAGE_W, PAGE_H]);
  drawHeader(tocPage);
  let tocY = TOP_Y - 12;
  tocPage.drawText("CONTENTS", { x: MARGIN_X, y: tocY, size: 9, font: bold, color: BLUE });
  tocY -= 28;
  tocPage.drawText("Table of Contents", { x: MARGIN_X, y: tocY, size: 26, font: bold, color: INK });
  tocY -= 32;

  for (let idx = 0; idx < tocEntries.length; idx++) {
    const entry = tocEntries[idx];
    const rowH = 38;
    tocPage.drawRectangle({
      x: MARGIN_X,
      y: tocY - rowH,
      width: CONTENT_W,
      height: rowH,
      borderWidth: 1,
      borderColor: INK,
      color: WHITE,
    });
    tocPage.drawRectangle({
      x: MARGIN_X + 12,
      y: tocY - rowH + 8,
      width: 22,
      height: 22,
      borderWidth: 0.75,
      borderColor: BORDER,
      color: WHITE,
    });
    const numStr = String(idx + 1).padStart(2, "0");
    tocPage.drawText(numStr, {
      x: MARGIN_X + 17,
      y: tocY - rowH + 15,
      size: 9,
      font: bold,
      color: INK,
    });
    tocPage.drawText(entry.title, {
      x: MARGIN_X + 46,
      y: tocY - rowH + 14,
      size: 11,
      font: bold,
      color: INK,
    });
    const pStr = String(entry.page);
    const pStrW = bold.widthOfTextAtSize(pStr, 11);
    tocPage.drawText(pStr, {
      x: PAGE_W - MARGIN_X - pStrW - 14,
      y: tocY - rowH + 14,
      size: 11,
      font: bold,
      color: INK,
    });
    const dotsStart = MARGIN_X + 54 + bold.widthOfTextAtSize(entry.title, 11);
    const dotsEnd = PAGE_W - MARGIN_X - pStrW - 24;
    if (dotsEnd > dotsStart + 10) {
      tocPage.drawLine({
        start: { x: dotsStart, y: tocY - rowH + 17 },
        end: { x: dotsEnd, y: tocY - rowH + 17 },
        thickness: 1,
        dashArray: [2, 3],
        color: INK,
      });
    }
    tocY -= rowH;
  }

  // ── Draw page numbers on all inner pages (2 .. totalPages) ──────────────────
  const allPages = doc.getPages();
  const totalPages = allPages.length;
  for (let i = 1; i < totalPages; i++) {
    const p = allPages[i];
    const label = `${i + 1} / ${totalPages}`;
    const lw = bold.widthOfTextAtSize(label, 8.5);
    p.drawText(label, {
      x: PAGE_W - MARGIN_X - lw,
      y: 16,
      size: 8.5,
      font: bold,
      color: FAINT,
    });
  }

  doc.setTitle(`${quotation?.quoteId || "Quotation"} - ${quotation?.title || "Pixelate Nest"}`);
  doc.setAuthor(agencyName);
  return doc.save();
}
