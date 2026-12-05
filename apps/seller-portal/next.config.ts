import type { NextConfig } from "next";

// See apps/storefront/next.config.ts for why this is read at build/start
// time rather than hardcoded - this app has no client-side Stripe
// integration, so its CSP is simpler (no js.stripe.com/api.stripe.com).
const backendOrigin = (() => {
  try {
    return process.env.MEDUSA_BACKEND_URL ? new URL(process.env.MEDUSA_BACKEND_URL).origin : "";
  } catch {
    return "";
  }
})();

const isDev = process.env.NODE_ENV === "development";

const cspHeader = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self'${backendOrigin ? ` ${backendOrigin}` : ""}`,
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "4352kb" } },
  transpilePackages: ["@bawi/ui"],
  // Standalone output - see apps/seller-portal/Dockerfile and
  // docs/DEPLOYMENT.md. Skipped on Vercel (sets VERCEL=1 automatically) -
  // see docs/DEPLOYMENT-LOWCOST.md.
  ...(process.env.VERCEL ? {} : { output: "standalone" as const }),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "Content-Security-Policy", value: cspHeader },
        ],
      },
    ];
  },
};

export default nextConfig;
