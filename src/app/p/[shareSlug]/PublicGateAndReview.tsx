"use client";

import type * as React from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClockIcon, LockIcon, MessageSquareIcon, SendIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toastManager } from "@/components/ui/toast";
import { CivyHorizontalLockup } from "@/components/brand/CivyLogo";
import type { ReviewNote } from "@/lib/resumes/share-privacy";

export function PublicPasscodeGate({
  slug,
  title,
}: {
  slug: string;
  title: string;
}): React.JSX.Element {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/verify-passcode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, passcode }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(body.error ?? "Incorrect passcode");
        return;
      }
      router.refresh();
    } catch {
      setError("Could not verify passcode");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-sm space-y-5">
        <Link href="/" className="inline-flex">
          <span className="inline-flex dark:hidden">
            <CivyHorizontalLockup mode="paper" markClassName="h-5 w-auto" textClassName="text-lg" />
          </span>
          <span className="hidden dark:inline-flex">
            <CivyHorizontalLockup mode="ink" markClassName="h-5 w-auto" textClassName="text-lg" />
          </span>
        </Link>
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <LockIcon className="size-3.5" />
            <span>Passcode protected</span>
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight">{title}</h1>
          <p className="text-xs text-muted-foreground">
            Enter the passcode shared by the owner to view this resume.
          </p>
        </div>
        <form onSubmit={(e) => { void handleUnlock(e); }} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="gate-passcode" className="text-xs">Passcode</Label>
            <Input
              id="gate-passcode"
              type="password"
              value={passcode}
              onChange={(e) => { setPasscode(e.target.value); }}
              placeholder="Enter passcode"
              autoFocus
            />
          </div>
          {error ? <p className="text-xs text-destructive">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={submitting || passcode.length === 0}>
            {submitting ? "Checking..." : "Unlock resume"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export function PublicExpiredNotice({ title }: { title: string }): React.JSX.Element {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center space-y-4">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl border border-border bg-muted text-muted-foreground">
          <ClockIcon className="size-5" />
        </div>
        <h1 className="font-display text-xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground leading-relaxed">
          This shared resume link has expired. Reach out to the owner if you need an updated link.
        </p>
        <Button variant="outline" render={<Link href="/" />}>
          Go to civy.live
        </Button>
      </div>
    </div>
  );
}

function ReviewNotesList({ notes }: { notes: ReviewNote[] }): React.JSX.Element | null {
  if (notes.length === 0) return null;
  return (
    <div className="space-y-2 border-t border-border pt-3">
      <p className="text-xs font-semibold text-foreground">Notes ({notes.length})</p>
      <div className="space-y-2 max-h-64 overflow-y-auto">
        {notes.map((note) => (
          <div key={note.id} className="rounded-lg border border-border bg-muted/30 p-2.5 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-foreground">{note.authorName}</span>
              <span className="rounded bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border">
                {note.sectionTitle}
              </span>
            </div>
            <p className="text-muted-foreground leading-relaxed">{note.comment}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewFeedbackForm({
  sectionTitles,
  sectionTitle,
  authorName,
  comment,
  submitting,
  onSectionChange,
  onAuthorChange,
  onCommentChange,
  onSubmit,
}: {
  sectionTitles: string[];
  sectionTitle: string;
  authorName: string;
  comment: string;
  submitting: boolean;
  onSectionChange: (val: string) => void;
  onAuthorChange: (val: string) => void;
  onCommentChange: (val: string) => void;
  onSubmit: (e: React.SyntheticEvent) => void;
}): React.JSX.Element {
  return (
    <form onSubmit={onSubmit} className="space-y-2.5">
      <div className="space-y-1">
        <Label htmlFor="review-section" className="text-xs">Section</Label>
        <select
          id="review-section"
          value={sectionTitle}
          onChange={(e) => { onSectionChange(e.target.value); }}
          className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground"
        >
          <option value="General">General</option>
          {sectionTitles.map((title) => (
            <option key={title} value={title}>{title}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="review-author" className="text-xs">Your name</Label>
        <Input
          id="review-author"
          value={authorName}
          onChange={(e) => { onAuthorChange(e.target.value); }}
          placeholder="Alex (Recruiter / Mentor)"
          maxLength={60}
          className="h-8 text-xs"
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="review-comment" className="text-xs">Note</Label>
        <textarea
          id="review-comment"
          rows={3}
          value={comment}
          onChange={(e) => { onCommentChange(e.target.value); }}
          placeholder="Suggest a stronger metric, clarify a role, or flag formatting..."
          maxLength={400}
          className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-xs text-foreground resize-none"
        />
      </div>
      <Button
        type="submit"
        size="sm"
        className="w-full"
        disabled={submitting || !authorName.trim() || comment.trim().length < 2}
      >
        <SendIcon className="size-3.5" />
        <span>{submitting ? "Sending..." : "Post note"}</span>
      </Button>
    </form>
  );
}

export function PublicReviewSidebar({
  slug,
  reviewToken,
  sectionTitles,
  initialNotes,
}: {
  slug: string;
  reviewToken: string;
  sectionTitles: string[];
  initialNotes: ReviewNote[];
}): React.JSX.Element {
  const [notes, setNotes] = useState<ReviewNote[]>(initialNotes);
  const [sectionTitle, setSectionTitle] = useState(sectionTitles[0] ?? "General");
  const [authorName, setAuthorName] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/review-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, reviewToken, sectionTitle, authorName, comment }),
      });
      const body = (await res.json()) as { note?: ReviewNote; error?: string };
      const savedNote = body.note;
      if (!res.ok || !savedNote) {
        toastManager.add({ type: "error", title: body.error ?? "Failed to post feedback" });
        return;
      }
      setNotes((prev) => [savedNote, ...prev]);
      setComment("");
      toastManager.add({ type: "success", title: "Feedback sent to resume owner" });
    } catch {
      toastManager.add({ type: "error", title: "Failed to post feedback" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <aside className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-s border-border bg-card p-4 space-y-4 print:hidden">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <MessageSquareIcon className="size-3.5" />
          <span>Review feedback mode</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Leave section-specific notes for the owner. No account required.
        </p>
      </div>
      <ReviewFeedbackForm
        sectionTitles={sectionTitles}
        sectionTitle={sectionTitle}
        authorName={authorName}
        comment={comment}
        submitting={submitting}
        onSectionChange={setSectionTitle}
        onAuthorChange={setAuthorName}
        onCommentChange={setComment}
        onSubmit={(e) => { void handleSubmit(e); }}
      />
      <ReviewNotesList notes={notes} />
    </aside>
  );
}
