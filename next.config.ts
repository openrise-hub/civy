import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n.ts");

const nextConfig: NextConfig = {
  reactCompiler: true,
  ...(process.env.CIVY_DOCKER_STANDALONE === "1" ? { output: "standalone" } : {}),
};

export default withNextIntl(nextConfig);
