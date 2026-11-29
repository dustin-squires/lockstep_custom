// Which frame the root layout draws around a page. The stream overlay
// (/overlay/<key>) runs in OBS: no app shell, no account window, a transparent
// page. src/proxy.ts marks those requests with this header; the layout reads
// it. A forged header on any other page only drops the frame - every page and
// action still checks run access in the data layer.
export const SURFACE_HEADER = "x-lockstep-surface";
export const OVERLAY_SURFACE = "overlay";
