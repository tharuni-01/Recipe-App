// Server-side page fetch for Import. Runs only from server code (Server Actions),
// because browsers block client-side cross-origin fetches (CORS) — the gotcha
// that makes Import inherently a server concern.

export async function fetchPage(url: string): Promise<string> {
  // Reject anything that isn't an http(s) URL before hitting the network.
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("That doesn't look like a valid URL.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http(s) URLs can be imported.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(parsed, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        // Present as a real browser — many sites reject obvious bot UAs.
        // (Some sites, e.g. the Dotdash Meredith network, block server fetches
        // regardless; those fall through to Manual entry in Issue 4.)
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "accept-language": "en-US,en;q=0.9",
      },
    });
    if (!res.ok) {
      throw new Error(`The page returned HTTP ${res.status}.`);
    }
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}
