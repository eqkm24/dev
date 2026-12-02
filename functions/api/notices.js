// Cloudflare Pages Function — GET /api/notices
// 기존 Node 서버의 /api/notices 를 대신한다. 응답 모양은 그대로:
//   { success: true, source: 'live' | 'fallback', items: [{ title, date, category, url }] }
// 프론트(web/js/constants.js 의 NOTICE_API_URL = '/api/notices')는 수정할 필요 없음.

import { NOTICE_SOURCE_URLS, FALLBACK_NOTICES, parseNoticesFromHtml } from '../../cloudflare/notices-parser.mjs';

const CACHE_TTL_SEC = 5 * 60;

// 같은 인스턴스 안에서 쓰는 메모리 캐시. 인스턴스가 바뀌면 사라지므로 아래 Cache API도 같이 쓴다.
let memoryCache = { expiresAt: 0, items: null };

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

async function fetchLiveNotices() {
  for (const url of NOTICE_SOURCE_URLS) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8',
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const items = parseNoticesFromHtml(await res.text(), url);
      if (items.length > 0) return items;
    } catch (err) {
      console.warn(`[공지 파싱 경고] ${url}: ${err.message}`);
    }
  }
  return null;
}

export async function onRequestGet({ request, waitUntil }) {
  const now = Date.now();
  if (memoryCache.items && memoryCache.expiresAt > now) {
    return json({ success: true, source: 'live', items: memoryCache.items });
  }

  // Cache API: 커스텀 도메인에서 동작 (*.pages.dev 에서는 저장되지 않을 수 있음 — 그럴 땐 메모리 캐시만 쓰인다)
  const cacheKey = new Request(new URL('/api/notices', request.url).toString(), { method: 'GET' });
  let cache = null;
  try {
    cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) {
      const items = await hit.json();
      memoryCache = { items, expiresAt: now + CACHE_TTL_SEC * 1000 };
      return json({ success: true, source: 'live', items });
    }
  } catch (e) { cache = null; }

  const items = await fetchLiveNotices();
  if (!items) {
    return json({ success: true, source: 'fallback', items: FALLBACK_NOTICES });
  }

  memoryCache = { items, expiresAt: now + CACHE_TTL_SEC * 1000 };
  if (cache) {
    const stored = new Response(JSON.stringify(items), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${CACHE_TTL_SEC}` },
    });
    waitUntil(cache.put(cacheKey, stored).catch(() => {}));
  }
  return json({ success: true, source: 'live', items });
}
