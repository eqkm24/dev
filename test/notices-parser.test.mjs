import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNoticesFromHtml } from '../cloudflare/notices-parser.mjs';

const PAGE = 'https://www.yc.ac.kr/www/yc-notice.do';

test('공지 링크에서 제목·날짜·절대 URL을 뽑는다', () => {
  const html = `
    <table>
      <tr><td><a href="?mode=view&amp;articleNo=33057">[학사] 2학기 기말고사 &amp; 시간표 안내</a></td><td>2026.11.20</td></tr>
      <tr><td><a href="yc-notice.do?mode=view&articleNo=33001">[장학] 장학금 신청</a></td><td>26-11-18</td></tr>
    </table>`;
  const items = parseNoticesFromHtml(html, PAGE);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, '[학사] 2학기 기말고사 & 시간표 안내');
  assert.equal(items[0].date, '2026-11-20');
  assert.match(items[0].url, /^https:\/\/www\.yc\.ac\.kr\/www\/.*articleNo=33057/);
  assert.equal(items[1].date, '2026-11-18');
});

test('목록·페이지 번호 링크와 중복 링크는 버린다', () => {
  const html = `
    <a href="yc-notice.do?mode=list">공지사항</a>
    <a href="yc-notice.do?mode=list&page=2">2</a>
    <a href="?mode=view&articleNo=1">첫 공지</a>
    <a href="?mode=view&articleNo=1">첫 공지</a>
    <a href="/www/index.do">홈</a>`;
  const items = parseNoticesFromHtml(html, PAGE);
  assert.deepEqual(items.map((i) => i.title), ['첫 공지']);
});

test('최대 15개까지만 돌려준다', () => {
  const html = Array.from({ length: 30 }, (_, i) => `<a href="?mode=view&articleNo=${i + 1}">공지 ${i + 1}</a>`).join('');
  assert.equal(parseNoticesFromHtml(html, PAGE).length, 15);
});

test('실제 게시판 구조: 메뉴 링크는 버리고, 태그가 길어도 같은 행의 날짜를 찾는다', () => {
  const longMarkup = '<span class="ico-new">NEW</span>'
    + '<span class="file-type zip" title="첨부파일 형식">zip</span>'.repeat(8)
    + '<span class="writer">교무처</span>';
  const row = (no, title, date) => `
    <tr>
      <td class="num">${no}</td>
      <td class="subject"><a href="/www/yc-notice.do?mode=view&amp;articleNo=${no}&amp;article.offset=0&amp;articleLimit=10" title="${title}">${title}</a>${longMarkup}<span class="date">${date}</span><span>조회수 435</span></td>
      <td class="writer">교무처</td>
      <td class="date">${date}</td>
      <td class="hit">435</td>
    </tr>`;
  const html = `
    <nav><a href="/www/yc-notice.do">연암광장</a><a href="#nohref">연암광장</a></nav>
    <h2>연암광장</h2>
    <table><tbody>${row(33057, '2학기 기말고사 시간표 안내', '26.12.01')}${row(33052, '헌혈버스 방문 안내', '26.11.28')}</tbody></table>`;
  const items = parseNoticesFromHtml(html, PAGE);
  assert.deepEqual(items.map((i) => [i.title, i.date]), [
    ['2학기 기말고사 시간표 안내', '2026-12-01'],
    ['헌혈버스 방문 안내', '2026-11-28'],
  ]);
  assert.ok(items.every((i) => /[?&]articleNo=\d+/.test(i.url) && !i.url.includes('&amp;')));
});
