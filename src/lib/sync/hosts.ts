// Where the auto-tracking may send its UDP requests: the own computer, the
// home network and a Tailscale network - never a public address, so the
// server cannot be used to send datagrams to strangers. Client-safe and pure.

export function ipAllowed(ip: string): boolean {
  const v4 = ip.replace(/^::ffff:/i, "");
  const m = v4.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if ([a, b, Number(m[3]), Number(m[4])].some((n) => n > 255)) return false;
    return (
      a === 10 || // private
      a === 127 || // this computer
      (a === 172 && b >= 16 && b <= 31) || // private
      (a === 192 && b === 168) || // private
      (a === 100 && b >= 64 && b <= 127) // Tailscale (carrier-grade NAT range)
    );
  }
  const v6 = ip.toLowerCase();
  return v6 === "::1" || v6.startsWith("fd") || v6.startsWith("fc") || v6.startsWith("fd7a:115c:a1e0:"); // local, unique-local, Tailscale
}

// What a user may type: an address or a host name (checked after it resolves)
export function hostShaped(host: string): boolean {
  return /^[a-zA-Z0-9.:-]{1,253}$/.test(host);
}
