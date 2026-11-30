// The newest Windows setup on GitHub, read once per build: the site is rebuilt
// on every published release (.github/workflows/website.yml), so the button
// always names the current version. Without network or on any error the
// button falls back to the releases page.
const RELEASES = "https://github.com/smiei/lockstep/releases/latest";

export type WindowsDownload = { url: string; version: string | null };

let cached: Promise<WindowsDownload> | null = null;

async function fetchLatest(): Promise<WindowsDownload> {
  try {
    const token = process.env.GITHUB_TOKEN;
    const response = await fetch("https://api.github.com/repos/smiei/lockstep/releases/latest", {
      headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { url: RELEASES, version: null };
    const release = (await response.json()) as { tag_name?: string; assets?: { name: string; browser_download_url: string }[] };
    const setup = release.assets?.find((asset) => /^Lockstep-Setup-.*\.exe$/i.test(asset.name));
    return setup
      ? { url: setup.browser_download_url, version: release.tag_name?.replace(/^v/, "") ?? null }
      : { url: RELEASES, version: null };
  } catch {
    return { url: RELEASES, version: null };
  }
}

export function windowsDownload(): Promise<WindowsDownload> {
  cached ??= fetchLatest();
  return cached;
}
