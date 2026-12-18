import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { getAppUrl } from "@/lib/edition";
import { renderProfileJsonLd, renderProfileLlmsTxt } from "@/lib/resumes/discovery-format";
import {
  loadDiscoverableProfileBySlug,
  searchDiscoverableProfiles,
} from "@/lib/resumes/discovery-queries";
import { AVAILABILITY_OPTIONS, WORK_MODES } from "@/lib/resumes/discovery-schema";

function jsonContent(payload: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
  };
}

function errorContent(message: string) {
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

export function createTalentDiscoveryMcpServer(): McpServer {
  const server = new McpServer({
    name: "civy-talent-discovery",
    version: "1.0.0",
  });

  server.registerTool(
    "search_discoverable_candidates",
    {
      title: "Search Discoverable Candidates",
      description:
        "Search publicly discoverable candidate profiles on Civy without exposing raw personal contact PII.",
      inputSchema: {
        query: z.string().max(120).optional().describe("Role, keyword, skill, or region query"),
        skill: z.string().max(60).optional().describe("Specific technical skill filter"),
        availability: z.enum(AVAILABILITY_OPTIONS).optional().describe("Candidate availability status"),
        workMode: z.enum(WORK_MODES).optional().describe("Preferred work arrangement"),
        limit: z.number().int().min(1).max(30).optional().describe("Maximum profiles to return (1-30)"),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ query, skill, availability, workMode, limit }) => {
      const candidates = await searchDiscoverableProfiles({
        query,
        skill,
        availability,
        workMode,
        limit: limit ?? 20,
      });
      const baseUrl = getAppUrl();
      return jsonContent({
        count: candidates.length,
        directoryUrl: `${baseUrl}/talent`,
        candidates: candidates.map((card) => ({
          ...card,
          profileUrl: `${baseUrl}/p/${card.slug}`,
          llmsTxtUrl: `${baseUrl}/p/${card.slug}/llms.txt`,
          jsonLdUrl: `${baseUrl}/p/${card.slug}/profile.json`,
        })),
      });
    },
  );

  server.registerTool(
    "inspect_candidate_dossier",
    {
      title: "Inspect Candidate Dossier",
      description:
        "Fetch a zero-PII structured dossier and llms.txt markdown for an opted-in discoverable candidate.",
      inputSchema: {
        shareSlug: z.string().min(2).max(64).describe("Public resume slug from /p/[shareSlug]"),
      },
      annotations: READ_ONLY_ANNOTATIONS,
    },
    async ({ shareSlug }) => {
      const profile = await loadDiscoverableProfileBySlug(shareSlug);
      if (!profile) {
        return errorContent("Candidate profile is not discoverable or does not exist.");
      }

      const baseUrl = getAppUrl();
      const jsonLd = renderProfileJsonLd({
        slug: profile.slug,
        baseUrl,
        resume: profile.resume,
        meta: profile.meta,
      });
      const llmsMarkdown = renderProfileLlmsTxt({
        slug: profile.slug,
        baseUrl,
        resume: profile.resume,
        meta: profile.meta,
      });

      return jsonContent({
        slug: profile.slug,
        canonicalUrl: `${baseUrl}/p/${profile.slug}`,
        llmsTxtUrl: `${baseUrl}/p/${profile.slug}/llms.txt`,
        jsonLdUrl: `${baseUrl}/p/${profile.slug}/profile.json`,
        availability: profile.meta.availability,
        workModes: profile.meta.workModes,
        locationRegion: profile.meta.locationRegion,
        roleTags: profile.meta.roleTags,
        profile: jsonLd,
        llmsMarkdown,
      });
    },
  );

  return server;
}
