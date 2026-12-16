"use client";

import type * as React from "react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { MessageSquareTextIcon, SendIcon, ShieldCheckIcon } from "lucide-react";
import { ThinkingOrb } from "thinking-orbs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetDescription,
  SheetHeader,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";

interface AskExchange {
  id: string;
  question: string;
  answer: string;
  groundedFacts: string[];
  outOfScope: boolean;
}

interface AskApiResponse {
  error?: string;
  answer?: string;
  groundedFacts?: string[];
  outOfScope?: boolean;
}

function resolveAskErrorMessage(
  status: number,
  code: string | undefined,
  t: (key: string) => string,
): string {
  if (status === 429 || code === "rateLimited") return t("errorRateLimit");
  if (code === "qaDisabled" || status === 403) return t("errorDisabled");
  return t("errorGeneric");
}

function AskExchangeList({
  exchanges,
}: {
  exchanges: AskExchange[];
}): React.JSX.Element {
  const t = useTranslations("publicShare.ask");

  return (
    <div className="space-y-3">
      {exchanges.map((item) => (
        <div key={item.id} className="space-y-2 rounded-lg border border-border bg-card p-3.5">
          <p className="text-xs font-semibold text-foreground">{item.question}</p>
          <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line">
            {item.answer}
          </p>
          {item.outOfScope ? (
            <Badge variant="outline" size="sm">
              {t("outOfScope")}
            </Badge>
          ) : null}
          {item.groundedFacts.length > 0 ? (
            <div className="space-y-1 border-t border-border/60 pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {t("factsHeading")}
              </p>
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-muted-foreground">
                {item.groundedFacts.map((fact) => (
                  <li key={fact}>{fact}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function useAskResumeState(slug: string) {
  const t = useTranslations("publicShare.ask");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [exchanges, setExchanges] = useState<AskExchange[]>([]);

  const submitQuestion = async (rawQuestion: string): Promise<void> => {
    const clean = rawQuestion.trim();
    if (clean.length < 4 || loading) return;
    setLoading(true);
    try {
      const res = await fetch("/api/public/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, question: clean, locale }),
      });
      const data = (await res.json()) as AskApiResponse;
      if (!res.ok || data.error || !data.answer) {
        toastManager.add({ type: "error", title: resolveAskErrorMessage(res.status, data.error, t) });
        return;
      }
      setExchanges((prev) => [
        {
          id: `${String(Date.now())}-${String(prev.length)}`,
          question: clean,
          answer: data.answer ?? "",
          groundedFacts: Array.isArray(data.groundedFacts) ? data.groundedFacts : [],
          outOfScope: Boolean(data.outOfScope),
        },
        ...prev,
      ]);
      setQuestion("");
    } catch {
      toastManager.add({ type: "error", title: t("errorGeneric") });
    } finally {
      setLoading(false);
    }
  };

  return { open, setOpen, question, setQuestion, loading, exchanges, submitQuestion };
}

export function AskResumeDrawer({
  slug,
  candidateName,
}: {
  slug: string;
  candidateName: string;
}): React.JSX.Element {
  const t = useTranslations("publicShare.ask");
  const state = useAskResumeState(slug);
  const suggestions = [t("q1"), t("q2"), t("q3")];

  return (
    <>
      <div className="fixed bottom-5 right-5 z-30 print:hidden">
        <Button type="button" size="sm" onClick={() => { state.setOpen(true); }} className="shadow-lg">
          <MessageSquareTextIcon className="size-4" />
          <span>{t("trigger")}</span>
        </Button>
      </div>

      <Sheet open={state.open} onOpenChange={state.setOpen}>
        <SheetPopup side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <MessageSquareTextIcon className="size-4 text-primary" />
              <span>{t("title", { name: candidateName })}</span>
            </SheetTitle>
            <SheetDescription>{t("subtitle")}</SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4">
            <Badge variant="outline" size="sm" className="w-full justify-start gap-1.5 py-1.5">
              <ShieldCheckIcon className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{t("disclaimer")}</span>
            </Badge>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void state.submitQuestion(state.question);
              }}
              className="flex gap-2"
            >
              <Input
                value={state.question}
                onChange={(e) => { state.setQuestion(e.target.value); }}
                placeholder={t("placeholder")}
                maxLength={400}
                disabled={state.loading}
              />
              <Button type="submit" size="sm" disabled={state.loading || state.question.trim().length < 4}>
                {state.loading ? (
                  <ThinkingOrb state="searching" size={20} aria-label={t("thinking")} />
                ) : (
                  <SendIcon className="size-4" />
                )}
              </Button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  disabled={state.loading}
                  onClick={() => { void state.submitQuestion(item); }}
                  className="rounded-md border border-border bg-muted/40 px-2.5 py-1 text-left text-[11px] text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                >
                  {item}
                </button>
              ))}
            </div>

            {state.exchanges.length > 0 ? <AskExchangeList exchanges={state.exchanges} /> : null}
          </div>
        </SheetPopup>
      </Sheet>
    </>
  );
}
