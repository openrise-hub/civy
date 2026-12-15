import fs from "node:fs";
import path from "node:path";
import type * as React from "react";
import { ImageResponse } from "next/og";
import { CV_RIBBON_PATH, SHARK_FIN_PATH } from "@/components/brand/CivyLogo";

export const HOME_OG_SIZE = { width: 1200, height: 630 } as const;
export const HOME_OG_CONTENT_TYPE = "image/png";
export const HOME_OG_ALT = "civy.live - Write your career once. Publish it like print.";

interface LoadedFonts {
  regular: ArrayBuffer;
  bold: ArrayBuffer;
}

let cachedFonts: LoadedFonts | null = null;

function toArrayBuffer(buf: Buffer): ArrayBuffer {
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

function loadInterFonts(): LoadedFonts {
  if (cachedFonts) return cachedFonts;
  const fontsDir = path.resolve(process.cwd(), "public/fonts");
  const regular = toArrayBuffer(fs.readFileSync(path.join(fontsDir, "Inter-Regular.woff")));
  const bold = toArrayBuffer(fs.readFileSync(path.join(fontsDir, "Inter-Bold.woff")));
  cachedFonts = { regular, bold };
  return cachedFonts;
}

function OgBrandRow(): React.JSX.Element {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg xmlns="http://www.w3.org/2000/svg" width="38" height="30" viewBox="0 0 240 185">
        <path d={CV_RIBBON_PATH} fill="#F7F6F2" />
        <path d={SHARK_FIN_PATH} fill="#059669" />
      </svg>
      <div style={{ display: "flex", alignItems: "baseline", fontSize: 30, fontWeight: 700, letterSpacing: "-0.03em" }}>
        <span style={{ color: "#F7F6F2" }}>civy</span>
        <span style={{ width: 6, height: 6, backgroundColor: "#059669", marginLeft: 3, marginRight: 3, display: "flex" }} />
        <span style={{ color: "#10B981" }}>live</span>
      </div>
    </div>
  );
}

function OgLeftColumn(): React.JSX.Element {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: 630,
        height: "100%",
      }}
    >
      <OgBrandRow />

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            fontSize: 52,
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: "-0.035em",
          }}
        >
          <span style={{ color: "#F7F6F2" }}>Write your career once.</span>
          <span style={{ color: "#10B981" }}>Publish it like print.</span>
        </div>
        <div style={{ display: "flex", fontSize: 22, lineHeight: 1.4, color: "#CBD5E1", maxWidth: 560 }}>
          Live web resumes & clean ATS-ready PDFs.
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#111E23",
            border: "1px solid #243840",
            borderRadius: 999,
            padding: "8px 16px",
            fontSize: 16,
            color: "#F7F6F2",
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: "#10B981", display: "flex" }} />
          <span>civy.live/p/clara</span>
        </div>
        <div
          style={{
            display: "flex",
            backgroundColor: "#111E23",
            border: "1px solid #243840",
            borderRadius: 999,
            padding: "8px 16px",
            fontSize: 16,
            color: "#CBD5E1",
          }}
        >
          Vector PDF
        </div>
        <div
          style={{
            display: "flex",
            backgroundColor: "#111E23",
            border: "1px solid #243840",
            borderRadius: 999,
            padding: "8px 16px",
            fontSize: 16,
            color: "#CBD5E1",
          }}
        >
          20+ Templates
        </div>
      </div>
    </div>
  );
}

function OgResumeSheetExperience(): React.JSX.Element {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#059669" }}>
        EXPERIENCE
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700, color: "#0B1215" }}>
          <span>Atelier Nord</span>
          <span style={{ fontSize: 12, fontWeight: 400, color: "#64748B" }}>2022 - Present</span>
        </div>
        <div style={{ display: "flex", fontSize: 12, color: "#059669", fontWeight: 700 }}>Lead Product Designer</div>
        <div style={{ display: "flex", fontSize: 12, color: "#475569", lineHeight: 1.35 }}>
          Architected design systems across 14 global markets, lifting activation by 38%.
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700, color: "#0B1215" }}>
          <span>Helvetia Digital</span>
          <span style={{ fontSize: 12, fontWeight: 400, color: "#64748B" }}>2019 - 2022</span>
        </div>
        <div style={{ display: "flex", fontSize: 12, color: "#059669", fontWeight: 700 }}>Senior UX Engineer</div>
      </div>
    </div>
  );
}

function OgResumeSheetCard(): React.JSX.Element {
  return (
    <div style={{ display: "flex", position: "relative", width: 410, height: 500, alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 22,
          right: 6,
          width: 356,
          height: 458,
          borderRadius: 14,
          backgroundColor: "#142228",
          border: "1px solid #243840",
          display: "flex",
        }}
      />
      <div
        style={{
          position: "relative",
          width: 368,
          height: 468,
          borderRadius: 14,
          backgroundColor: "#FFFFFF",
          border: "1px solid #E2E8F0",
          padding: "28px 28px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, borderBottom: "2px solid #059669", paddingBottom: 14 }}>
            <div style={{ display: "flex", fontSize: 26, fontWeight: 700, color: "#0B1215", letterSpacing: "-0.02em" }}>
              Clara Lindqvist
            </div>
            <div style={{ display: "flex", fontSize: 14, fontWeight: 700, color: "#059669" }}>
              Principal Product Architect
            </div>
            <div style={{ display: "flex", fontSize: 11, color: "#64748B", marginTop: 2 }}>
              clara@lindqvist.design · Zurich · civy.live/p/clara
            </div>
          </div>

          <OgResumeSheetExperience />

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#059669" }}>
              SKILLS
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {["Design Systems", "TypeScript", "React", "ATS"].map((skill) => (
                <div
                  key={skill}
                  style={{
                    display: "flex",
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#0B1215",
                    backgroundColor: "#F1F5F9",
                    borderRadius: 6,
                    padding: "4px 10px",
                  }}
                >
                  {skill}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #E2E8F0",
            paddingTop: 10,
            fontSize: 11,
            color: "#64748B",
          }}
        >
          <span>A4 Print Spec</span>
          <span style={{ color: "#059669", fontWeight: 700 }}>Synced Web & PDF</span>
        </div>
      </div>
    </div>
  );
}

export function renderHomeOgImage(): ImageResponse {
  const fonts = loadInterFonts();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#0B1215",
          backgroundImage: "radial-gradient(circle at 85% 20%, rgba(5, 150, 105, 0.22), transparent 55%)",
          borderTop: "6px solid #059669",
          padding: "54px 60px",
          fontFamily: "Inter",
        }}
      >
        <OgLeftColumn />
        <OgResumeSheetCard />
      </div>
    ),
    {
      ...HOME_OG_SIZE,
      fonts: [
        { name: "Inter", data: fonts.regular, style: "normal", weight: 400 },
        { name: "Inter", data: fonts.bold, style: "normal", weight: 700 },
      ],
    },
  );
}
