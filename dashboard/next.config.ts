import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },

  turbopack: {},

  // src/proxy.ts sees every API request; without this, uploads over 10MB would arrive cut off
  experimental: { proxyClientMaxBodySize: "60mb" },

  // backend.pixelatenest.com/api/* was getting crawled by Google
  async headers() {
    return [{ source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },

  serverExternalPackages: [
    "mongodb",
    "geoip-lite",
    "mongodb-client-encryption",
    "@mongodb-js/zstd",
    "aws4",
    "snappy",
    "kerberos",

    "@react-pdf/renderer",
    "@react-pdf/reconciler",
    "@react-pdf/layout",
    "@react-pdf/render",
    "@react-pdf/image",
    "@react-pdf/font",
    "@react-pdf/pdfkit",
    "@react-pdf/primitives",
    "@react-pdf/fns",
    "@react-pdf/types",
  ],

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "placehold.co", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "picsum.photos", pathname: "/**" },
    ],
  },
};

export default nextConfig;
