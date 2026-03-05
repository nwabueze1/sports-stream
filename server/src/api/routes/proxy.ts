import { Router } from "express";

const router = Router();

/**
 * HLS proxy - fetches m3u8 manifests and segments from remote servers
 * to bypass CORS restrictions on third-party CDNs.
 *
 * GET /api/proxy/hls?url=<encoded-url>
 */
router.get("/hls", async (req, res) => {
  const url = req.query.url as string;
  if (!url) {
    res.status(400).json({ error: "Missing url parameter" });
    return;
  }

  try {
    // Use custom referer if provided (some CDNs check the referring site, not their own origin)
    const customReferer = req.query.referer as string | undefined;
    const targetOrigin = new URL(url).origin;
    const referer = customReferer || targetOrigin + "/";

    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36",
        Accept: "*/*",
        Referer: referer,
        Origin: new URL(referer).origin,
      },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      res.status(response.status).json({ error: `Remote returned ${response.status}` });
      return;
    }

    const contentType = response.headers.get("content-type") || "";
    const body = await response.arrayBuffer();

    // If it's a m3u8 manifest, rewrite URLs to go through our proxy
    if (url.endsWith(".m3u8") || contentType.includes("mpegurl") || contentType.includes("m3u")) {
      const text = new TextDecoder().decode(body);
      const baseUrl = url.substring(0, url.lastIndexOf("/") + 1);
      const rewritten = rewriteManifest(text, baseUrl, referer);

      res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.send(rewritten);
      return;
    }

    // For TS segments and other binary content, pass through
    if (contentType) {
      res.setHeader("Content-Type", contentType);
    } else {
      res.setHeader("Content-Type", "video/mp2t");
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.send(Buffer.from(body));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Proxy fetch failed";
    res.status(502).json({ error: message });
  }
});

function rewriteManifest(manifest: string, baseUrl: string, referer?: string): string {
  const lines = manifest.split("\n");
  return lines
    .map((line) => {
      const trimmed = line.trim();

      // Skip empty lines and comments/tags
      if (!trimmed || trimmed.startsWith("#")) {
        // Rewrite URI= attributes inside tags (e.g. #EXT-X-KEY, #EXT-X-MAP)
        if (trimmed.includes("URI=")) {
          return trimmed.replace(/URI="([^"]+)"/g, (_match, uri) => {
            const absoluteUri = resolveUrl(uri, baseUrl);
            return `URI="${proxyUrl(absoluteUri, referer)}"`;
          });
        }
        return line;
      }

      // It's a URL line - make it absolute and proxy it
      const absoluteUrl = resolveUrl(trimmed, baseUrl);
      return proxyUrl(absoluteUrl, referer);
    })
    .join("\n");
}

function resolveUrl(url: string, baseUrl: string): string {
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  if (url.startsWith("/")) {
    // Absolute path - extract origin from baseUrl
    const origin = new URL(baseUrl).origin;
    return origin + url;
  }
  // Relative path
  return baseUrl + url;
}

function proxyUrl(absoluteUrl: string, referer?: string): string {
  let proxyPath = `/api/proxy/hls?url=${encodeURIComponent(absoluteUrl)}`;
  if (referer) {
    proxyPath += `&referer=${encodeURIComponent(referer)}`;
  }
  return proxyPath;
}

export { router as proxyRouter };
