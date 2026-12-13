import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
  Font,
} from "@react-pdf/renderer";
import fs from "fs";
import path from "path";

let fontsRegistered = false;
function ensureFonts(): string {
  if (!fontsRegistered) {
    const regPath = path.join(process.cwd(), "public/fonts/NotoSans-Regular.ttf");
    const boldPath = path.join(process.cwd(), "public/fonts/NotoSans-Bold.ttf");
    if (fs.existsSync(regPath) && fs.existsSync(boldPath)) {
      Font.register({
        family: "NotoSans",
        fonts: [
          { src: regPath, fontWeight: "normal" },
          { src: boldPath, fontWeight: "bold" },
        ],
      });
      fontsRegistered = true;
      return "NotoSans";
    }
  }
  return fontsRegistered ? "NotoSans" : "Helvetica";
}

function loadImageDataUri(fileName: string): string | null {
  const candidates = [
    path.join(process.cwd(), "public/assets/images", fileName),
    path.join(process.cwd(), "src/assets/images", fileName),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const ext = path.extname(fileName).slice(1) || "png";
      return `data:image/${ext};base64,${fs.readFileSync(p).toString("base64")}`;
    }
  }
  return null;
}

export interface QuotationPDFProps {
  quotation: any;
  client: any;
  settings: any;
}

const BLUE = "#044bab";
const BRIGHT_BLUE = "#2563EB";
const ORANGE = "#F36F21";
const INK = "#111111";
const MUTED = "#555555";
const BORDER = "#e5e7eb";

const S = StyleSheet.create({
  coverPage: {
    backgroundColor: "#ffffff",
    paddingTop: 120,
    paddingBottom: 48,
    paddingHorizontal: 56,
    alignItems: "center",
    justifyContent: "space-between",
    position: "relative",
  },
  coverLogoWrap: {
    position: "absolute",
    top: 32,
    left: 44,
  },
  coverLogo: {
    width: 160,
    height: 54,
    objectFit: "contain",
  },
  coverCenter: {
    alignItems: "center",
    maxWidth: 440,
    marginTop: 28,
  },
  brandWordmark: {
    fontSize: 38,
    fontWeight: "bold",
    marginBottom: 14,
    letterSpacing: 1,
  },
  coverTitle: {
    fontSize: 44,
    fontWeight: "bold",
    color: INK,
    textAlign: "center",
    lineHeight: 1.08,
    marginBottom: 18,
  },
  coverSubtitle: {
    fontSize: 13,
    color: "#777777",
    textAlign: "center",
    marginBottom: 20,
  },
  preparedLabel: {
    fontSize: 20,
    color: "#000000",
    marginTop: 110,
    marginBottom: 8,
    letterSpacing: 1.5,
  },
  preparedClient: {
    fontSize: 30,
    fontWeight: "bold",
    color: INK,
    textAlign: "center",
  },
  coverDate: {
    fontSize: 14,
    color: "#000000",
    letterSpacing: 1,
  },

  innerPage: {
    backgroundColor: "#ffffff",
    paddingTop: 84,
    paddingBottom: 44,
    paddingHorizontal: 40,
    fontSize: 10,
    color: INK,
  },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 64,
    borderBottomWidth: 1.5,
    borderBottomColor: BORDER,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 40,
    backgroundColor: "#ffffff",
  },
  headerLogo: {
    width: 110,
    height: 34,
    objectFit: "contain",
  },
  headerRight: {
    alignItems: "flex-end",
  },
  headerClient: {
    fontSize: 10,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: INK,
  },
  headerDate: {
    fontSize: 8.5,
    color: "#777777",
    marginTop: 2,
  },
  pageNum: {
    position: "absolute",
    bottom: 16,
    right: 40,
    fontSize: 9,
    fontWeight: "bold",
    color: "#999999",
    letterSpacing: 1,
  },

  sectionEyebrow: {
    fontSize: 8.5,
    fontWeight: "bold",
    color: ORANGE,
    letterSpacing: 1.5,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: INK,
    marginBottom: 12,
  },
  tocRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderWidth: 1,
    borderColor: "#111111",
  },
  tocNumBox: {
    width: 26,
    height: 26,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  tocNumText: {
    fontSize: 9.5,
    fontWeight: "bold",
    color: "#000000",
  },
  tocTitle: {
    fontSize: 11.5,
    fontWeight: "bold",
    color: INK,
  },
  tocDots: {
    flex: 1,
    borderBottomWidth: 1.5,
    borderBottomStyle: "dotted",
    borderBottomColor: "#000000",
    marginHorizontal: 10,
    height: 4,
  },
  tocPage: {
    fontSize: 11,
    fontWeight: "bold",
    color: INK,
  },

  grid3: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
    marginBottom: 16,
  },
  mvgCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    padding: 12,
    backgroundColor: "#ffffff",
  },
  mvgLabel: {
    fontSize: 9,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#000000",
    marginBottom: 6,
  },
  mvgText: {
    fontSize: 9.5,
    color: "#222222",
    lineHeight: 1.45,
  },

  contactBox: {
    borderWidth: 1,
    borderColor: "#2a2a2a",
    padding: 16,
  },
  contactHeadingWrap: {
    borderLeftWidth: 3,
    borderLeftColor: BLUE,
    paddingLeft: 10,
    marginBottom: 12,
  },
  contactHeading: {
    fontSize: 9.5,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  contactGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  contactItem: {
    width: "47%",
  },
  infoBox: {
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#fafafa",
    padding: 16,
    marginBottom: 18,
  },
  infoRow3: {
    flexDirection: "row",
    gap: 12,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 8.5,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    color: "#000000",
    marginBottom: 3,
  },
  infoVal: {
    fontSize: 10.5,
    color: "#222222",
    fontWeight: "bold",
  },
  bodyPara: {
    fontSize: 10.5,
    color: "#444444",
    lineHeight: 1.6,
    marginBottom: 16,
  },

  listBox: {
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 18,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  listNum: {
    width: 24,
    fontSize: 9.5,
    fontWeight: "bold",
    color: ORANGE,
  },
  listText: {
    flex: 1,
    fontSize: 10,
    color: "#333333",
    lineHeight: 1.45,
  },

  table: {
    width: "100%",
    marginBottom: 14,
  },
  tableHead: {
    flexDirection: "row",
    borderWidth: 1.5,
    borderColor: INK,
    backgroundColor: "#ffffff",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  tableTh: {
    fontSize: 9.5,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    color: "#000000",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  tableFoot: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderTopWidth: 1.5,
    borderTopColor: INK,
  },

  modGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  modCard: {
    width: "48.5%",
    borderWidth: 1,
    borderColor: BORDER,
    padding: 12,
  },
  modHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 6,
    gap: 6,
  },
  modTitle: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: "bold",
    color: INK,
  },
  modBadge: {
    fontSize: 8,
    fontWeight: "bold",
    textTransform: "uppercase",
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  modDesc: {
    fontSize: 9.5,
    color: MUTED,
    lineHeight: 1.4,
  },

  signSection: {
    borderTopWidth: 1.5,
    borderTopColor: INK,
    paddingTop: 18,
    flexDirection: "row",
    gap: 32,
    marginTop: "auto",
    marginBottom: 14,
  },
  signCol: {
    flex: 1,
  },
  signImg: {
    width: 130,
    height: 44,
    objectFit: "contain",
    marginBottom: 6,
  },
  signLine: {
    borderTopWidth: 1,
    borderTopColor: INK,
    paddingTop: 6,
  },
  footerStrip: {
    borderTopWidth: 1,
    borderTopColor: "#eeeeee",
    paddingTop: 8,
    alignItems: "center",
  },
});

export function QuotationPDFDocument({
  quotation,
  client,
  settings,
}: QuotationPDFProps) {
  const fontFamily = ensureFonts();
  const logoCover = loadImageDataUri("Logo_Color_Name_Large.png");
  const logoHeader = loadImageDataUri("logo-transparent.png");
  const signImg = loadImageDataUri("sign.png");

  const clientName = client?.businessName || client?.name || quotation?.clientName || "Valued Client";
  const agencyName = settings?.name || "Pixelate Nest";

  const generatedAt = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const formattedDate = new Date(quotation?.date || Date.now()).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const services: any[] = Array.isArray(quotation?.services) ? quotation.services : [];
  const scope: string[] = Array.isArray(quotation?.scope) ? quotation.scope : [];
  const deliverables: string[] = Array.isArray(quotation?.deliverables) ? quotation.deliverables : [];
  const timeline: any[] = Array.isArray(quotation?.timeline) ? quotation.timeline : [];
  const modules: any[] = Array.isArray(quotation?.modules) ? quotation.modules : [];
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

  // Build dynamic TOC matching rendered pages
  const tocEntries: { title: string; page: number }[] = [];
  let pg = 2; // 1 = Cover, 2 = TOC
  tocEntries.push({ title: "About Us", page: ++pg });
  tocEntries.push({ title: "Client Information", page: ++pg });
  if (scope.length > 0) tocEntries.push({ title: "Scope of Work", page: ++pg });
  tocEntries.push({ title: "Deliverables & Services", page: ++pg });
  tocEntries.push({ title: "Project Timeline", page: ++pg });
  if (modules.length > 0) tocEntries.push({ title: "Modules & Features", page: ++pg });
  tocEntries.push({ title: "Terms & Conditions", page: ++pg });
  const totalPages = pg;

  const renderHeader = () => (
    <View style={S.header} fixed>
      {logoHeader ? (
        <Image src={logoHeader} style={S.headerLogo} />
      ) : (
        <Text style={{ fontSize: 13, fontWeight: "bold", color: BLUE }}>{agencyName}</Text>
      )}
      <View style={S.headerRight}>
        <Text style={S.headerClient}>{clientName}</Text>
        <Text style={S.headerDate}>Generated: {generatedAt}</Text>
      </View>
    </View>
  );

  const renderPageNum = (n: number) => (
    <Text style={S.pageNum} fixed>
      {n} / {totalPages}
    </Text>
  );

  const renderSectionHead = (title: string) => (
    <View style={{ marginBottom: 10 }}>
      <Text style={S.sectionEyebrow}>Section</Text>
      <Text style={S.sectionTitle}>{title}</Text>
    </View>
  );

  let currentPg = 2;

  return (
    <Document>
      {/* Page 1: Cover */}
      <Page size="A4" style={[S.coverPage, { fontFamily }]}>
        {logoCover && (
          <View style={S.coverLogoWrap}>
            <Image src={logoCover} style={S.coverLogo} />
          </View>
        )}
        <View style={S.coverCenter}>
          <Text style={S.brandWordmark}>
            <Text style={{ color: BRIGHT_BLUE }}>P</Text>
            <Text style={{ color: INK }}>ixelate </Text>
            <Text style={{ color: ORANGE }}>N</Text>
            <Text style={{ color: INK }}>est</Text>
          </Text>
          <Text style={S.coverTitle}>{quotation?.title || "Quotation"}</Text>
          {quotation?.subtitle ? (
            <Text style={S.coverSubtitle}>{quotation.subtitle}</Text>
          ) : null}
          <Text style={S.preparedLabel}>Prepared For</Text>
          <Text style={S.preparedClient}>{clientName}</Text>
        </View>
        <Text style={S.coverDate}>{formattedDate}</Text>
      </Page>

      {/* Page 2: Table of Contents */}
      <Page size="A4" style={[S.innerPage, { fontFamily }]}>
        {renderHeader()}
        <View style={{ marginTop: 14, marginBottom: 24 }}>
          <Text style={[S.sectionEyebrow, { color: BLUE }]}>Contents</Text>
          <Text style={{ fontSize: 28, fontWeight: "bold", color: INK }}>
            Table of Contents
          </Text>
        </View>
        <View>
          {tocEntries.map((e, idx) => (
            <View
              key={e.title}
              style={[S.tocRow, idx > 0 ? { borderTopWidth: 0 } : {}]}
            >
              <View style={S.tocNumBox}>
                <Text style={S.tocNumText}>{String(idx + 1).padStart(2, "0")}</Text>
              </View>
              <Text style={S.tocTitle}>{e.title}</Text>
              <View style={S.tocDots} />
              <Text style={S.tocPage}>{e.page}</Text>
            </View>
          ))}
        </View>
        {renderPageNum(2)}
      </Page>

      {/* Page 3: About Us + Contact */}
      <Page size="A4" style={[S.innerPage, { fontFamily }]}>
        {renderHeader()}
        <Text style={{ fontSize: 26, fontWeight: "bold", color: INK, marginBottom: 12 }}>
          About {agencyName}
        </Text>
        <Text style={S.bodyPara}>
          In 2026, Pixelate Nest was founded with a clear mission: to help ambitious brands
          navigate the digital world with confidence. We started by combining our passions for
          cinematic storytelling and cutting-edge web technology, creating a single, integrated
          agency where creative ideas can truly take flight.
        </Text>
        {settings?.aboutUs ? (
          <View
            style={{
              borderLeftWidth: 3,
              borderLeftColor: ORANGE,
              paddingLeft: 10,
              marginBottom: 16,
            }}
          >
            <Text style={{ fontSize: 10, color: "#444444", lineHeight: 1.55 }}>
              {settings.aboutUs}
            </Text>
          </View>
        ) : null}

        <View style={S.grid3}>
          {[
            {
              label: "Mission",
              text:
                settings?.mission ||
                "To deliver exceptional digital solutions that exceed client expectations.",
            },
            {
              label: "Vision",
              text:
                settings?.vision ||
                "To be the leading creative digital agency transforming businesses globally.",
            },
            {
              label: "Goal",
              text:
                settings?.goal ||
                "To empower 1000+ businesses with cutting-edge digital solutions.",
            },
          ].map(({ label, text }) => (
            <View key={label} style={S.mvgCard}>
              <Text style={S.mvgLabel}>{label}</Text>
              <Text style={S.mvgText}>{text}</Text>
            </View>
          ))}
        </View>

        <View style={S.contactBox}>
          <View style={S.contactHeadingWrap}>
            <Text style={S.contactHeading}>Contact</Text>
          </View>
          <View style={S.contactGrid}>
            {[
              { label: "Email", value: settings?.email || "info@pixelatenest.com" },
              { label: "Phone", value: settings?.phone || "+91 XXXXXXXXXX" },
              {
                label: "Address",
                value: settings?.address || "Kala Bhawan, Muzaffarpur, Bihar",
              },
              { label: "Website", value: settings?.website || "www.pixelatenest.com" },
            ].map(({ label, value }) => (
              <View key={label} style={S.contactItem}>
                <Text style={S.infoLabel}>{label}</Text>
                <Text style={{ fontSize: 10, color: "#000000" }}>{value}</Text>
              </View>
            ))}
          </View>
        </View>
        {renderPageNum(++currentPg)}
      </Page>

      {/* Page 4: Client Info + Objective + Purpose */}
      <Page size="A4" style={[S.innerPage, { fontFamily }]}>
        {renderHeader()}
        {renderSectionHead("Client Information")}
        <View style={S.infoBox}>
          <View style={S.infoRow3}>
            <View style={S.infoCol}>
              <Text style={S.infoLabel}>Client Name</Text>
              <Text style={S.infoVal}>{client?.name || clientName}</Text>
            </View>
            <View style={S.infoCol}>
              <Text style={S.infoLabel}>Email</Text>
              <Text style={{ fontSize: 10, color: "#333333" }}>
                {client?.email || "N/A"}
              </Text>
            </View>
            <View style={S.infoCol}>
              <Text style={S.infoLabel}>Phone</Text>
              <Text style={{ fontSize: 10, color: "#333333" }}>
                {client?.phone || "N/A"}
              </Text>
            </View>
          </View>
          {client?.address ? (
            <View style={{ marginTop: 12 }}>
              <Text style={S.infoLabel}>Address</Text>
              <Text style={{ fontSize: 10, color: "#000000" }}>{client.address}</Text>
            </View>
          ) : null}
        </View>

        {quotation?.objective ? (
          <View style={{ marginBottom: 14 }}>
            {renderSectionHead("Project Objective")}
            <Text style={S.bodyPara}>{quotation.objective}</Text>
          </View>
        ) : null}

        {quotation?.purpose ? (
          <View>
            {renderSectionHead("Purpose")}
            <Text style={S.bodyPara}>{quotation.purpose}</Text>
          </View>
        ) : null}
        {renderPageNum(++currentPg)}
      </Page>

      {/* Conditional Scope of Work */}
      {scope.length > 0 && (
        <Page size="A4" style={[S.innerPage, { fontFamily }]}>
          {renderHeader()}
          {renderSectionHead("Scope of Work")}
          <View style={S.listBox}>
            {scope.map((item, idx) => (
              <View
                key={idx}
                wrap={false}
                style={[
                  S.listRow,
                  { backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fafafa" },
                  idx === scope.length - 1 ? { borderBottomWidth: 0 } : {},
                ]}
              >
                <Text style={S.listNum}>{String(idx + 1).padStart(2, "0")}.</Text>
                <Text style={S.listText}>{item}</Text>
              </View>
            ))}
          </View>
          {renderPageNum(++currentPg)}
        </Page>
      )}

      {/* Deliverables & Services */}
      <Page size="A4" style={[S.innerPage, { fontFamily }]}>
        {renderHeader()}
        {deliverables.length > 0 && (
          <View style={{ marginBottom: 18 }}>
            {renderSectionHead("Deliverables")}
            <View style={S.listBox}>
              {deliverables.map((item, idx) => (
                <View
                  key={idx}
                  wrap={false}
                  style={[
                    S.listRow,
                    { backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fafafa" },
                    idx === deliverables.length - 1 ? { borderBottomWidth: 0 } : {},
                  ]}
                >
                  <Text style={[S.listNum, { width: 16 }]}>✓</Text>
                  <Text style={S.listText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {services.length > 0 && (
          <View>
            {renderSectionHead("Services Breakdown")}
            <View style={S.table}>
              <View style={S.tableHead}>
                <Text style={[S.tableTh, { flex: 1 }]}>Service</Text>
                <Text style={[S.tableTh, { width: 45, textAlign: "center" }]}>Qty</Text>
                <Text style={[S.tableTh, { width: 95, textAlign: "right" }]}>Price</Text>
                <Text style={[S.tableTh, { width: 100, textAlign: "right" }]}>Total</Text>
              </View>
              {services.map((item, idx) => {
                const qty = Number(item?.qty || 1);
                const price = Number(item?.price || 0);
                const total = price * qty;
                return (
                  <View
                    key={idx}
                    wrap={false}
                    style={[
                      S.tableRow,
                      { backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fafafa" },
                    ]}
                  >
                    <Text style={{ flex: 1, fontWeight: "bold", color: INK }}>
                      {item?.serviceName || "Service"}
                    </Text>
                    <Text style={{ width: 45, textAlign: "center", color: MUTED }}>
                      {qty}
                    </Text>
                    <Text style={{ width: 95, textAlign: "right", color: MUTED }}>
                      Rs.{price.toLocaleString("en-IN")}
                    </Text>
                    <Text
                      style={{
                        width: 100,
                        textAlign: "right",
                        fontWeight: "bold",
                        color: INK,
                      }}
                    >
                      Rs.{total.toLocaleString("en-IN")}
                    </Text>
                  </View>
                );
              })}
              <View style={S.tableFoot} wrap={false}>
                <Text
                  style={{
                    flex: 1,
                    textAlign: "right",
                    fontWeight: "bold",
                    fontSize: 10.5,
                    textTransform: "uppercase",
                    letterSpacing: 0.8,
                    paddingRight: 10,
                  }}
                >
                  Grand Total
                </Text>
                <Text
                  style={{
                    width: 110,
                    textAlign: "right",
                    fontWeight: "bold",
                    fontSize: 13.5,
                    color: INK,
                  }}
                >
                  Rs.{grandTotal.toLocaleString("en-IN")}
                </Text>
              </View>
            </View>
          </View>
        )}
        {renderPageNum(++currentPg)}
      </Page>

      {/* Project Timeline */}
      <Page size="A4" style={[S.innerPage, { fontFamily }]}>
        {renderHeader()}
        {renderSectionHead("Project Timeline")}
        <View style={S.table}>
          <View
            style={[
              S.tableHead,
              { borderWidth: 0, borderBottomWidth: 1.5, borderBottomColor: INK },
            ]}
          >
            <Text style={[S.tableTh, { width: 130 }]}>Phase</Text>
            <Text style={[S.tableTh, { flex: 1 }]}>Description</Text>
            <Text style={[S.tableTh, { width: 95, textAlign: "right" }]}>Duration</Text>
          </View>
          {timeline.map((item, idx) => (
            <View
              key={idx}
              wrap={false}
              style={[
                S.tableRow,
                { backgroundColor: idx % 2 === 0 ? "#ffffff" : "#fafafa" },
              ]}
            >
              <Text style={{ width: 130, fontWeight: "bold", color: INK, paddingRight: 8 }}>
                {item?.phase || ""}
              </Text>
              <Text style={{ flex: 1, color: "#444444", paddingRight: 8 }}>
                {item?.description || ""}
              </Text>
              <Text
                style={{
                  width: 95,
                  textAlign: "right",
                  fontWeight: "bold",
                  color: ORANGE,
                }}
              >
                {item?.duration || ""}
              </Text>
            </View>
          ))}
        </View>
        {renderPageNum(++currentPg)}
      </Page>

      {/* Conditional Modules & Features */}
      {modules.length > 0 && (
        <Page size="A4" style={[S.innerPage, { fontFamily }]}>
          {renderHeader()}
          {renderSectionHead("Modules & Features")}
          <View style={S.modGrid}>
            {modules.map((mod, idx) => {
              const bg =
                mod?.status === "Completed"
                  ? INK
                  : mod?.status === "Ongoing"
                    ? BLUE
                    : "#f3f4f6";
              const fg = mod?.status === "Planned" ? INK : "#ffffff";
              return (
                <View key={idx} style={S.modCard} wrap={false}>
                  <View style={S.modHead}>
                    <Text style={S.modTitle}>{mod?.moduleName || "Module"}</Text>
                    <Text style={[S.modBadge, { backgroundColor: bg, color: fg }]}>
                      {mod?.status || "Planned"}
                    </Text>
                  </View>
                  <Text style={S.modDesc}>{mod?.description || ""}</Text>
                </View>
              );
            })}
          </View>
          {renderPageNum(++currentPg)}
        </Page>
      )}

      {/* Final Page: Terms & Signatures */}
      <Page size="A4" style={[S.innerPage, { fontFamily }]}>
        {renderHeader()}
        <View style={{ flex: 1 }}>
          {(quotation?.notes || quotation?.paymentTerms) && (
            <View style={{ marginBottom: 16 }}>
              {renderSectionHead("Additional Information")}
              <View style={S.infoBox}>
                {quotation?.paymentTerms ? (
                  <View style={{ marginBottom: quotation?.notes ? 10 : 0 }}>
                    <Text style={S.infoLabel}>Payment Terms</Text>
                    <Text style={{ fontSize: 10, color: "#444444", lineHeight: 1.5 }}>
                      {quotation.paymentTerms}
                    </Text>
                  </View>
                ) : null}
                {quotation?.notes ? (
                  <View>
                    <Text style={S.infoLabel}>Notes</Text>
                    <Text style={{ fontSize: 10, color: "#444444", lineHeight: 1.5 }}>
                      {quotation.notes}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          )}

          {renderSectionHead("Terms & Conditions")}
          <View style={S.infoBox}>
            {terms.map((t, idx) => (
              <View
                key={idx}
                style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}
              >
                <Text style={{ fontWeight: "bold", color: ORANGE, width: 16 }}>
                  {idx + 1}.
                </Text>
                <Text style={{ flex: 1, fontSize: 10, color: "#444444", lineHeight: 1.45 }}>
                  {t}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={S.signSection} wrap={false}>
          <View style={S.signCol}>
            {signImg ? (
              <Image src={signImg} style={S.signImg} />
            ) : (
              <View style={{ height: 44 }} />
            )}
            <View style={S.signLine}>
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: "bold",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                }}
              >
                Authorized Signatory
              </Text>
              <Text style={{ fontSize: 9.5, color: MUTED, marginTop: 2 }}>
                {agencyName}
              </Text>
            </View>
          </View>
          <View style={S.signCol}>
            <View style={{ height: 50 }} />
            <View style={S.signLine}>
              <Text
                style={{
                  fontSize: 9,
                  fontWeight: "bold",
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                }}
              >
                Client Signature
              </Text>
              <Text style={{ fontSize: 9.5, color: MUTED, marginTop: 2 }}>
                {clientName}
              </Text>
              <Text style={{ fontSize: 8.5, color: "#999999", marginTop: 3 }}>
                Date: __________________
              </Text>
            </View>
          </View>
        </View>

        <View style={S.footerStrip} wrap={false}>
          <Text style={{ fontSize: 9, color: "#888888" }}>
            {settings?.footerText || `© 2026 ${agencyName}. All Rights Reserved.`}
          </Text>
          <Text style={{ fontSize: 8.5, color: "#aaaaaa", marginTop: 2 }}>
            {settings?.phone || "+91 84069 12345"} |{" "}
            {settings?.email || "support@pixelatenest.com"} |{" "}
            {settings?.website || "www.pixelatenest.com"}
          </Text>
        </View>
        {renderPageNum(++currentPg)}
      </Page>
    </Document>
  );
}
