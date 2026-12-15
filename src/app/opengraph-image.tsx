import type { ImageResponse } from "next/og";
import {
  HOME_OG_ALT,
  HOME_OG_CONTENT_TYPE,
  HOME_OG_SIZE,
  renderHomeOgImage,
} from "@/lib/og/render-home-og";

export const runtime = "nodejs";
export const alt = HOME_OG_ALT;
export const size = HOME_OG_SIZE;
export const contentType = HOME_OG_CONTENT_TYPE;

export default function OpenGraphImage(): ImageResponse {
  return renderHomeOgImage();
}
