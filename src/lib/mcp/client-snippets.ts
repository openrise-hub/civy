export type McpClientId = "claude" | "cursor" | "windsurf" | "json";

export const MCP_CLIENT_OPTIONS: readonly { id: McpClientId; label: string }[] = [
  { id: "claude", label: "Claude" },
  { id: "cursor", label: "Cursor" },
  { id: "windsurf", label: "Windsurf" },
  { id: "json", label: "JSON" },
] as const;

export function buildMcpEndpointUrl(origin: string): string {
  return `${origin.replace(/\/+$/, "")}/api/mcp`;
}

export function buildMcpClientSnippet(
  origin: string,
  token: string | null,
  client: McpClientId,
): string {
  const endpoint = buildMcpEndpointUrl(origin);
  const authHeader = `Bearer ${token ?? "cvy_your_token"}`;

  switch (client) {
    case "claude":
      return JSON.stringify(
        { mcpServers: { civy: { type: "http", url: endpoint, headers: { Authorization: authHeader } } } },
        null,
        2,
      );
    case "cursor":
      return JSON.stringify(
        { mcpServers: { civy: { url: endpoint, headers: { Authorization: authHeader } } } },
        null,
        2,
      );
    case "windsurf":
      return JSON.stringify(
        { mcpServers: { civy: { serverUrl: endpoint, headers: { Authorization: authHeader } } } },
        null,
        2,
      );
    case "json":
      return JSON.stringify(
        { endpoint, transport: "streamable-http", headers: { Authorization: authHeader } },
        null,
        2,
      );
  }
}
