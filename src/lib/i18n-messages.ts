import type { AbstractIntlMessages } from "next-intl";

export function pickMessages(
  messages: AbstractIntlMessages,
  namespaces: readonly string[],
): AbstractIntlMessages {
  const scoped: AbstractIntlMessages = {};
  for (const key of namespaces) {
    const value = messages[key];
    if (value !== undefined) {
      scoped[key] = value;
    }
  }
  return scoped;
}
