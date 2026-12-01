import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: "CEO & CTO at Fors Corp and Artificial Intelligence engineer in Barcelona.",
    start_url: "/",
    display: "browser",
    background_color: "#070b14",
    theme_color: "#070b14",
    icons: [
      {
        src: "/icon.svg",
        type: "image/svg+xml",
        sizes: "any",
      },
    ],
  };
}
