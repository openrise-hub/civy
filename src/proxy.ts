import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { sanitizeRedirectPath } from "@/lib/auth/redirect";

const PUBLIC_ROUTES = new Set([
  "/",
  "/try",
  "/talent",
  "/login",
  "/callback",
  "/reset-password",
  "/legal",
  "/privacy",
  "/terms",
  "/refunds",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
  "/twitter-image",
]);
const IGNORED_PREFIXES = ["/_next", "/_vercel", "/favicon.ico"];
const PUBLIC_API_PREFIXES = [
  "/api/webhooks/paypal",
  "/api/webhooks/gumroad",
  "/api/public/",
  "/api/v1/",
  "/api/mcp",
];
const STATIC_ASSET_REGEX = /\.(svg|png|jpg|jpeg|gif|webp|ico)$/;

export function isPublicPath(pathname: string): boolean {
  if (IGNORED_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;
  if (PUBLIC_API_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;
  if (STATIC_ASSET_REGEX.test(pathname)) return true;
  if (pathname.startsWith("/opengraph-image") || pathname.startsWith("/twitter-image")) return true;
  if (PUBLIC_ROUTES.has(pathname) || pathname.startsWith("/p/")) return true;
  return false;
}

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabasePublicEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", sanitizeRedirectPath(pathname));
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
