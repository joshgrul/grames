import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [index("routes/home.tsx"),route("memory","routes/memory/memory.tsx")] satisfies RouteConfig;
