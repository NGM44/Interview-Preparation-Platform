import createMDX from "@next/mdx";
import type { NextConfig } from "next";

// Every page is prerendered at build time, so Cache Components is left off.
const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "mdx"],
  devIndicators: { position: "bottom-right" }, // at the bottom left it covers "Sign out"
  serverExternalPackages: ["twilio"], // large and server-only: load it from node_modules instead of bundling it
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Plugins are named as strings because Turbopack needs serializable options.
const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm", "remark-smartypants"],
    rehypePlugins: [
      "rehype-slug",
      [
        "rehype-pretty-code",
        {
          theme: { light: "github-light-default", dark: "github-dark-default" },
          keepBackground: false,
          defaultLang: { block: "text" },
        },
      ],
    ],
  },
});

export default withMDX(nextConfig);
