// 말로 등록(parseVoice) 개수·기한 읽기 회귀 테스트: node tests/voice_test.js
const fs = require('fs');
const L = fs.readFileSync(__dirname + '/../android/assets/index.html', 'utf8').split('\n');
const at = (k) => L.findIndex((l) => l.includes(k));
const pick = (k) => L[at(k)];
const body = [pick('function pad(n)'), pick('function ymd(d)'), pick('function parseYmd(s)'), pick('function addDays(s, n)'), pick('var STORES ='),
  ...L.slice(at('══ 말로 등록'), at('══ 직접 만든 음식'))].join('\n');
const parseVoice = new Function(body + '\nreturn parseVoice;')();
const cases = [['귤 열다섯 개', 15, '귤'], ['두유 스물네 개', 24, '두유'], ['계란 서른 개', 30, '계란'], ['라면 열세 봉지', 13, '라면'],
  ['계란 열두 개', 12, '계란'], ['물 스무 병', 20, '물'], ['사과 네 개', 4, '사과'], ['서른 살 기념 케이크', 1, '서른 살 기념 케이크'],
  ['치즈 일곱 장', 7, '치즈'], ['김 3장', 3, '김'], ['우유 내일까지', 1, '우유', '2026-12-06'], ['두부 모레까지', 1, '두부', '2026-12-07'],
  ['빵 일주일 뒤까지', 1, '빵', '2026-12-12'], ['고기 2주 뒤', 1, '고기', '2026-12-19'], ['햄 사흘 후', 1, '햄', '2026-12-08'], ['내일 먹을 빵', 1, '내일 먹을 빵'],
  ['우유 20일까지', 1, '우유', '2026-12-20'], ['우유 3일까지', 1, '우유', '2027-01-03'], ['우유 12/20까지', 1, '우유', '2026-12-20'], ['우유 12.20까지', 1, '우유', '2026-12-20'],
  ['우유 2/30까지', 1, '우유', '2027-02-28'], ['우유 1.5L', 1, '우유 1.5L'], ['콜라 3.5달러', 1, '콜라']];
let bad = 0;
for (const [s, q, n, d] of cases) { const r = parseVoice(s, '2026-12-05')[0] || {}; if (r.qty !== q || r.name !== n || r.due !== d) { bad++; console.log('❌', s, JSON.stringify(r)); } }
console.log(bad ? '❌ ' + bad + '개 실패' : '✅ 말로 등록 개수 ' + cases.length + '개');
process.exit(bad ? 1 : 0);
