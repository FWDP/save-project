import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { authCookieOptions, siteUrl } from "./lib/auth-config";

// Nonce-based CSP. Next.js App Router reads the nonce from the request CSP
// header and applies it to its inline scripts/styles during SSR. btoa + Web
// Crypto work in both the Node and Edge runtimes (no Buffer dependency).
//
// Scripts stay strict (nonce + strict-dynamic, no unsafe-inline). Inline style
// *attributes* (React style={{}}) are allowed via style-src-attr because nonces
// cannot cover attributes; <style> elements remain nonce-gated. The web app
// talks only to same-origin server actions (auth/API are server-only), so
// connect-src is 'self' plus a Supabase allowance for any future realtime use.
function buildCsp(nonce: string): string {
  const dev = process.env.NODE_ENV === "development";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'`,
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "worker-src 'none'",
    "frame-src 'none'",
    "manifest-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "upgrade-insecure-requests",
  ].join("; ");
}

// Security headers are set here (not only in next.config) because Next.js does
// not reliably merge config headers() onto middleware-authored responses.
function secure(response: NextResponse, csp: string): NextResponse {
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload",
  );
  response.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(), geolocation=()",
  );
  return response;
}

export async function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID().replace(/-/g, ""));
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const canonical = new URL(siteUrl());
  // PKCE initiation and callback must share a browser cookie host.
  if (
    request.method === "GET" &&
    ["/sign-in", "/sign-up", "/reset-password"].includes(request.nextUrl.pathname) &&
    (request.headers.get("host") !== canonical.host ||
      request.nextUrl.protocol !== canonical.protocol)
  ) {
    const response = NextResponse.redirect(
      new URL(request.nextUrl.pathname + request.nextUrl.search, canonical),
    );
    response.headers.set("Cache-Control", "private, no-store");
    return secure(response, csp);
  }
  let response = NextResponse.next({ request: { headers: requestHeaders } });
  secure(response, csp);
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY)
    return response;
  const client = createServerClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    {
      cookieOptions: authCookieOptions(),
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(values) {
          values.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request: { headers: requestHeaders } });
          secure(response, csp);
          values.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );
  await client.auth.getUser();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg)$).*)",
  ],
};
