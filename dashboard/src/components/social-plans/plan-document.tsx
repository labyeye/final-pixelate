import React from "react";
import { Check, CheckSquare, Eye, Rocket, Target, X } from "lucide-react";
import type { AgencySettings, Client } from "@/lib/quotation-models";
import type { SocialPlan } from "@/lib/social-plan";

// Client-facing plan. Same look as /quotations/[id]/view: A4 pages, blue #044bab, orange #F36F21.
const BLUE = "#044bab";
const ORANGE = "#F36F21";
const LINE = "1px solid #e5e7eb";

const longDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ borderLeft: `4px solid ${BLUE}`, paddingLeft: 12, margin: "32px 0 14px", breakAfter: "avoid" }}>
      <span style={{ fontSize: 15, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.06em", color: "#111" }}>
        {children}
      </span>
    </div>
  );
}

const Lead = ({ children }: { children: React.ReactNode }) => (
  <p style={{ fontSize: 13, color: "#444", lineHeight: 1.7, margin: "0 0 14px", whiteSpace: "pre-wrap" }}>{children}</p>
);

function DataTable({ head, rows, widths }: { head: string[]; rows: React.ReactNode[][]; widths: string[] }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, tableLayout: "fixed" }}>
      <colgroup>{widths.map((w, i) => <col key={i} style={{ width: w }} />)}</colgroup>
      <thead>
        <tr style={{ background: BLUE, color: "#fff" }}>
          {head.map((h) => (
            <th key={h} style={{ padding: "10px 12px", textAlign: "left", fontSize: 11, fontWeight: 700 }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((cells, r) => (
          <tr key={r} style={{ background: r % 2 ? "#fafafa" : "#fff", border: LINE, breakInside: "avoid" }}>
            {cells.map((c, i) => (
              <td
                key={i}
                style={{
                  padding: "10px 12px",
                  verticalAlign: "top",
                  lineHeight: 1.5,
                  overflowWrap: "anywhere",
                  color: i ? "#444" : "#111",
                  fontWeight: i ? 400 : 700,
                }}
              >
                {c}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function List({ items, icon }: { items: string[]; icon: (i: number) => React.ReactNode }) {
  return (
    <div style={{ border: LINE }}>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            gap: 12,
            padding: "10px 14px",
            borderTop: i ? "1px solid #f0f0f0" : "none",
            background: i % 2 ? "#fafafa" : "#fff",
            fontSize: 12.5,
            lineHeight: 1.55,
            color: "#333",
            breakInside: "avoid",
          }}
        >
          <span style={{ flexShrink: 0, marginTop: 2 }}>{icon(i)}</span>
          <span>{item}</span>
        </div>
      ))}
    </div>
  );
}

const tick = () => <CheckSquare size={14} color={ORANGE} />;
const cross = () => <X size={14} color="#888" />;
const number = (i: number) => <b style={{ display: "inline-block", minWidth: 14, color: ORANGE, fontSize: 12 }}>{i + 1}.</b>;

function Calendar({ rows }: { rows: SocialPlan["calendar"] }) {
  const weeks = [...new Set(rows.map((r) => r.week))];
  return (
    <>
      {weeks.map((week) => (
        <div key={week} style={{ border: LINE, marginBottom: 12, breakInside: "avoid" }}>
          <div style={{ background: BLUE, color: "#fff", fontSize: 12, fontWeight: 700, padding: "7px 12px" }}>{week || "Posts"}</div>
          {rows.filter((r) => r.week === week).map((r, i) => (
            <div
              key={i}
              style={{
                display: "grid",
                gridTemplateColumns: "44px 78px 1fr 92px",
                gap: 8,
                padding: "7px 12px",
                fontSize: 12.5,
                lineHeight: 1.45,
                background: i % 2 ? "#fafafa" : "#fff",
              }}
            >
              <b style={{ color: "#111" }}>{r.day}</b>
              <span style={{ color: r.format.toLowerCase() === "reel" ? ORANGE : BLUE, fontWeight: 700 }}>{r.format}</span>
              <span style={{ color: "#333" }}>{r.idea}</span>
              <span style={{ color: "#666", textAlign: "right" }}>{r.goal}</span>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

function About({ settings }: { settings: AgencySettings | null }) {
  const cards = [
    { label: "Mission", Icon: Target, text: settings?.mission || "To deliver exceptional digital solutions that exceed client expectations." },
    { label: "Vision", Icon: Eye, text: settings?.vision || "To be the leading creative digital agency transforming businesses globally." },
    { label: "Goal", Icon: Rocket, text: settings?.goal || "To empower 1000+ businesses with cutting-edge digital solutions." },
  ];
  const contact = [
    ["Email", settings?.email || "info@pixelatenest.com"],
    ["Phone", settings?.phone || "+91 84069 12345"],
    ["Address", settings?.address || "Kala Bhawan, Muzaffarpur, Bihar"],
    ["Website", settings?.website || "www.pixelatenest.com"],
  ];
  return (
    <>
      <h2 style={{ fontSize: 36, fontWeight: 900, color: "#111", letterSpacing: "-0.02em", margin: "36px 0 14px" }}>About Pixelate Nest</h2>
      <Lead>
        {settings?.aboutUs ||
          "Pixelate Nest brings cinematic storytelling and web technology together in one team. We work with ambitious brands on everything from high-performance websites to video campaigns, and you always have a dedicated team to turn your vision into a powerful digital asset."}
      </Lead>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, margin: "20px 0 28px" }}>
        {cards.map(({ label, Icon, text }) => (
          <div key={label} style={{ border: "1px solid #2a2a2a", padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, fontSize: 13, fontWeight: 700 }}>
              <Icon size={14} color={BLUE} /> {label}
            </div>
            <p style={{ fontSize: 12, lineHeight: 1.6, margin: 0 }}>{text}</p>
          </div>
        ))}
      </div>
      <div style={{ border: "1px solid #2a2a2a", padding: 20, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, fontSize: 13 }}>
        {contact.map(([label, value]) => (
          <div key={label}>
            <div style={{ fontWeight: 700, marginBottom: 3 }}>{label}</div>
            <div>{value}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function Packages({ plan }: { plan: SocialPlan }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(plan.packages.length, 3)}, 1fr)`, gap: 12, alignItems: "stretch" }}>
      {plan.packages.map((p, i) => (
        <div key={i} style={{ border: p.recommended ? `2px solid ${BLUE}` : "1px solid #2a2a2a", breakInside: "avoid" }}>
          <div style={{ background: p.recommended ? BLUE : "#fff", color: p.recommended ? "#fff" : "#111", padding: "14px 16px", borderBottom: LINE }}>
            <div style={{ fontSize: 17, fontWeight: 900 }}>{p.name}</div>
            <div style={{ fontSize: 11.5, minHeight: 17 }}>{p.recommended ? "Our recommendation" : ""}</div>
          </div>
          <div style={{ padding: 16 }}>
            {p.price > 0 ? (
              <div style={{ fontSize: 22, fontWeight: 900, color: "#111" }}>
                Rs.{p.price.toLocaleString("en-IN")}
                <span style={{ fontSize: 12, fontWeight: 500, color: "#666" }}> / month</span>
              </div>
            ) : (
              <div style={{ fontSize: 15, fontWeight: 700, color: "#111" }}>Price to be discussed</div>
            )}
            <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
              {p.includes.split("\n").filter((l) => l.trim()).map((line, j) => (
                <div key={j} style={{ display: "flex", gap: 8, fontSize: 12.5, lineHeight: 1.45, color: "#333" }}>
                  <Check size={14} color={ORANGE} style={{ flexShrink: 0, marginTop: 2 }} /> {line}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Signatures({ agency, clientName }: { agency: string; clientName: string }) {
  const label: React.CSSProperties = { borderTop: "1.5px solid #111", paddingTop: 8, fontSize: 12, fontWeight: 700, color: "#111" };
  const sub: React.CSSProperties = { fontSize: 11, color: "#666", fontWeight: 400, marginTop: 2 };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, marginTop: 36, breakInside: "avoid" }}>
      <div>
        <img src="/assets/images/sign.png" alt="Authorized signature" style={{ height: 60, objectFit: "contain", marginBottom: 8, display: "block" }} />
        <div style={label}>Authorized Signatory<div style={sub}>{agency}</div></div>
      </div>
      <div>
        <div style={{ height: 68 }} />
        <div style={label}>Client Signature<div style={sub}>{clientName}</div><div style={sub}>Date: __________________</div></div>
      </div>
    </div>
  );
}

export function PlanDocument({ plan, client, settings }: { plan: SocialPlan; client: Client | null; settings: AgencySettings | null }) {
  const clientName = client?.businessName || client?.name || "Valued Client";
  const agency = settings?.name || "Kalahanu Tech Studios LLP";
  const has = (...lists: unknown[][]) => lists.some((l) => l?.length > 0);

  // Empty sections drop out; contents and page numbers follow from this list.
  const sections: { title: string; body: React.ReactNode }[] = [
    { title: "About Us", body: <About settings={settings} /> },
    (plan.summary || has(plan.targets)) && {
      title: "The Plan in Short",
      body: (
        <>
          <Heading>The plan in short</Heading>
          {plan.summary && <Lead>{plan.summary}</Lead>}
          {has(plan.targets) && (
            <>
              <Heading>What we want to achieve in 90 days</Heading>
              <DataTable
                head={["What we measure", "Today", "Target by day 90"]}
                widths={["46%", "24%", "30%"]}
                rows={plan.targets.map((t) => [t.metric, t.today || "Noted in week 1", <b key="t" style={{ color: BLUE }}>{t.target}</b>])}
              />
            </>
          )}
        </>
      ),
    },
    has(plan.problems) && {
      title: "Problems and Fixes",
      body: (
        <>
          <Heading>Problems and how we fix them</Heading>
          <Lead>These are the things that usually stop a brand’s page from selling, and what we will do about each one.</Lead>
          <DataTable
            head={["Problem", "What it costs you", "Our fix"]}
            widths={["26%", "36%", "38%"]}
            rows={plan.problems.map((p) => [p.problem, p.impact, <span key="f" style={{ color: "#111", fontWeight: 600 }}>{p.fix}</span>])}
          />
        </>
      ),
    },
    has(plan.audience, plan.pillars) && {
      title: "Audience and Content Mix",
      body: (
        <>
          {has(plan.audience) && (
            <>
              <Heading>Who we are talking to</Heading>
              <DataTable head={["Buyer", "What they want", "What we show them"]} widths={["26%", "37%", "37%"]} rows={plan.audience.map((a) => [a.who, a.wants, a.show])} />
            </>
          )}
          {has(plan.pillars) && (
            <>
              <Heading>What we will post about</Heading>
              <DataTable
                head={["Theme", "Share of posts", "Examples"]}
                widths={["26%", "18%", "56%"]}
                rows={plan.pillars.map((p) => [p.name, <b key="s" style={{ color: ORANGE, fontSize: 15 }}>{p.share}</b>, p.ideas])}
              />
            </>
          )}
        </>
      ),
    },
    has(plan.deliverables, plan.exclusions) && {
      title: "What You Get Every Month",
      body: (
        <>
          {has(plan.deliverables) && (
            <>
              <Heading>What you get every month</Heading>
              <DataTable head={["Item", "Per month"]} widths={["78%", "22%"]} rows={plan.deliverables.map((d) => [d.item, <b key="q" style={{ color: "#111", fontSize: 15 }}>{d.qty}</b>])} />
            </>
          )}
          {has(plan.exclusions) && (
            <>
              <Heading>Not included</Heading>
              <List items={plan.exclusions} icon={cross} />
            </>
          )}
        </>
      ),
    },
    has(plan.calendar) && {
      title: "First Month Calendar",
      body: (
        <>
          <Heading>First month calendar</Heading>
          <Calendar rows={plan.calendar} />
        </>
      ),
    },
    has(plan.roadmap, plan.festivals) && {
      title: "90-Day Roadmap",
      body: (
        <>
          {has(plan.roadmap) && (
            <>
              <Heading>90-day roadmap</Heading>
              <DataTable head={["Phase", "What happens", "When"]} widths={["18%", "60%", "22%"]} rows={plan.roadmap.map((r) => [r.phase, r.description, <b key="d" style={{ color: "#111" }}>{r.duration}</b>])} />
            </>
          )}
          {has(plan.festivals) && (
            <>
              <Heading>Big moments in the year</Heading>
              <Lead>Work on each campaign starts 3 to 4 weeks before the date.</Lead>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                {plan.festivals.map((f, i) => (
                  <div key={i} style={{ border: "1px solid #2a2a2a", padding: 14, breakInside: "avoid" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#111" }}>{f.name}</div>
                    <div style={{ fontSize: 12, color: "#555", marginTop: 4, lineHeight: 1.5 }}>{f.plan}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      ),
    },
    has(plan.ourWork, plan.clientWork, plan.reporting) && {
      title: "How We Work Together",
      body: (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {has(plan.ourWork) && <div><Heading>What we do</Heading><List items={plan.ourWork} icon={tick} /></div>}
            {has(plan.clientWork) && <div><Heading>What we need from you</Heading><List items={plan.clientWork} icon={tick} /></div>}
          </div>
          {has(plan.reporting) && <><Heading>How you will know it is working</Heading><List items={plan.reporting} icon={number} /></>}
        </>
      ),
    },
    (has(plan.packages) || plan.adBudget) && {
      title: "Investment",
      body: (
        <>
          <Heading>Investment</Heading>
          {has(plan.packages) && <Packages plan={plan} />}
          {plan.adBudget && <><Heading>Ad budget</Heading><Lead>{plan.adBudget}</Lead></>}
        </>
      ),
    },
    {
      title: "Next Steps and Approval",
      body: (
        <>
          {has(plan.nextSteps) && <><Heading>Next steps</Heading><List items={plan.nextSteps} icon={number} /></>}
          {has(plan.terms) && <><Heading>Terms</Heading><List items={plan.terms} icon={number} /></>}
          <Signatures agency={agency} clientName={clientName} />
          <div style={{ marginTop: 28, textAlign: "center", fontSize: 11, color: "#666" }}>
            {settings?.footerText || `© ${new Date(plan.date).getFullYear()} ${agency}. All Rights Reserved.`}
          </div>
        </>
      ),
    },
  ].filter(Boolean) as { title: string; body: React.ReactNode }[];

  const contents = (
    <>
      <h2 style={{ fontSize: 36, fontWeight: 900, color: "#111", letterSpacing: "-0.02em", margin: "36px 0 28px" }}>Table of Contents</h2>
      {sections.map((s, i) => (
        <div key={s.title} style={{ display: "flex", alignItems: "center", padding: "18px", border: "1px solid #000", marginTop: -1, fontSize: 14, fontWeight: 700, color: "#111" }}>
          <span style={{ width: 40, fontSize: 12 }}>{String(i + 1).padStart(2, "0")}</span>
          <span style={{ flex: 1 }}>{s.title}</span>
          <span>{i + 3}</span>
        </div>
      ))}
    </>
  );

  const pages = [contents, ...sections.map((s) => s.body)];

  return (
    <div className="plan-doc" style={{ width: "210mm", margin: "0 auto", background: "#fff", color: "#111" }}>
      <style>{`
        .plan-page { position: relative; box-sizing: border-box; min-height: 296mm; padding: 84px 48px 52px; }
        .plan-page + .plan-page { border-top: 1px solid #ddd; }
        @media print {
          * { print-color-adjust: exact !important; -webkit-print-color-adjust: exact !important; }
          body { margin: 0 !important; }
          .plan-page + .plan-page { border-top: 0; break-before: page; }
          @page { size: A4; margin: 0; }
        }
      `}</style>

      <section className="plan-page" style={{ padding: "190px 64px 0", textAlign: "center" }}>
        <img src="/assets/images/Logo_Color_Name_Large.png" alt="Pixelate Nest" style={{ position: "absolute", top: 36, left: 48, height: 65, objectFit: "contain" }} />
        <div style={{ fontSize: 50, fontWeight: 500, letterSpacing: "0.03em", marginBottom: 8 }}>
          <span style={{ color: "#2563EB" }}>P</span>ixelate <span style={{ color: ORANGE }}>N</span>est
        </div>
        <h1 style={{ fontSize: 67, fontWeight: 600, lineHeight: 1, letterSpacing: "-0.03em", margin: "0 0 32px", overflowWrap: "anywhere" }}>{plan.title}</h1>
        {plan.subtitle && <p style={{ fontSize: 17, color: "#555", margin: 0 }}>{plan.subtitle}</p>}
        <p style={{ fontSize: 28, fontWeight: 500, margin: "170px 0 8px" }}>Prepared For</p>
        <p style={{ fontSize: 45, fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.15, margin: 0, overflowWrap: "anywhere" }}>{clientName}</p>
        <div style={{ position: "absolute", bottom: 44, left: 0, right: 0, fontSize: 20, fontWeight: 500 }}>
          {longDate(plan.date)}
          {plan.planId && <div style={{ fontSize: 13, color: "#666", marginTop: 4 }}>{plan.planId}</div>}
        </div>
      </section>

      {pages.map((body, i) => (
        <section key={i} className="plan-page">
          <div style={{ position: "absolute", top: 32, left: 48, right: 48, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <img src="/assets/images/Logo_Color_Name_Large.png" alt="Pixelate Nest" style={{ height: 56, objectFit: "contain" }} />
            <div style={{ textAlign: "right", fontSize: 14, lineHeight: 1.35 }}>
              <b>{clientName}</b>
              <div>{longDate(plan.date)}</div>
            </div>
          </div>
          {body}
          <div style={{ position: "absolute", bottom: 16, right: 48, fontSize: 10, fontWeight: 600, color: "#888" }}>
            Page {i + 2} of {pages.length + 1}
          </div>
        </section>
      ))}
    </div>
  );
}
