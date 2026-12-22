const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

const CACHE_TTL = 600; // seconds
const MAX_ENTRIES = 12;

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...cors,
      ...extra,
    },
  });
}

function decode(str) {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function tag(xml, name) {
  const match = xml.match(
    new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`)
  );
  return match ? decode(match[1]) : "";
}

export function parseFeed(xml) {
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(
    (match) => match[1]
  );

  const entries = [];

  for (const item of items) {
    const title = tag(item, "letterboxd:filmTitle");
    if (!title) continue; // lists and other non-film activity

    const description = tag(item, "description");
    const posterMatch = description.match(/<img[^>]+src="([^"]+)"/);
    const rating = parseFloat(tag(item, "letterboxd:memberRating"));
    const published = new Date(tag(item, "pubDate"));

    entries.push({
      title,
      year: tag(item, "letterboxd:filmYear"),
      link: tag(item, "link"),
      poster: posterMatch ? posterMatch[1] : "",
      rating: Number.isFinite(rating) ? rating : null,
      rewatch: tag(item, "letterboxd:rewatch").toLowerCase() === "yes",
      watchedDate: tag(item, "letterboxd:watchedDate"),
      publishedAt: isNaN(published) ? "" : published.toISOString(),
    });
  }

  return entries;
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const user = env.LETTERBOXD_USER || "vaeseth";
    const cache = caches.default;
    const cacheKey = new Request(
      `https://letterboxd-cache.internal/${user}`,
      { method: "GET" }
    );

    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    let upstream;
    try {
      upstream = await fetch(`https://letterboxd.com/${user}/rss/`, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
          Accept: "application/rss+xml, application/xml, text/xml",
          "Accept-Language": "en",
        },
        cf: { cacheTtl: 300 },
      });
    } catch (err) {
      return json({ error: "could not reach letterboxd" }, 502);
    }

    if (!upstream.ok) {
      return json({ error: `letterboxd responded ${upstream.status}` }, 502);
    }

    const entries = parseFeed(await upstream.text()).slice(0, MAX_ENTRIES);
    const response = json(entries, 200, {
      "Cache-Control": `public, max-age=${CACHE_TTL}`,
    });

    if (ctx) ctx.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  },
};
