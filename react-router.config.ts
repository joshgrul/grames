import type { Config } from "@react-router/dev/config";

export default {
  ssr: false,
  prerender: [
    "/",
    "/aim",
    "/sensitivity",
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
