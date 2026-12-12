"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import type React from "react";

import { cn } from "@/lib/utils";

function useCardSlot(
  slot: string,
  baseClass: string,
  { className, render, ...props }: useRender.ComponentProps<"div">,
): React.ReactElement {
  const defaultProps = {
    className: cn(baseClass, className),
    "data-slot": slot,
  };
  return useRender({
    defaultTagName: "div",
    props: mergeProps<"div">(defaultProps, props),
    ...(render !== undefined ? { render } : {}),
  });
}

function Card(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot(
    "card",
    "relative flex flex-col rounded-xl border bg-card not-dark:bg-clip-padding text-card-foreground shadow-xs/5 before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--radius-xl)-1px)] before:shadow-[0_1px_--theme(--color-black/4%)] dark:before:shadow-[0_-1px_--theme(--color-white/4%)]",
    props,
  );
}

function CardHeader(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot(
    "card-header",
    "grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 p-6 in-[[data-slot=card]:has(>[data-slot=card-panel])]:pb-4 has-data-[slot=card-action]:grid-cols-[1fr_auto]",
    props,
  );
}

function CardTitle(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot("card-title", "font-display font-semibold tracking-tight text-lg leading-none", props);
}

function CardDescription(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot("card-description", "text-muted-foreground text-sm", props);
}

function CardAction(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot(
    "card-action",
    "col-start-2 row-span-2 row-start-1 self-start justify-self-end inline-flex mr-2",
    props,
  );
}

function CardPanel(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot(
    "card-panel",
    "flex-1 p-6 in-[[data-slot=card]:has(>[data-slot=card-header]:not(.border-b))]:pt-0 in-[[data-slot=card]:has(>[data-slot=card-footer]:not(.border-t))]:pb-0",
    props,
  );
}

function CardFooter(props: useRender.ComponentProps<"div">): React.ReactElement {
  return useCardSlot(
    "card-footer",
    "flex items-center p-6 in-[[data-slot=card]:has(>[data-slot=card-panel])]:pt-4",
    props,
  );
}

export {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardPanel as CardContent,
  CardTitle,
};
