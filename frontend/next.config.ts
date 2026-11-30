// import type { NextConfig } from "next";
// import withSerwistInit from "@serwist/next";
// import path from "path";
// import { fileURLToPath } from "url";

// const __dirname = path.dirname(fileURLToPath(import.meta.url));

// const withSerwist = withSerwistInit({
//   swSrc: "app/sw.ts",
//   swDest: "public/sw.js",
//   additionalPrecacheEntries: [
//     {
//       url: "/~offline",
//       revision: crypto.randomUUID(),
//     },
//   ],
//   // SW only in production — avoids stale cache in `next dev`
//   disable: process.env.NODE_ENV === "development",
// });

// const nextConfig: NextConfig = {
//   outputFileTracingRoot: path.join(__dirname),
//   // silence turbopack root warning if you use turbopack later
//   turbopack: {
//     root: path.join(__dirname),
//   },
// };

// export default withSerwist(nextConfig);

import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";
import path from "path";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  additionalPrecacheEntries: [
    {
      url: "/~offline",
      revision: crypto.randomUUID(),
    },
  ],
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  // keep tracing rooted on the frontend app (not the parent Industrial folder)
  outputFileTracingRoot: path.join(__dirname),
};

export default withSerwist(nextConfig);