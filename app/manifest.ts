import type { MetadataRoute } from "next";

// PWA manifest — makes the app installable to a phone home screen.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Recipes",
    short_name: "Recipes",
    description: "Your personal cookbook — collect, organize, and find recipes.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#171717",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
