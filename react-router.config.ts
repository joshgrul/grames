import type { Config } from "@react-router/dev/config";

export default {
  ssr: false,
  prerender: [
    "/",
    "/frlg",
    "/stats",
    "/memory",
    "/flaggame",
    "/country",
    "/simon",
    "/whogoesfirst",
    "/reflex",
    "/2048",
  ],
} satisfies Config;
