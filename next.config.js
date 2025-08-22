import createNextIntlPlugin from "next-intl/plugin";
const withNextIntl = createNextIntlPlugin();

// Verificar se o PWA deve ser ativado
const enablePWA = process.env.NEXT_PUBLIC_ENABLE_PWA === "true";
const api = process.env.NEXT_PUBLIC_API_KEY;

// Verificar se o bundle analyzer deve ser ativado
const enableBundleAnalyzer = process.env.ANALYZE === "true";

import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants.js";

/** @type {(phase: string) => Promise<import("next").NextConfig>} */
export default async (phase) => {
  /** @type {import("next").NextConfig} */
  const nextConfig = {
    experimental: {
      optimizePackageImports: [
        '@heroui/react',
        'framer-motion',
        'react-icons',
        'lucide-react',
        'date-fns',
        'react-hook-form',
        '@hookform/resolvers'
      ],
    },
    reactStrictMode: false,
    typescript: {
      ignoreBuildErrors: true
    },
    eslint: {
      ignoreDuringBuilds: true
    },
    
    async rewrites() {
      return [
        // Exceção para a rota de cache-debug
        {
          source: "/api/cache-debug",
          destination: "/api/cache-debug"
        },
        {
          source: "/:locale/api/cache-debug",
          destination: "/api/cache-debug"
        },
        // Regras para auth
        {
          source: "/:locale/api/auth/:path*",
          destination: "/api/auth/:path*"
        },
        {
          source: "/api/auth/:path*",
          destination: "/api/auth/:path*"
        },
        // Exceção para Google Calendar API routes
        {
          source: "/api/google-calendar/:path*",
          destination: "/api/google-calendar/:path*"
        },
        {
          source: "/:locale/api/google-calendar/:path*",
          destination: "/api/google-calendar/:path*"
        },
        // Exceção para rota de teste
        {
          source: "/api/test",
          destination: "/api/test"
        },
        // Regras padrão para quando não houver prefixo de locale (opcional)
        {
          source: "/:locale/api/:path*",
          destination: `${api}/:path*`
        },
        {
          source: "/api/:path*",
          destination: `${api}/:path*`
        }
      ];
    },
    images: {
      remotePatterns: [
        {
          protocol: "https",
          hostname: "i.pravatar.cc",
          port: ""
        },
        {
          protocol: "https",
          hostname: "images.unsplash.com",
          port: ""
        },
        {
          protocol: "https",
          hostname: "minio-api.bearleads.site",
          port: ""
        }
      ]
    }
  };

  // Aplicar Bundle Analyzer se ativado
  if (enableBundleAnalyzer) {
    const withBundleAnalyzer = (await import("@next/bundle-analyzer")).default({
      enabled: true,
      openAnalyzer: true,
      analyzerMode: 'server',
      analyzerPort: 8888
    });
    return withBundleAnalyzer(withNextIntl(nextConfig));
  }

  // Aplicar Serwist apenas durante desenvolvimento e build de produção
  if (phase === PHASE_DEVELOPMENT_SERVER || phase === PHASE_PRODUCTION_BUILD) {
    const withSerwist = (await import("@serwist/next")).default({
      swSrc: "app/sw.ts",
      swDest: "public/sw.js",
      disable: !enablePWA, // Desativa o PWA quando NEXT_PUBLIC_ENABLE_PWA não é "true"
      cacheOnNavigation: true,
      reloadOnOnline: true
    });
    return withSerwist(withNextIntl(nextConfig));
  }

  return withNextIntl(nextConfig);
};
