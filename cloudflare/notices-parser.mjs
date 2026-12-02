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

const DATE_RE = /\b((?:20)?\d{2}[.\-]\d{1,2}[.\-]\d{1,2})\b/;

// start~end 구간(링크)을 감싸는 <tr>…</tr> 를 돌려준다. 표 안이 아니면 null.
function findRow(html, start, end) {
  const lower = html.toLowerCase();
  const rowStart = lower.lastIndexOf('<tr', start);
  if (rowStart < 0) return null;
  const closedBefore = lower.indexOf('</tr>', rowStart);
  if (closedBefore >= 0 && closedBefore < start) return null; // 이미 닫힌 행 → 링크는 표 밖
  const rowEnd = lower.indexOf('</tr>', end);
  if (rowEnd < 0 || rowEnd - rowStart > 20000) return null;
  return html.slice(rowStart, rowEnd);
}

export function parseNoticesFromHtml(html, pageUrl) {
  const results = [];
  const seen = new Set();
  const linkRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = linkRegex.exec(html)) !== null) {
    const href = match[1].replace(/&amp;/g, '&'); // HTML 안의 &amp; → 실제 주소의 &
    // 실제 공지 글 링크에는 항상 articleNo 가 붙는다.
    // (상단 메뉴 '연암광장'처럼 yc-notice.do 로만 가는 링크는 공지가 아니므로 버린다)
    if (!/articleNo=\d+/i.test(href)) continue;

    const title = stripTags(match[2]);
    if (!title || title.length < 2 || title.length > 200) continue;
    if (/^(공지사항|목록|글쓰기|검색|이전|다음|처음|마지막|\d+)$/.test(title)) continue;

    const fullUrl = resolveUrl(href, pageUrl);
    if (seen.has(fullUrl)) continue;
    seen.add(fullUrl);

    // 날짜(예: 26.12.01)는 공지가 들어 있는 표의 행(<tr>) 안에 있다. 제목과 날짜 사이에
    // 태그가 많아 글자 수로 자르면 놓치므로, 행 전체에서 찾는다.
    // 표가 아닌 구조면 링크 뒤(넉넉히) → 링크 앞 순서로 찾는다.
    const end = match.index + match[0].length;
    const row = findRow(html, match.index, end);
    const after = stripTags(html.slice(end, end + 1500));
    const before = stripTags(html.slice(Math.max(0, match.index - 300), match.index));
    const dateMatch = (row && stripTags(row).match(DATE_RE)) || after.match(DATE_RE) || before.match(DATE_RE);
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
