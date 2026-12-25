// 전체 달력(calList)·보관 칸(cleanLocs)·청소 루틴(cleanDaily, 가족 공유) 회귀 테스트: node tests/clean_test.js
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../android/assets/index.html', 'utf8');
const src = (html.match(/<script[^>]*>[\s\S]*?<\/script>/g) || []).filter((x) => x.includes('root.GC = {'))[0].replace(/^<script[^>]*>|<\/script>$/g, '');
const win = {}; new Function('window', 'self', 'globalThis', src).call(win, win, win, win);
const G = win.GC;
let bad = 0;
const eq = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g !== w) { bad++; console.log('❌', name, '\n  받음', g, '\n  기대', w); } };
const T = '2026-12-25', C = (name, room, days, start, did) => ({ id: 'c' + days, name, cat: 'dday', mode: 'dday', kind: 'clean', room, days, start, did });
// 청소 날짜: 지나면 D+로 남아요
const st = (it) => { const s = G.status(it, T, null); return [s.state, s.left]; };
eq('밀린 청소', st(C('변기', '욕실', 7, '2026-12-16', true)), ['over', -2]);
eq('오늘 청소', st(C('바닥', '거실·방', 3, '2026-12-22', true)), ['soon', 0]);
eq('한 달 주기', G.ddayInfo(C('배수구', '욕실', 30, '2026-12-25'), T).due, '2027-01-25');
// 아침 알림: 하루에 한 줄, 네이티브가 지난 줄을 건너뛰게 repeat
const L = [C('변기', '욕실', 7, '2026-12-16'), C('바닥', '거실·방', 3, '2026-12-22'), C('가습기', '가전', 7, '2026-12-19')], D = G.cleanDaily(L, T, 5);
eq('알림 하루 한 줄', D.map((x) => x.due), ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29']);
eq('알림 문구', [D[0].name, D[1].name], ['청소 2개 (변기·바닥)', '청소 3개 (변기·바닥 외 1)']);
eq('알림 하나', G.cleanDaily([L[0]], T, 1)[0].name, '변기 청소');
eq('알림 모양', [D[0].alert, D[0].repeat, G.cleanDaily([], T, 30).length], [0, true, 0]);
// 보관 칸: 기본 3칸은 늘 있고, 망가진 값은 버려요
eq('기본 칸', G.cleanLocs(undefined).map((x) => x.n), ['냉장', '냉동', '실온']);
eq('직접 만든 칸', G.cleanLocs([{ n: '김치냉장고', b: '냉장' }, { n: '냉장', b: '실온' }, { n: '김치냉장고', b: '냉동' }, { n: '<b>"x"</b>', b: '없는 값' }, null, { n: 5 }]),
  [{ n: '김치냉장고', b: '냉장' }, { n: '냉장', b: '냉장' }, { n: 'bx/b', b: '냉장' }, { n: '냉동', b: '냉동' }, { n: '실온', b: '실온' }]);
eq('칸 개수 제한', G.cleanLocs(Array.from({ length: 50 }, (_, i) => ({ n: '칸' + i, b: '실온' }))).length, G.LOC_MAX);
// 청소 값 검사
eq('망가진 청소', [G.okClean({ start: '어제' }), G.okClean({ start: '2026-13-40' }), G.okClean(null)], [false, false, false]);
const fix = { start: '2026-12-01', days: -3, room: '<img>', did: 1 }; G.okClean(fix); eq('청소 값 고침', fix, { start: '2026-12-01', days: 7, room: '기타' });
// 전체 달력: 반복은 그 달 것만 한 번씩, 옷장 전용 옷은 빼요
const items = [
  { id: 'a', name: '우유', cat: 'food', mode: 'expiry', kind: '유통기한', due: '2026-12-27', alert: 3 },
  { id: 'b', name: '구독', cat: 'dday', mode: 'dday', kind: 'sub', start: '2026-10-05', cycle: 'month', price: 1000, alert: 1 },
  { id: 'c', name: '셔츠', cat: 'clothes', mode: 'cycle', start: '2026-12-01', days: 7, noCycle: true, loc: '상의' },
  { id: 'd', name: '생일', cat: 'dday', mode: 'dday', kind: 'anniv', date: '1990-02-14', yearly: true, alert: 7 },
  C('변기', '욕실', 7, '2026-12-20', true)];
const cal = (y, m) => G.calList(items, null, T, y, m).map((x) => x.d + ' ' + x.it.name);
eq('12월', cal(2026, 12), ['2026-12-05 구독', '2026-12-27 우유', '2026-12-27 변기']);
eq('1월', cal(2027, 1), ['2027-01-05 구독']);
eq('2월', cal(2027, 2), ['2027-02-05 구독', '2027-02-14 생일']);
// 가족 공유: 예전 앱에는 '점검'으로 보이고, 새 앱에서는 청소로 돌아와요
const out = G.famOut(items[4]); eq('보내는 모양', [out.kind, out.cl, out.date, items[4].kind], ['repeat', 1, '2026-12-27', 'clean']);
const inc = G.parseFamily('GYOFAM1:' + JSON.stringify({ v: 1, items: [out, { id: 'z', name: '망가짐', cat: 'dday', mode: 'dday', kind: 'clean', start: 'x' }], locs: [{ n: '김치냉장고', b: '냉장' }] }));
eq('받은 모양', inc.items, [items[4]]); eq('받은 칸', inc.locs[0], { n: '김치냉장고', b: '냉장' });
console.log(bad ? '실패 ' + bad + '개' : '✅ 달력·보관 칸·청소 루틴 통과'); process.exit(bad ? 1 : 0);
