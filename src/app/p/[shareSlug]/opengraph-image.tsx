import { ImageResponse } from "next/og";
import { getPublicResume } from "@/lib/resumes/actions";
import { hydrateResumeFromRecord } from "@/lib/resumes/hydrate";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function resolveOgFields(
  resume: Awaited<ReturnType<typeof getPublicResume>>,
): { fullName: string; jobTitle: string; sectionTitles: string[] } {
  if (!resume) {
    return { fullName: "Live Resume", jobTitle: "Published with civy.live", sectionTitles: [] };
  }
  const hydrated = hydrateResumeFromRecord({
    id: resume.id,
    title: resume.title,
    isPublic: true,
    data: resume.data,
  });
  const trimmedName = hydrated.personal.fullName.trim();
  const trimmedTitle = resume.title.trim();
  const trimmedJob = hydrated.personal.jobTitle?.trim() ?? "";
  let fullName = "Live Resume";
  if (trimmedName) fullName = trimmedName;
  else if (trimmedTitle) fullName = trimmedTitle;

  const sectionTitles = hydrated.sections
    .filter((s) => s.visible && s.title.trim().length > 0)
    .map((s) => s.title.trim())
    .slice(0, 4);

  return {
    fullName,
    jobTitle: trimmedJob.length > 0 ? trimmedJob : "Published with civy.live",
    sectionTitles,
  };
}

async function fetchPublicResumeSafe(
  shareSlug: string,
): Promise<Awaited<ReturnType<typeof getPublicResume>>> {
  try {
    return await getPublicResume(shareSlug);
  } catch {
    return null;
  }
}

export default async function PublicResumeOgImage({
  params,
}: {
  params: Promise<{ shareSlug: string }>;
}): Promise<ImageResponse> {
  const { shareSlug } = await params;
  const { fullName, jobTitle, sectionTitles } = resolveOgFields(await fetchPublicResumeSafe(shareSlug));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B1215",
          color: "#F7F6F2",
          padding: "64px 72px",
          borderTop: "10px solid #059669",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>
            <span style={{ color: "#F7F6F2" }}>civy</span>
            <span style={{ color: "#059669" }}>.live</span>
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 20,
              color: "#94A3B8",
              border: "1px solid #24333A",
              borderRadius: 999,
              padding: "8px 18px",
            }}
          >
            Live Resume
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.03em", color: "#F7F6F2" }}>
            {fullName.slice(0, 48)}
          </div>
          <div style={{ fontSize: 32, fontWeight: 500, color: "#10B981", lineHeight: 1.3 }}>
            {jobTitle.slice(0, 72)}
          </div>
          {sectionTitles.length > 0 ? (
            <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
              {sectionTitles.map((title) => (
                <div
                  key={title}
                  style={{
                    display: "flex",
                    fontSize: 20,
                    color: "#CBD5E1",
                    backgroundColor: "#142026",
                    border: "1px solid #24333A",
                    borderRadius: 8,
                    padding: "8px 16px",
                  }}
                >
                  {title}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 22, color: "#94A3B8" }}>
          <span>civy.live/p/{shareSlug.slice(0, 36)}</span>
          <span>ATS-ready PDF &amp; live web view</span>
        </div>
      </div>
    ),
    size,
  );
}
