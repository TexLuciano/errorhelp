import createMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "./auth"; // Import NextAuth authentication
import { routing } from "./i18n/routing";

// Internationalization middleware configuration
const intlMiddleware = createMiddleware({
  ...routing,
});

// Protected routes
const protectedRoutes = ["/chat", "/profile", "/settings"];

// Routes that require administrator permission
const adminRoutes = [
  "/settings/users",
  "/settings/departments",
  "/settings/work-hour"
];

// Routes that should ignore the internationalization middleware
const ignoreIntlRoutes = ["/api/auth", "/api/cache-debug", "/api/google-calendar", "/api/test"];

// Helper function to validate if the token is expired
function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp < currentTime;
  } catch {
    return true; // If unable to decode, consider it expired
  }
}


// Helper function to extract locale from route
function extractLocaleFromPath(pathname: string): string | null {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length > 0 && routing.locales.includes(segments[0] as any)) {
    return segments[0];
  }
  return null;
}

// Helper function to remove locale prefix from route
function removeLocaleFromPath(pathname: string): string {
  const locale = extractLocaleFromPath(pathname);
  if (locale) {
    return pathname.replace(`/${locale}`, '') || '/';
  }
  return pathname;
}

// Helper function to check if a route is protected (considering locale)
function isProtectedRoute(pathname: string): boolean {
  const pathWithoutLocale = removeLocaleFromPath(pathname);
  return protectedRoutes.some((route) => pathWithoutLocale.startsWith(route));
}

// Helper function to check if a route requires administrator permission (considering locale)
function isAdminRoute(pathname: string): boolean {
  const pathWithoutLocale = removeLocaleFromPath(pathname);
  return adminRoutes.some((route) => pathWithoutLocale.startsWith(route));
}


export default async function middleware(request: NextRequest) {
  const url = request.nextUrl.clone(); // ✅ creates a safe copy of the URL
  const pathname = url.pathname;

  console.log('url--->>', url)
  // Debug log
  console.log('🔄 Middleware: Processing route:', pathname);

  // Check if the route contains undefined parameters
  if (pathname.includes('undefined') || pathname.includes('null')) {
    console.log('🚫 Middleware: Blocking request with undefined:', pathname);

    // Returns silent 404 that doesn't appear as error in Network tab
    // and doesn't generate error logs in console
    return new NextResponse('', {
      status: 404,
      statusText: 'Not Found',
      headers: {
        'Content-Type': 'text/plain',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'X-Robots-Tag': 'noindex, nofollow', // Prevents indexing
        'X-Content-Type-Options': 'nosniff'
      }
    });
  }
  // Check if the route should ignore the internationalization middleware
  const shouldIgnoreIntl = ignoreIntlRoutes.some((route) => pathname.startsWith(route));

  if (shouldIgnoreIntl) {
    console.log('🔄 Middleware: Route ignored:', pathname);
    return NextResponse.next();
  }

  // Apply the internationalization middleware
  const response = intlMiddleware(request);

  // Check if the current route is protected
  const isRouteProtected = isProtectedRoute(pathname);

  if (isRouteProtected) {
    console.log('🔄 Middleware: Protected route detected:', pathname);

    // Get session from NextAuth
    const session = await auth();

    if (!session || !session.user?.token) {
      console.log('🔄 Middleware: Missing session, redirecting to login');
      const locale = extractLocaleFromPath(pathname) || routing.defaultLocale;
      return NextResponse.redirect(new URL(`/${locale}`, request.url));
    }

    // Validate if the token is not expired
    if (isTokenExpired(session.user.token)) {
      console.log('🔄 Middleware: Token expired, redirecting to login');
      // Clear session cookies and redirect
      const locale = extractLocaleFromPath(pathname) || routing.defaultLocale;
      const redirectResponse = NextResponse.redirect(new URL(`/${locale}`, request.url));
      redirectResponse.cookies.delete('next-auth.session-token');
      redirectResponse.cookies.delete('__Secure-next-auth.session-token');
      return redirectResponse;
    }

    // Check if the current route requires administrator permission
    const isRouteAdmin = isAdminRoute(pathname);

    if (isRouteAdmin && !session.user.isAdmin) {
      console.log('🔄 Middleware: Access denied - user is not administrator');
      const locale = extractLocaleFromPath(pathname) || routing.defaultLocale;
      return NextResponse.redirect(new URL(`/${locale}/settings`, request.url));
    }
  }

  console.log('🔄 Middleware: Final response for:', pathname);
  return response;
}

// Matcher configuration
export const config = {
  matcher: [
    // Match all pathnames except for
    // - … if they start with `/api`, `/_next` or `/_vercel`
    // - … the ones containing a dot (e.g. `favicon.ico`)
    '/((?!api|_next|_vercel|.*\\..*).*)'
  ]
};
