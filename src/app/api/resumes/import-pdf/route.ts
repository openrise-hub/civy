import { NextResponse } from "next/server";
import { extractTextItems } from "unpdf";
import { getAuthContext } from "@/lib/auth/session";
import { parsePlainTextToResume } from "@/lib/resumes/import-text";

const MAX_PDF_BYTES = 5 * 1024 * 1024;

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  );
}

function joinToken(current: string, token: string): string {
  if (!current || !token) return current + token;
  return current.endsWith(" ") ? `${current}${token}` : `${current} ${token}`;
}

function pageItemsToLines(page: { str: string; y: number; hasEOL: boolean }[]): string[] {
  const lines: string[] = [];
  let currentLine = "";
  let lastY: number | null = null;

  for (const item of page) {
    const movedLine = lastY !== null && Math.abs(item.y - lastY) > 3;
    if (movedLine && currentLine.trim()) {
      lines.push(currentLine.trim());
      currentLine = "";
    }
    currentLine = joinToken(currentLine, item.str);
    lastY = item.y;
    if (item.hasEOL && currentLine.trim()) {
      lines.push(currentLine.trim());
      currentLine = "";
    }
  }
  if (currentLine.trim()) lines.push(currentLine.trim());
  return lines;
}

function itemsToLines(pages: { str: string; y: number; hasEOL: boolean }[][]): string {
  return pages.flatMap(pageItemsToLines).join("\n");
}

export async function POST(request: Request): Promise<NextResponse> {
  const auth = await getAuthContext();
  if (!auth.ok) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart upload" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "PDF file is required" }, { status: 400 });
  }
  if (file.size === 0 || file.size > MAX_PDF_BYTES) {
    return NextResponse.json({ error: "PDF file must be under 5 MB" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasPdfMagicBytes(bytes)) {
    return NextResponse.json({ error: "Uploaded file is not a valid PDF" }, { status: 400 });
  }

  try {
    const { items } = await extractTextItems(bytes);
    const extracted = itemsToLines(items);
    if (!extracted.trim()) {
      return NextResponse.json(
        { error: "Could not find selectable text in this PDF. Try a text-based PDF, YAML, JSON, or CSV." },
        { status: 422 },
      );
    }

    const fallbackTitle = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim();
    const draft = parsePlainTextToResume(extracted, fallbackTitle);
    return NextResponse.json({ draft });
  } catch {
    return NextResponse.json({ error: "Failed to read PDF file" }, { status: 422 });
  }
}
