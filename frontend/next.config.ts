import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // The product application moved under /jpmgx when the corporate site and the
    // workbench were separated. Keep the original URLs working.
    return [
      { source: "/start", destination: "/jpmgx/start", permanent: true },
      { source: "/runs", destination: "/jpmgx/runs", permanent: true },
      { source: "/runs/:id", destination: "/jpmgx/runs/:id", permanent: true },
    ];
  },
};

export default nextConfig;
