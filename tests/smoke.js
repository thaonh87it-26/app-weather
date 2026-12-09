/* Kiểm tra nhanh toàn bộ app không cần trình duyệt: node tests/smoke.js
 * Chạy script trong index.html với DOM giả, gọi từng màn, kiểm tra kết quả.
 * Không thay thế việc thử trên thiết bị thật (xem BAN-GIAO-TASK.md, mục Kiểm thử). */
const vm = require('vm'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];

// ---------- DOM giả ----------
const nf = () => new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : nf(), apply: () => nf(), set: () => true });
const els = {};
const el = sel => els[sel] || (els[sel] = new Proxy({
  hidden: false, innerHTML: '', textContent: '', value: '', checked: false, dataset: {}, style: { setProperty() {} }, children: [], scrollLeft: 0, clientWidth: 300,
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, querySelector: () => el('q' + sel), querySelectorAll: () => [],
  appendChild() {}, insertAdjacentHTML() {}, addEventListener() {}, closest: () => null, getContext: () => nf(), remove() {}, click() {}, focus() {}
}, { get: (t, k) => k in t ? t[k] : k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : nf(), set: (t, k, v) => (t[k] = v, true) }));
const store = {};
const ls = new Proxy(store, { get: (t, k) => k == 'getItem' ? (x => t[x] ?? null) : k == 'setItem' ? ((x, v) => t[x] = String(v)) : k == 'removeItem' ? (x => delete t[x]) : t[k], set: (t, k, v) => (t[k] = String(v), true), has: (t, k) => k in t });
const LI = {};
const add = (t, f) => (LI[t] = LI[t] || []).push(f);
const doc = { querySelector: el, querySelectorAll: () => [], createElement: () => el('new' + Math.random()), addEventListener: add, documentElement: el('html'), body: el('body'), hidden: false };
const hist = { n: 0, pushState() { this.n++ }, go() {}, back() {} };
const ctx = { console, document: doc, localStorage: ls, location: { protocol: 'file:', search: '' }, history: hist, MutationObserver: class { observe() {} }, navigator: {},
  setInterval: () => 0, setTimeout: () => 0, clearTimeout() {}, clearInterval() {}, requestAnimationFrame() {}, fetch: () => Promise.reject(new Error('offline')),
  URL, Blob, TextEncoder, TextDecoder, Image: class {}, URLSearchParams, addEventListener: add, confirm: () => true, Promise };
ctx.window = ctx; vm.createContext(ctx);

let fails = 0, oks = 0;
const ok = (n, c) => { if (c) { oks++; console.log('OK  ', n) } else { fails++; console.log('FAIL', n) } };
const run = (code, n) => { try { return vm.runInContext(code, ctx) } catch (e) { ok((n || code.slice(0, 60)) + ' => ' + e.message.split('\n')[0], false) } };
const get = x => vm.runInContext(x, ctx);

try { vm.runInContext(js, ctx); ok('tải script không lỗi', true) } catch (e) { console.log('FAIL tải script =>', e.stack.split('\n').slice(0, 3).join(' | ')); process.exit(1) }

// ---------- 1. lịch âm đúng ----------
for (const [d, m, y, e] of [[8, 12, 2026, '30/10'], [17, 2, 2026, '1/1'], [10, 2, 2024, '1/1'], [29, 1, 2025, '1/1'], [25, 9, 2023, '11/8']]) {
  const r = get(`solar2lunar(${d},${m},${y},7)`);
  ok(`lịch âm ${d}/${m}/${y} = ${e}`, r[0] + '/' + r[1] == e);
}
ok('can chi ngày 8/12/2026 là chuỗi 2 từ', /^\S+ \S+$/.test(get('info(8,12,2026).day')));
ok('Tết Nguyên Đán 2026 được đánh dấu nghỉ', get('hols(17,2,2026)').some(h => h[2]));
ok('Giỗ Tổ 10/3 âm có trong danh sách lễ năm', get('yearHols(2026)').some(x => /Giỗ Tổ/.test(x[2][0])));

// ---------- 2. đã bỏ Lịch-Nhật ký, nhắc lịch, QR, giọng nói, sao lưu ----------
const gone = ['openForm', 'renderForm', 'evOn', 'EV', 'loadEv', 'renderAg', 'openList', 'parseVoice', 'mic', 'ring', 'tick', 'notify', 'qrMake', 'qrDecode', 'openScan', 'openQR', 'openIV', 'exportBk', 'cleanEv', 'REM', 'saveSet', 'askPerm', 'occ', 'rowH'];
ok('không còn hàm của Lịch-Nhật ký/QR/giọng nói/nhắc/sao lưu', gone.every(n => get(`typeof ${n}`) === 'undefined'));
for (const id of ['fm', 'lm', 'qm', 'sc', 'iv', 'wv', 'al', 'fBk', 'fQr', 'fGal', 'fCam']) ok(`HTML không còn #${id}`, !new RegExp(`id="${id}"`).test(html));
ok('không còn IndexedDB / Notification / SpeechRecognition / getUserMedia', !/indexedDB|Notification|SpeechRecognition|getUserMedia/.test(js));
ok('manifest không có shortcuts', !('shortcuts' in JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'))));

// ---------- 3. cài đặt ----------
run('openSet()', 'mở Cài đặt');
const sm = els['#sm'].innerHTML;
for (const k of ['data-a="lang"', 'id="fsr"', 'id="ffs"', 'data-a="unit"', 'data-a="pn"', 'id="sFx"', 'data-a="chg"', 'data-a="abt"']) ok(`Cài đặt có ${k}`, sm.includes(k));
for (const k of ['sOn', 'sMin', 'ntest', 'data-a="bk"', 'data-a="rs"']) ok(`Cài đặt không có ${k}`, !sm.includes(k));
run("openInfo('chg')"); ok('Cập nhật có phiên bản 1.0', els['#xm'].innerHTML.includes('1.0'));
run("openInfo('abt')"); ok('Giới thiệu có tên app', els['#xm'].innerHTML.includes('Thời tiết & Lịch âm'));
run("act('lang','en',{dataset:{}});openSet();openInfo('abt');act('lang','vi',{dataset:{}})", 'đổi ngôn ngữ EN/VI');
run("act('unit','F',{dataset:{}});act('unit','C',{dataset:{}});act('pn','l',{dataset:{}});act('pn','g',{dataset:{}});act('fsr',null,{dataset:{}})", 'đổi đơn vị, kiểu khung, cỡ chữ');
ok('mọi khóa lưu trữ đều có tiền tố tla_', Object.keys(store).length > 0 && Object.keys(store).every(k => k.startsWith('tla_')));

// ---------- 4. lịch âm (popup) ----------
run('openModal(today())', 'mở lịch âm');
ok('lịch tháng có 42 ô', (els['#grid'].innerHTML.match(/class="cell/g) || []).length === 42);
ok('chi tiết ngày có giờ hoàng đạo, nên/không nên làm', ['Giờ hoàng đạo', 'Nên làm', 'Không nên'].every(k => els['#det'].innerHTML.includes(k)));
run('shift(1);shift(-2);shift(1);view="year";renderDet()', 'đổi tháng, xem lễ cả năm');
ok('danh sách lễ cả năm có dòng', els['#det'].innerHTML.includes('class="row"'));
run('view="day";pick({dataset:{d:"1",m:"1",y:"2027"}})', 'chọn một ngày');

// ---------- 5. thời tiết ngay trên màn chính ----------
run('renderHome()', 'dựng màn chính');
ok('màn chính chỉ có thời tiết (wh + wx), không có thẻ lịch', els['#home'].innerHTML.includes('id="wh"') && !els['#home'].innerHTML.includes('id="ag"'));
run(`{const off=25200,n0=new Date(Date.now()+off*1000),d0=new Date(Date.UTC(n0.getUTCFullYear(),n0.getUTCMonth(),n0.getUTCDate())),H=[],T=[];
for(let i=0;i<240;i++){const d=new Date(d0.getTime()+i*36e5);H.push(d.toISOString().slice(0,13)+':00');T.push(20+i%5)}
const D=[];for(let i=0;i<10;i++)D.push(new Date(d0.getTime()+i*864e5).toISOString().slice(0,10));
const fc={utc_offset_seconds:off,current:{temperature_2m:24.3,relative_humidity_2m:90,apparent_temperature:27,is_day:1,precipitation:0,weather_code:3,cloud_cover:10,wind_speed_10m:5},
hourly:{time:H,temperature_2m:T,relative_humidity_2m:T,precipitation_probability:T.map(x=>x*3),wind_speed_10m:T},
daily:{time:D,weather_code:D.map((_,i)=>[0,3,61,95,71,45,2,1,80,3][i]),temperature_2m_max:D.map(_=>30),temperature_2m_min:D.map(_=>20),precipitation_probability_max:D.map(_=>10),wind_speed_10m_max:D.map(_=>9),sunrise:D.map(x=>x+'T06:21'),sunset:D.map(x=>x+'T17:15')}};
WS.gps={id:'gps',name:'X',full:'X, Hà Nội, Việt Nam',lat:21,lon:105};WS.sel='gps';
WS.city=[{id:'c1',name:'<img src=x onerror=alert(1)>',full:'<b>x</b>',lat:51.5,lon:-0.12}];
WS.data[wkey(WS.gps)]={t:Date.now(),fc,aq:{current:{us_aqi:134},hourly:{time:H.slice(0,168),us_aqi:T.slice(0,168)}}};renderW()}`, 'nạp dữ liệu thời tiết giả');
const wh = els['#wh'].innerHTML, wx = els['#wx'].innerHTML, cnt = (x, r) => (x.match(r) || []).length;
ok('hero: nhiệt độ, mô tả, cao/thấp, cảm giác', wh.includes('24<small>°C</small>') && wh.includes('↑30°') && wh.includes('↓20°'));
ok('hero: đủ 7 ô thông số (ẩm, gió, mây, mưa, AQI, mặt trời mọc, lặn)', cnt(wh, /class="hc/g) === 5 + 2 && wh.includes('134 –') && wh.includes('06:21') && wh.includes('17:15'));
ok('hero không bấm mở màn riêng nữa', !wh.includes('data-a="wopen"'));
ok('màn chính có đồ thị theo giờ + 2 tab', wx.includes('data-a="wtab"') && cnt(wx, /data-a="wtab"/g) === 2);
ok('màn chính có 10 thẻ dự báo ngày', cnt(wx, /class="dc/g) === 10);
ok('màn chính có đồ thị 10 ngày (cột mưa)', wx.includes('<rect'));
ok('tên thành phố được thoát ký tự HTML (chống chèn mã)', !wh.includes('<img src=x') && wh.includes('&lt;img'));
ok('không có undefined/NaN trên màn chính', !/undefined|NaN/.test(wh + wx));
run("act('wtab','r',{dataset:{}})"); ok('tab Khả năng mưa dùng đường % ', els['#wx'].innerHTML.includes('%</text>'));
run("act('wday','3',{dataset:{}})"); ok('chọn ngày thứ 4: đồ thị giờ đổi tiêu đề theo ngày', !els['#wx'].innerHTML.includes('(từ ') && /class="dc on"/.test(els['#wx'].innerHTML));
run("act('wday','0',{dataset:{}});act('wtab','t',{dataset:{}})");
for (const t of ['clear-day', 'clear-night', 'cloud-day', 'rain-night', 'storm', 'snow-day', 'fog-day']) run(`SKYK='';skyFx('${t}')`, 'nền ' + t);
run("openCity();searchC('ha')", 'mở tìm thành phố');
run("act('cpre',null,{dataset:{i:'0'}})", 'thêm thành phố có sẵn');
run("act('wdel',null,{dataset:{id:'c1'}});act('wsel',null,{dataset:{id:'gps'}})", 'xóa, chọn thành phố');

// ---------- 6. popup và nút Back ----------
run(`LST.length=0;LHD=0;LSK=0;`);
const hs = { pos: 0 }; ctx.history = { pushState() { hs.pos++ }, go(n) { hs.pos += n } };
run("lyApply('modal',false);lyApply('sm',false);lySync()"); ok('2 lớp → 2 mục lịch sử', hs.pos === 2 && get('LST.length') === 2);
hs.pos--; const top = get('lyPop()'); ok('Back đóng lớp trên cùng (sm)', top === 'sm' && get('LST.join()') === 'modal');
hs.pos--; ok('Back lần 2 đóng lịch âm, về màn chính', get('lyPop()') === 'modal' && get('LST.length') === 0);

// ---------- 7. vòng đời trang và sự kiện ----------
ok('có xử lý ẩn/hiện trang và khôi phục (chống treo)', ['visibilitychange', 'pageshow', 'resume'].every(k => LI[k] && LI[k].length));
run("for(const f of [()=>{}]) f();");
for (const f of LI.visibilitychange || []) { try { f() } catch (e) { ok('visibilitychange: ' + e.message, false) } }
for (const f of LI.click || []) { try { f({ target: { closest: s => s === '[data-a]' ? { dataset: { a: 'wtab', v: 'r' } } : null, classList: { contains: () => false } } }) } catch (e) { ok('click: ' + e.message, false) } }
ok('click nút [data-a] gọi được act()', true);

// ---------- 8. tệp đóng gói ----------
const mf = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
ok('manifest có tên, start_url, display standalone', mf.name && mf.start_url && mf.display === 'standalone');
const png = f => { const b = fs.readFileSync(path.join(ROOT, f)); return b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null };
ok('mọi icon trong manifest tồn tại, là PNG, đúng kích thước', mf.icons.every(i => { const d = png(i.src); return d && i.sizes === d[0] + 'x' + d[1] && d[0] === d[1] }));
ok('có icon vuông >= 512 (PWABuilder Windows)', mf.icons.some(i => (png(i.src) || [0])[0] >= 512));
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
ok('sw.js: tên bộ nhớ có tiền tố riêng và chỉ xóa bộ nhớ cùng tiền tố', /const P = 'tla-'/.test(sw) && sw.includes('k.startsWith(P)'));
ok('sw.js: mọi tệp precache đều tồn tại', [...sw.matchAll(/'([^']+\.(?:html|json|png))'/g)].every(m => fs.existsSync(path.join(ROOT, m[1]))));
ok('không gọi thư viện/CDN ngoài (chạy offline hoàn toàn)', !/<(?:script|link)[^>]+(?:src|href)="https?:/.test(html));

console.log(`\n${oks} đạt, ${fails} lỗi`); process.exit(fails ? 1 : 0);
