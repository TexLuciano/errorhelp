import { createNavigation } from "next-intl/navigation";
import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // A list of all locales that are supported
  locales: ["pt", "en", "es"],

  // Used when no locale matches
  defaultLocale: "pt",

  // Configuração para melhorar o tratamento de rotas
  localePrefix: "as-needed",

  // Configurações adicionais para garantir consistência
  localeDetection: false

});

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
