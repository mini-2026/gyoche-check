// 테스터 3명이 찾은 문제 회귀 테스트 (실제 화면을 눌러 확인): node tests/tester3_test.js
const { chromium } = require('playwright'), path = require('path');
const FILE = 'file://' + path.join(__dirname, '../android/assets/index.html');
let bad = 0; const ok = (n, c, x) => { console.log((c ? '✅ ' : '❌ ') + n + (c ? '' : ' → ' + JSON.stringify(x))); if (!c) bad++; };
const day = (n) => { const d = new Date(Date.now() + n * 864e5 + 9 * 36e5); return d.toISOString().slice(0, 10); };
const food = (id, name, o) => Object.assign({ id, name, cat: 'food', mode: 'expiry', kind: '유통기한', due: day(5), loc: '냉장', alert: 3, created: day(-9), upd: 1 }, o);
const price = (id, i, p) => ({ id: id + i, name: '쌀', key: '쌀', cat: 'food', price: p, qty: 1, date: day(-1 - (i % 300)) });
const base = (o) => Object.assign({ items: [], events: [], shop: [], prices: [], del: {}, set: { welcomed: true, asked: true, tabs: ['food', 'clothes', 'daily', 'car', 'dday', 'place'], plTab: 1, thLight2: 1, theme: 'light', news: 'v41-2026-11' }, car: { name: '내 차', km: null, log: [] } }, o);
(async () => {
  const b = await chromium.launch();
  const open = async (state, o = {}) => {
    const c = await b.newContext({ viewport: { width: 360, height: 740 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', hasTouch: true, isMobile: true }), p = await c.newPage();
    p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => /Content Security/.test(m.text()) && p.errs.push(m.text()));
    await c.route(/^https?:/, (r) => o.slow ? setTimeout(() => r.abort().catch(() => {}), o.slow) : r.abort());
    if (o.now) await p.clock.setFixedTime(new Date(o.now));
    await p.addInitScript(() => { window.__c = []; window.Android = new Proxy({}, { get: (t, k) => k === 'version' ? () => '2.0.19' : k === 'takeActions' ? () => '[]' : k === 'exactOk' ? () => true : k === 'isNight' ? () => false : (...a) => { window.__c.push([k, ...a]); } }); });
    if (state) await p.addInitScript((s) => { if (!localStorage.getItem('gyoche_v1')) localStorage.setItem('gyoche_v1', s); }, JSON.stringify(state));
    await p.goto(FILE); await p.waitForTimeout(300);
    p.S = () => p.evaluate(() => JSON.parse(localStorage.getItem('gyoche_v1')));
    p.tap = async (t, n = 0) => { await p.getByText(t, { exact: true }).filter({ visible: true }).nth(n).click({ timeout: 3000 }); await p.waitForTimeout(200); };
    p.tab = async (v) => { await p.click(`nav.tabs [data-v="${v}"]`); await p.waitForTimeout(200); };
    p.toast = () => p.evaluate(() => [...document.querySelectorAll('.toast')].map((x) => x.innerText).join('|'));
    p.end = async (n) => { ok(n + ' 화면 오류 0', !p.errs.length, p.errs); await c.close(); };
    return p;
  };
  const fam = (o) => 'GYOFAM1:' + JSON.stringify(Object.assign({ v: 1, from: '가족', at: 1, cats: ['food', 'shop', 'car'], items: [], events: [], shop: [], prices: [], barcodes: {}, del: {} }, o));
  const recv = async (p, t) => { await p.evaluate((x) => window.onSharedText(x), t); await p.waitForTimeout(300); if (!(await p.locator('[data-y]').count())) console.log('화면:', await p.evaluate(() => (document.querySelector('.sheet') || document.querySelector('.toast') || document.body).innerText.slice(0, 200))); await p.click('[data-y]', { timeout: 3000 }); await p.waitForTimeout(200); };
  let p, s;
  // 가족 합치기
  const N = (id, n, v) => Array.from({ length: n }, (_, i) => price(id, i, v));
  p = await open(base({ items: [food('i1', '우유')], prices: N('m', 400, 1000), events: [{ id: 'e1', itemId: 'x', name: '두부', cat: 'food', type: 'eaten', date: day(-2), at: 5 }], shop: [{ id: 's1', name: '양파', cat: 'food', at: day(0) }], car: { name: '쏘렌토', km: 121000, log: [{ date: day(-3), km: 121000 }] } }));
  await p.evaluate(() => document.querySelector('[aria-label="장보기 목록"]').click()); await p.waitForTimeout(200);
  await p.click('[data-shdel=s1]'); await p.waitForTimeout(200); if (await p.locator('[data-y]').count()) { await p.click('[data-y]'); await p.waitForTimeout(200); }
  s = await p.S(); ok('장보기 지운 표시', !s.shop.length && !!s.del.s1, [s.shop, s.del]);
  await p.evaluate(() => window.onBackKey()); 
  const big = fam({ items: [food('i2', '김치'), { id: 'cc', name: '엔진오일', cat: 'car', mode: 'car', intKm: 10000, intDays: 365, lastKm: 20000, lastDate: day(-30), upd: 1 }], prices: N('f', 400, 2000), shop: [{ id: 's1', name: '양파', cat: 'food' }], car: { name: '모닝', km: 21000, log: [{ date: day(-1), km: 21000 }] } });
  await recv(p, big + ' '.repeat(210000)); s = await p.S();
  ok('내 가격 400 + 가족 400', s.prices.filter((x) => x.id[0] === 'm').length === 400 && s.prices.length === 800, s.prices.length);
  ok('다른 차는 안 섞임', s.car.km === 121000 && !s.items.some((i) => i.id === 'cc'), s.car);
  ok('지운 장보기 안 살아남', !s.shop.length, s.shop); ok('김치는 합쳐짐', s.items.length === 2, s.items.length);
  await p.tap('되돌리기'); s = await p.S(); ok('합치기 되돌리기', s.items.length === 1 && s.prices.length === 400 && !s.del.i2, [s.items.length, s.del]);
  await recv(p, big); s = await p.S(); ok('되돌린 뒤 다시 합치기', s.items.length === 2, s.items.length); await p.end('가족');
  p = await open(base({ items: [{ id: 'sub', name: '티빙', cat: 'dday', mode: 'dday', kind: 'sub', start: day(-40), cycle: 'month', price: 9500, alert: 1, use: [day(-3)], upd: 5 }], car: { name: '내 차', km: 50000, log: [{ date: day(-9), km: 50000 }] } }));
  await recv(p, fam({ items: [{ id: 'sub', name: '티빙', cat: 'dday', mode: 'dday', kind: 'sub', start: day(-40), cycle: 'month', price: 9500, alert: 1, memo: '가족', upd: 9 }], car: { name: '내 차', km: 50600, log: [{ date: day(-1), km: 50600 }] } }));
  s = await p.S(); ok('최근 사용 유지', s.items[0].memo === '가족' && Array.isArray(s.items[0].use), s.items[0]); ok('같은 차는 합쳐짐', s.car.km === 50600, s.car.km); await p.end('구독');
  // 백업 비밀번호
  p = await open(base({ items: [food('i1', '비밀우유')] }), { slow: 1500 });
  await p.click('#ver'); await p.locator('#bk-pw').fill('pass-word-12'); await p.waitForTimeout(1900);
  ok('비밀번호 칸 유지', await p.locator('#bk-pw').inputValue() === 'pass-word-12', '비워짐');
  await p.getByText('백업 파일로 저장').click(); await p.waitForFunction(() => window.__c.some((x) => x[0] === 'backupSave'), null, { timeout: 15000 });
  const sv = await p.evaluate(() => window.__c.find((x) => x[0] === 'backupSave')[2]); ok('잠긴 파일', sv.includes('"enc":1') && !sv.includes('비밀우유'), sv.slice(0, 80));
  await p.evaluate(() => AppInfo.backupDone(true)); ok('저장 뒤 칸 비움', await p.locator('#bk-pw').inputValue() === '', 1);
  await p.evaluate(() => AppInfo.backupOpened(JSON.stringify({ repo: 'mini-2026/gyoche-check', ls: { gyoche_v1: '{}' } }))); ok('빈 백업 거절', !(await p.locator('[data-bk=apply]').count()), 1); await p.end('백업');
  // 빠르게 고치기 → 전체 고치기 / 닫기
  p = await open(base({ items: [food('i1', '우유', { qty: 2, qty0: 3, price: 6000 })] }));
  const quick = async () => { await p.locator('[aria-label*="빠르게"],[data-more],[data-qe]').first().click(); await p.waitForTimeout(200); };
  await quick(); await p.fill('#q-memo', '맛있음'); await p.click('.sheet [data-x]'); ok('닫을 때 물어봄', await p.locator('.leave-ask').isVisible(), 0); await p.tap('계속 적기');
  await p.fill('#q-name', '서울우유'); await p.tap('전체 고치기'); if (!(await p.locator('#f-name').count())) console.log(p.errs, await p.evaluate(() => document.querySelector('.sheet') && document.querySelector('.sheet').innerText.slice(0, 300))); ok('적은 것 가져감', await p.locator('#f-name').inputValue() === '서울우유' && (await p.locator('#f-memo, .sheet textarea').first().inputValue()) === '맛있음', await p.locator('#f-name').inputValue());
  await p.click('.sheet [data-x]'); ok('옮긴 창도 물어봄', await p.locator('.leave-ask').isVisible(), 0); await p.locator('.la-save').click(); await p.waitForTimeout(300);
  s = await p.S(); ok('저장·개당 가격 유지', s.items[0].name === '서울우유' && s.items[0].qty0 === 3, s.items[0]); await p.end('고치기');
  // 1분 정리: 3개 버리면 3개
  p = await open(base({ items: [food('i1', '두부', { qty: 3, qty0: 3, price: 6000, due: day(1) }), food('i2', '김')] }));
  await p.locator('[data-check]').first().click(); await p.waitForTimeout(200); await p.locator('[data-ck=discard]').click(); await p.waitForTimeout(200);
  s = await p.S(); const dn = s.events.filter((e) => e.type === 'discard'); ok('버린 개수·금액', dn.length === 3 && dn.every((e) => e.price === 2000), dn.map((e) => e.price)); await p.locator('[data-ck=undo]').click(); s = await p.S(); ok('정리 되돌리기', !s.events.length && s.items.length === 2, s.events.length); await p.end('정리');
  // 자동차
  const car = { id: 'oil', name: '엔진오일', cat: 'car', mode: 'car', intKm: 10000, intDays: 365, lastKm: 520000, lastDate: day(-20), alert: 30, alertKm: 1000 };
  p = await open(base({ items: [car], car: { name: '내 차', km: 520000, log: [{ date: day(-1), km: 520000 }] } }));
  await p.tab('car'); await p.locator('#app [data-id=oil], #app [data-open=oil], #app .item').first().click(); await p.waitForTimeout(200); await p.tap('교체했어요');
  await p.evaluate((d) => { const i = document.querySelector('#d-d'); i.value = d; i.dispatchEvent(new Event('change', { bubbles: true })); }, day(-90)); await p.fill('#d-k', '510000'); await p.click('#d-go'); await p.waitForTimeout(200);
  s = await p.S(); ok('예전 교체는 지난 기록으로만', s.items[0].lastDate === day(-20) && s.events.length === 1, s.items[0]);
  await p.click('#app [data-car=km]'); await p.fill('#k-v', '52100'); await p.click('#k-go'); ok('한 번 확인', /한 번 더/.test(await p.toast()), await p.toast()); await p.click('#k-go'); await p.waitForTimeout(200);
  s = await p.S(); ok('주행거리 고침', s.car.km === 52100 && s.items[0].lastKm === 52100, s.car); await p.end('자동차');
  // 장보기 쉼표 · 직접 입력 · 치과 · 결산
  p = await open(); await p.waitForTimeout(700); for (const t of ['시작하기']) { const w = p.getByText(t, { exact: true }); if (await w.count()) await w.first().click(); }
  await p.waitForTimeout(200); await p.tap('직접 입력'); await p.fill('#f-name', '우유'); await p.locator('#f-name').blur(); await p.locator('.sheet .btn[data-save]').click(); await p.waitForTimeout(300);
  s = await p.S(); ok('직접 입력 날짜 채움', s.items.length === 1 && s.items[0].due > day(0), s.items);
  await p.evaluate(() => document.querySelector('[aria-label="장보기 목록"]').click()); await p.waitForTimeout(200); await p.fill('#sh-new', '양파, 두부, 휴지'); await p.click('#sh-add'); await p.waitForTimeout(200);
  s = await p.S(); ok('쉼표로 나눠 담기', s.shop.map((x) => x.name + x.cat).join() === '양파food,두부food,휴지daily', s.shop); await p.evaluate(() => window.onBackKey());
  await p.tab('dday'); await p.click('#app [data-dvoice-e]'); await p.waitForTimeout(200);
  await p.evaluate(() => window.onNative({ type: 'voice', ok: true, text: '치과 예약 1월 5일' })); await p.waitForTimeout(300);
  const y = p.locator('#d-yearly'); ok('치과는 매년 반복 꺼짐', await y.count() && !(await y.isChecked()), await p.evaluate(() => document.querySelector('.sheet') && document.querySelector('.sheet').innerText.slice(0, 80))); await p.end('등록');
  p = await open(base({ events: [{ id: 'e1', itemId: 'x', name: '두부', cat: 'food', type: 'eaten', date: '2026-12-20', at: Date.parse('2026-12-20') }] }), { now: '2027-01-02T10:00:00+09:00' });
  await p.tab('stats'); await p.click('[data-mn="-1"]'); await p.waitForTimeout(200); await p.click('#app [data-year]'); await p.waitForTimeout(300); ok('지난해 결산', /2026년 결산/.test(await p.locator('.sheet h2').innerText()), await p.locator('.sheet h2').innerText()); await p.end('결산');
  // 오늘 입은 옷: 고르기만 하고 닫아도 물어봄
  p = await open(base({ items: [{ id: 'j', name: '청바지', cat: 'clothes', mode: 'cycle', start: day(-9), days: 730, noCycle: true, loc: '하의', alert: 0, created: day(-9) }] }));
  const wear = async () => { const g = p.getByText('오늘 입은 옷 고르기'); if (!(await g.count())) { await p.getByText(/기록하기/).first().click(); await p.waitForTimeout(200); } if (await g.count()) await g.first().click(); };
  await p.tab('clothes'); await wear(); await p.waitForTimeout(200); await p.click('.sheet [data-x]'); await p.waitForTimeout(200); ok('안 고르면 그냥 닫힘', !(await p.locator('.sheet').count()), 1);
  await wear(); await p.waitForTimeout(200); await p.click('[data-wid=j]'); await p.waitForTimeout(200); await p.click('.sheet [data-x]'); ok('고르고 닫으면 물어봄', await p.locator('.leave-ask').isVisible(), 0); await p.locator('.la-save').click(); await p.waitForTimeout(200);
  s = await p.S(); ok('입은 옷 저장', JSON.stringify(s.wear).includes('"j"'), s.wear); await p.end('옷');
  // ── 남은 문제 6가지 ──
  p = await open(base({ items: [food('i1', '우유'), food('i2', '두부')], places: [{ id: 'pl1', name: '동네의원', h: ['', '', '', '', '', '', ''], hnote: '둘째 화요일 쉼' }] }), { now: '2026-12-29T10:00:00+09:00' });
  const top = await p.evaluate(() => document.querySelector('#app .item').getBoundingClientRect().top); ok('첫 음식이 화면 위 60% 안', top < 740 * 0.6, top);
  ok('0개뿐인 이번 달 줄 숨김', !(await p.locator('#app').innerText()).includes('이번 달 버린'), 1);
  const g = await p.evaluate(() => { const G = GC, t = '2026-12-29';
    const e = (...l) => (G.parseExpiry(l, t) || {}).date || null, v = (x) => G.parseVoice(x, t)[0], c = (n) => (G.guess(n) || {}).cat;
    return { d1: e('유통기한 12.30'), d2: e('소비기한 1월 3일'), d3: e('유통기한', '01.05'), d4: e('유통기한 2027.02.01'), d5: e('제조 12.20'), d6: e('유통기한 별도표기 1.5L'), d7: e('제조일 12.20 유통기한 1.10'), d8: e('12.30'), jan: (G.parseExpiry(['유통기한 12.30'], '2027-01-05') || {}).date,
      ny: v('우유 내년 1월 3일까지'), each: v('우유 2개 3천원씩'), house: ['휴지 30롤', '물티슈', '주방세제', '키친타월', '건전지', '섬유유연제', '우유비누'].map(c).join(), eat: ['우유', '신라면봉지', '대파', '양파', '딸기'].map(c).join(),
      rc: G.parseReceipt(['이마트', '2026-12-28', '서울우유 1L 2,980', '휴지 30롤 15,900', '주방세제 4,500'], t).items.map((x) => x.name + ':' + x.cat + ':' + x.matched).join('|'), liq: ['서울우유', '초코우유', '간장', '우유식빵', '커피믹스', '삼겹살', '간장게장'].map((x) => +G.isLiquid(x)).join('') }; });
  ok('연도 없는 기한', g.d1 === '2026-12-30' && g.d2 === '2027-01-03' && g.d3 === '2027-01-05' && g.d4 === '2027-02-01' && g.jan === '2026-12-30' && g.d7 === '2027-01-10', g);
  ok('기한이 아닌 숫자는 그대로 안 읽음', !g.d5 && !g.d6 && !g.d8, g); ok('말: 내년', g.ny.name === '우유' && g.ny.due === '2027-01-03', g.ny); ok('말: 씩', g.each.name === '우유' && g.each.qty === 2 && g.each.price === 6000, g.each);
  ok('생필품 구분', !/food|,,/.test(g.house) && g.house.split(',').every((x) => x === 'daily'), g.house); ok('음식은 음식', g.eat.split(',').every((x) => x === 'food'), g.eat); ok('영수증 휴지·세제', /휴지[^|]*:daily:true/.test(g.rc) && /주방세제:daily:true/.test(g.rc) && /우유[^|]*:food/.test(g.rc), g.rc); ok('액체 구분', g.liq === '1110000', g.liq);
  await p.click('[data-search]'); await p.fill('#q', '김치찌개'); await p.waitForTimeout(250); await p.locator('[data-rq]').first().click(); await p.waitForTimeout(250); ok('찾기에서 레시피 열림', /김치찌개/.test(await p.locator('.sheet h2').innerText()), 1);
  await p.click('.sheet [data-x]'); await p.waitForTimeout(250); ok('닫으면 찾기로', await p.locator('#q').inputValue().catch(() => '') === '김치찌개', 1);
  await p.fill('#q', '둘째 화요일'); await p.waitForTimeout(250); ok('쉬는 날 메모로 찾기', await p.locator('[data-plq]').count() === 1, 1); await p.end('찾기');
  p = await open(base({ items: [food('i1', '두부')], shop: [{ id: 's1', name: '양파', cat: 'food' }] })); await p.click('#fab'); await p.waitForTimeout(300); await p.fill('#qa-name', '모름'); await p.press('#qa-name', 'Enter'); await p.waitForSelector('#f-name', { timeout: 3000 });
  await p.fill('#f-name', '매일우유'); await p.evaluate(() => { document.querySelector('#f-pbox').open = true; }); ok('우유는 ml', await p.locator('#f-u2').inputValue() === 'ml', 1);
  await p.fill('#f-amt', '1'); await p.click('[data-big]'); ok('1ml → 1L', await p.locator('#f-u2').inputValue() === 'L' && !(await p.locator('[data-big]').count()), 1);
  await p.selectOption('#f-u2', '개'); await p.fill('#f-amt', ''); await p.fill('#f-name', '간장'); ok('고른 단위 유지', await p.locator('#f-u2').inputValue() === '개', 1); await p.evaluate(() => window.onBackKey()); await p.end('용량');
  p = await open(base({ items: [food('i1', '두부')], shop: [{ id: 's1', name: '양파', cat: 'food' }] })); await p.click('[data-shop]'); await p.waitForTimeout(200);
  const bx = await p.locator('[data-shdel]').first().boundingBox(); ok('빼기 48px', bx.width >= 48 && bx.height >= 48, bx); await p.evaluate(() => window.onBackKey());
  for (const th of ['light', 'dark']) { const r = await p.evaluate((t) => { document.documentElement.dataset.theme = t; const d = document.createElement('div'); d.style.background = 'var(--card)'; d.innerHTML = '<div class="pcgrid"><span class="wd sun">일</span><span class="wd sat">토</span></div><button class="chip quick">+</button>'; document.body.append(d);
    const L = (c) => { const a = c.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }, K = (a, z) => { const x = [L(a), L(z)].sort((m, n) => n - m); return (x[0] + .05) / (x[1] + .05); };
    const S = (e) => getComputedStyle(e), bg = S(d).backgroundColor, q = d.querySelector('.chip'), o = [K(S(d.querySelector('.sun')).color, bg), K(S(d.querySelector('.sat')).color, bg), K(S(q).color, S(q).backgroundColor)]; d.remove(); return o; }, th); ok('글자 대비 4.5 이상 ' + th, r.every((x) => x >= 4.5), r); }
  await p.end('접근성');
  await b.close(); console.log(bad ? '실패 ' + bad + '개' : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('❌ 중단', e.message.slice(0, 600)); process.exit(1); });
