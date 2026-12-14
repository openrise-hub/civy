"use client";

import type * as React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-[#f7f6f2] p-6 text-[#0b1215]">
        <div className="w-full max-w-md rounded-xl border border-[#e5e3db] bg-white p-6 text-center space-y-4 shadow-sm">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight">Unexpected application error</h1>
            <p className="text-sm text-[#38474e] leading-relaxed">
              The application encountered an unrecoverable error while rendering this view.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={reset}
              className="rounded-lg bg-[#059669] text-white px-4 py-2 text-sm font-medium hover:bg-[#047857] transition-colors"
            >
              Try again
            </button>
            <Link
              href="/"
              className="rounded-lg border border-[#e5e3db] bg-[#f7f6f2] px-4 py-2 text-sm font-medium text-[#0b1215] hover:bg-[#edeae1] transition-colors"
            >
              Return home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
