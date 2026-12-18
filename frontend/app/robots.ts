import type { MetadataRoute } from "next";

const siteUrl = "https://www.rosebod.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/dashboard",
        "/buyer",
        "/favorites",
        "/notifications",
        "/create",
        "/create-listing",
        "/create-auction",
        "/login",
        "/register",
        "/register-success",
        "/forgot-password",
        "/reset-password",
        "/verify-email",
        "/~offline",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
