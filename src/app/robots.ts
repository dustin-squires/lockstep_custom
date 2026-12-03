import type { MetadataRoute } from "next";
import { IS_PUBLIC_INSTANCE } from "@/lib/instance";
import { robotsRules } from "@/lib/indexing";

// robots.txt: a self-hosted Lockstep keeps every crawler out, a public
// instance lets them see only its start page and the demo (src/lib/indexing.ts).
export default function robots(): MetadataRoute.Robots {
  return { rules: robotsRules(IS_PUBLIC_INSTANCE) };
}
