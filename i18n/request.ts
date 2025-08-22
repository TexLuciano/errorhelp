import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

async function loadMessages(locale: string) {
  const modules = await Promise.all([
    import(`../locales/${locale}/settings.json`),
    import(`../locales/${locale}/common.json`),
    import(`../locales/${locale}/contacts.json`),
    import(`../locales/${locale}/kanban.json`)
  ]);

  return Object.assign({}, ...modules.map((m) => m.default));
}

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;

  // Ensure that a valid locale is used
  if (!locale || !hasLocale(routing.locales, locale)) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    messages: await loadMessages(locale)
  };
});
