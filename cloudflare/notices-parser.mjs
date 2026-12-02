// 연암공대 공지 HTML → 공지 목록
// 기존 local-server/server/notices.js 의 파싱 로직을 그대로 옮긴 것 (Node 전용 코드 없음).
// functions/api/notices.js 가 사용하고, test/notices-parser.test.mjs 가 검사한다.

export const NOTICE_SOURCE_URLS = [
  'https://www.yc.ac.kr/www/yc-notice.do',
];

export const FALLBACK_NOTICES = [
  { title: '[학사] 2학기 기말고사 일정 안내', date: '2026-11-20', category: '연암공대', url: 'https://www.yc.ac.kr/www/index.do' },
  { title: '[장학] 2027학년도 1학기 교내 장학금 신청 안내', date: '2026-11-18', category: '연암공대', url: 'https://www.yc.ac.kr/www/index.do' },
  { title: '[행사] 겨울학기 계절수업 수강신청 안내', date: '2026-11-15', category: '연암공대', url: 'https://www.yc.ac.kr/www/index.do' },
  { title: '[시설] 도서관 시험기간 24시간 운영 안내', date: '2026-11-12', category: '연암공대', url: 'https://www.yc.ac.kr/www/index.do' },
];

function decodeEntities(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]*>/g, ' '));
}

function resolveUrl(href, baseUrl) {
  if (!href || href.startsWith('javascript:') || href.startsWith('#')) return baseUrl;
  try {
    return new URL(href, baseUrl).toString();
  } catch (e) {
    return baseUrl;
  }
}

export function parseNoticesFromHtml(html, pageUrl) {
  const results = [];
  const seen = new Set();
  const linkRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[1];
    if (!/yc-notice\.do/i.test(href) && !/articleNo=\d+/i.test(href)) continue;
    if (/mode=list/i.test(href) && !/articleNo=\d+/i.test(href)) continue;

    const title = stripTags(match[2]);
    if (!title || title.length < 2 || title.length > 200) continue;
    if (/^(공지사항|목록|글쓰기|검색|이전|다음|처음|마지막|\d+)$/.test(title)) continue;

    const fullUrl = resolveUrl(href, pageUrl);
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);

    // 날짜는 보통 제목 뒤 칸에 있으므로 링크 뒤를 먼저 보고, 없을 때만 앞을 본다.
    // (예전에는 앞 200자부터 한 번에 찾아서, 행이 짧으면 윗줄 공지의 날짜를 가져오는 문제가 있었다)
    const DATE_RE = /\b((?:20)?\d{2}[.\-]\d{1,2}[.\-]\d{1,2})\b/;
    const end = match.index + match[0].length;
    const after = stripTags(html.slice(end, end + 400));
    const before = stripTags(html.slice(Math.max(0, match.index - 200), match.index));
    const dateMatch = after.match(DATE_RE) || before.match(DATE_RE);
    let date = '';
    if (dateMatch) {
      const parts = dateMatch[1].replace(/\./g, '-').split('-');
      const year = parts[0].length === 2 ? `20${parts[0]}` : parts[0];
      date = `${year}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
    }

    results.push({ title, date, category: '공지사항', url: fullUrl });
    if (results.length >= 15) break;
  }

  return results;
}
