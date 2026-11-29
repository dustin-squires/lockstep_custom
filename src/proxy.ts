import { NextResponse, type NextRequest } from "next/server";
import { OVERLAY_SURFACE, SURFACE_HEADER } from "@/lib/surface";

// Runs only for the stream overlay (see the matcher): tells the root layout to
// draw the page bare (src/lib/surface.ts).
export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(SURFACE_HEADER, OVERLAY_SURFACE);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: "/overlay/:path*",
};
