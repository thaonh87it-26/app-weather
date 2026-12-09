# Bàn giao: ứng dụng "Thời tiết & Lịch âm" (bản tách riêng)

Tài liệu này dành cho người (hoặc Task) tiếp nhận để tiếp tục phát triển, đóng gói và phát hành bản tách này.
Đọc hết mục 1 đến 4 trước khi sửa mã.

## 1. Bối cảnh và phạm vi

**Bản tách** được lấy từ ứng dụng "Thời tiết & Lịch" **phiên bản 2.3** (bản gốc, thư mục `thoitiet-app/`).
Bản gốc vẫn là dòng phát triển chính: các yêu cầu mới của chủ dự án tiếp tục chạy trên bản gốc.
Bản tách là một ứng dụng độc lập, phiên bản riêng bắt đầu từ **1.0**.

| Có trong bản tách | Đã bỏ so với bản gốc |
|---|---|
| Xem lịch âm: bấm nút ngày âm lịch ở góc trên trái để mở lịch tháng dương/âm, ngày lễ (sao = nghỉ), can chi, giờ hoàng đạo, việc nên/không nên làm, danh sách lễ cả năm | Lịch và nhật ký (thêm, sửa, xóa, lặp, ảnh, danh sách, lịch nhật ký tháng) |
| Thời tiết: vị trí hiện tại, nhiều thành phố, kéo thả sắp xếp, thông số hiện tại, đồ thị giờ, dự báo 10 ngày, đồ thị 10 ngày | Nhập bằng giọng nói, tự tách ngày giờ |
| Cài đặt: ngôn ngữ, cỡ chữ, phông chữ, °C/°F, kiểu khung (Kính mờ / Sáng), hiệu ứng nền động, Cập nhật, Giới thiệu | Nhắc lịch, báo thức (Notification) |
| Nền động theo thời tiết, chạy offline (PWA) | Chia sẻ và quét mã QR, cảnh báo trùng lịch |
| | Sao lưu và khôi phục |
| | Màn thời tiết riêng: **mọi thông tin của màn đó đã chuyển lên màn chính** |

Không có yêu cầu nào về dữ liệu người dùng cần lưu ngoài cài đặt và danh sách thành phố.

## 2. Nội dung gói

```
thoitiet-licham-app/
├─ index.html                 Toàn bộ ứng dụng (HTML + CSS + JS, một file, ~62 KB, không thư viện ngoài)
├─ manifest.json              Khai báo PWA (tên, icon, màu). id "./", start_url "./index.html"
├─ sw.js                      Service worker; bộ nhớ "tla-v2"
├─ icon-48 ... icon-1024.png  11 icon "any" + icon-maskable-192/512.png (icon thời tiết riêng, khác bản gốc)
├─ tests/smoke.js             Kiểm tra tự động (chạy bằng Node, không cần trình duyệt)
├─ HUONG-DAN-DONG-GOI.md      Đưa lên hosting, PWABuilder (Android/Windows), xử lý lỗi
└─ BAN-GIAO-TASK.md           Tài liệu này
```

## 3. Kiến trúc `index.html`

Một file duy nhất: `<style>` rồi phần thân HTML rồi `<script>`. Không có bước build. Sửa trực tiếp.

**Thân HTML** gồm: `#sky` (nền động), `<main>` (thanh trên cùng `#dateBtn` + `#menu`, vùng `#home`), và các lớp phủ `.ov`:
`#modal` (lịch âm), `#sm` (Cài đặt), `#xm` (Cập nhật/Giới thiệu), `#cm` (tìm thành phố), `#toast`.

**Script, theo thứ tự trong file** (các khối có dấu `//#TÊN` có thể tách riêng để kiểm tra):

| Khối | Hàm/biến chính | Việc |
|---|---|---|
| `LS` | `LS` | Bọc `localStorage`, thêm tiền tố khóa `tla_` |
| `//#LUNAR` | `solar2lunar`, `jdFromDate`… | Thuật toán âm lịch Hồ Ngọc Đức, múi giờ cố định UTC+7 |
| Hằng số | `CAN`, `CHI`, `HD`, `TRN`, `TR`, `ACT`, `SOL`, `LUN` | Can chi, giờ hoàng đạo theo chi, 12 trực, việc nên/không, lễ dương và lễ âm |
| `LANG` | `LANG.vi`, `LANG.en`, `t()`, `L()` | Chuỗi hai ngôn ngữ (mỗi khóa phải có cả vi và en) |
| Tiện ích | `ic()`, `IC`, `FLAG` | Icon SVG nội tuyến, cờ VN/UK |
| Lịch âm | `info`, `hols`, `yearHols`, `detail` | Tính ngày âm, can chi, lễ, nội dung chi tiết một ngày |
| Màn chính | `renderHome`, `renderGrid`, `renderDet`, `openModal`, `shift`, `pick`, `setLang`, `act` | Dựng màn chính, popup lịch âm, bộ xử lý nút `[data-a]` |
| `//#WX` | `WS`, `wInfo`, `aqiInfo`, `chart`, `wDaily`, `wHours`, `hourHtml`, `daysHtml`, `dayChartHtml`, `heroHtml`, `wHero`, `wChart`, `renderW`, `loadW`, `wGps`, `openCity`… | Thời tiết (xem mục 5) |
| `//#LAYERS` | `lyApply`, `lySync`, `lyPop`, `closeLayer` + `MutationObserver` | Popup và nút Back (xem mục 6) |
| Cài đặt | `VER`, `FONTS`, `applyLook`, `openSet`, `CHG`, `ABT`, `openInfo` | Cài đặt, Cập nhật, Giới thiệu |
| `//#SKY` | `SKYS`, `skyKind`, `skyFx`, `skyUpdate` | Nền động theo thời tiết |
| Cuối file | Vòng đời trang, gắn sự kiện, đăng ký SW | Xem mục 6 |

**Quy ước:** mọi nút dùng thuộc tính `data-a="tên"` và được xử lý trong `act()` (một bộ lắng nghe `click` chung).
Giao diện dựng bằng chuỗi mẫu gán `innerHTML`. Mọi chuỗi từ bên ngoài (tên thành phố…) **phải qua `esc()`**.

## 4. Lưu trữ, dịch vụ ngoài, quyền

**Khóa `localStorage`** (đều có tiền tố `tla_`): `lang`, `fs` (cỡ chữ), `ff` (phông), `unit` (C/F), `pn` (kiểu khung: `l` = Sáng), `fx` (`0` = tắt hiệu ứng nền),
`wcities` (danh sách thành phố), `wgps` (vị trí gần nhất), `wc<lat,lon>` (bộ nhớ thời tiết từng thành phố).
Không dùng IndexedDB. Tiền tố giúp hai app chung tên miền (ví dụ cùng `*.github.io`) không đọc nhầm dữ liệu của nhau.

**Dịch vụ ngoài** (không cần khóa API, gọi trực tiếp từ trình duyệt):
- Open-Meteo `api.open-meteo.com` (dự báo 10 ngày, theo giờ), `air-quality-api.open-meteo.com` (AQI Mỹ, 7 ngày), `geocoding-api.open-meteo.com` (tìm thành phố).
- BigDataCloud `api.bigdatacloud.net` (đổi tọa độ thành tên địa danh; lỗi thì hiện tọa độ).

**Quyền:** chỉ vị trí (geolocation). Không camera, micro, thông báo.

## 5. Thời tiết

- Chọn thành phố: nút "Vị trí của bạn" (GPS) và các thành phố thêm tay; giữ 0,3 giây rồi kéo để đổi chỗ (`pointerdown/move/up`, `DR`).
- `loadW(c, force)`: gọi 2 API song song, lưu `WS.data[key]` và `localStorage`. Dữ liệu còn mới trong 15 phút thì không gọi lại.
  Gọi lại mỗi phút (có điều kiện 15 phút), khi có mạng trở lại, khi quay lại app. Quá 30 phút hiện "dữ liệu cũ".
- Màn chính: `#wh` = chip thành phố + tên địa điểm + thẻ hiện tại (`heroHtml`: 7 ô thông số, đồng hồ giờ địa phương chạy từng giây);
  `#wx` = đồ thị giờ (tab Nhiệt độ / Khả năng mưa) + 10 thẻ ngày + đồ thị 10 ngày.
  Bấm một thẻ ngày: đồ thị giờ đổi sang 0 đến 24 giờ của ngày đó (`WS.day`), riêng hôm nay bắt đầu từ giờ hiện tại của thành phố.
- Mã thời tiết WMO được ánh xạ sang emoji + chữ trong `wInfo`; AQI theo chuẩn Mỹ trong `AQ`/`aqiInfo`. Nhiệt độ lấy theo °C, đổi °F khi hiển thị (`tu`).
- Đồ thị là SVG tự vẽ (`chart`), không có thư viện.

## 6. Hành vi cần giữ nguyên

1. **Popup và Back.** Mọi `.ov` mở bằng bỏ thuộc tính `hidden`; một `MutationObserver` theo dõi và thêm/bớt mục `history` (`lyApply/lySync/lyPop`).
   Back đóng lớp trên cùng; ở màn chính, Back thoát app. Esc và bấm ra ngoài cũng đóng. Khi thêm popup mới: thêm `id` vào danh sách `observe` và vào `closeLayer` nếu cần dọn dẹp.
2. **Chống treo khi mở lại app** (lỗi báo trên Chrome điện thoại: thoát bằng Back rồi mở lại thì treo): khi trang ẩn thì dừng hiệu ứng (`html.bgp`), khi hiện lại thì dựng lại nền;
   `pageshow` có `persisted` thì tải lại; ẩn quá 10 phút mà không có popup thì tải lại. **Chưa kiểm chứng trên thiết bị thật**, xem mục 8.
3. **Hiệu ứng nền** (`#sky`): chọn theo mã thời tiết + ngày/đêm (11 kiểu). Có công tắc trong Cài đặt. Toàn bộ `backdrop-filter` bị tắt (`*{backdrop-filter:none!important}`) để nhẹ GPU. Không bật lại nếu chưa thử trên máy yếu.
4. **Kiểu khung:** mặc định "Kính mờ" (khung tối, hơi trong); `html.pl` = "Sáng" (nền sáng, gần như không trong suốt). Các quy tắc kính mờ đều có tiền tố `html:not(.pl)`, kiểu sáng có tiền tố `html.pl`. Khi thêm thành phần mới phải xử lý cả hai kiểu.
5. **Kích thước điều khiển** tính bằng `em` để co giãn theo thanh cỡ chữ (80% đến 140%). Đừng đổi sang `px` cố định.
6. **Service worker** (`sw.js`): cache-first cho tệp cùng nguồn, không chặn lời gọi API. Tên bộ nhớ có tiền tố riêng `tla-`, chỉ xóa bộ nhớ cùng tiền tố.
   **Mỗi lần sửa file phải tăng `V`** (`tla-v2` thành `tla-v3`…) nếu không máy người dùng giữ bản cũ.

## 7. Cách sửa thường gặp

| Việc | Làm ở đâu |
|---|---|
| Thêm chuỗi | Thêm cùng khóa vào `LANG.vi` **và** `LANG.en`; dùng `t('khóa')` |
| Thêm icon | Thêm vào `IC` (SVG 24x24, nét `currentColor`), gọi `ic('tên')` |
| Thêm mục Cài đặt | `openSet()` (giao diện) + `act()` hoặc bộ lắng nghe `input/change` cuối khối Cài đặt; lưu bằng `LS.tên` |
| Thêm kiểu nền thời tiết | `SKYS` (3 màu), `skyKind` (điều kiện), `skyFx` (hiệu ứng) + CSS `#sky .xxx` |
| Đổi dịch vụ thời tiết | `loadW`, `wDaily`, `wHours`, `heroHtml` (đọc cấu trúc dữ liệu) |
| Lễ/ngày nghỉ | Bảng `SOL` (dương), `LUN` (âm); ngày nghỉ Tết và 2/9 là bảng cố định, **không tự cập nhật theo thông báo hằng năm** |
| Phát hành bản mới | Tăng `VER` + thêm dòng đầu `CHG` + tăng `V` trong `sw.js` + chạy `node tests/smoke.js` |

## 8. Kiểm thử và tình trạng

**Chạy:** `node tests/smoke.js` từ thư mục gốc (Node 18 trở lên). Kết quả hiện tại: **64 đạt, 0 lỗi.**

Bộ kiểm tra chạy script với DOM giả và kiểm tra: lịch âm đúng (Tết 2024/2025/2026, ngày 8/12/2026 = 30/10), đã bỏ hoàn toàn mã của Lịch-Nhật ký/QR/giọng nói/nhắc/sao lưu,
Cài đặt đủ mục và không còn mục đã bỏ, popup lịch âm (42 ô, giờ hoàng đạo, lễ cả năm), màn chính dựng đủ thông tin thời tiết từ dữ liệu giả (hero 7 ô, đồ thị, 10 thẻ ngày, đồ thị 10 ngày, chọn ngày/tab),
chống chèn mã ở tên thành phố, logic Back, khóa lưu trữ có tiền tố, icon/manifest/sw hợp lệ, không phụ thuộc CDN.

**Chưa làm được (người tiếp nhận cần làm trên thiết bị thật):**
- Chưa mở app trên trình duyệt hay điện thoại nào: màu sắc, bố cục, độ gọn, hiệu ứng nền chưa được nhìn bằng mắt.
- Chưa gọi thật Open-Meteo/BigDataCloud (môi trường tạo ra không có mạng): cấu trúc dữ liệu được dựng theo tài liệu API; cần kiểm tra lần gọi đầu.
- **Lỗi treo khi mở lại app** (mục 6.2): biện pháp giảm nguy cơ đã có nhưng chưa xác nhận hiệu quả; lỗi này theo lời chủ dự án cũng xảy ra với trang web khác nên có thể do Chrome/Android.
- **Đóng gói Windows bằng PWABuilder** (ở bản gốc) từng báo `Couldn't find a suitable base image… 512x512` (Status 500). Bộ icon của bản gốc đã được tạo lại (PNG 8 bit có kênh trong suốt, có bản 1024) nhưng **chưa có xác nhận build thành công**. Bản tách dùng bộ icon thời tiết **riêng** (mặt trời, đám mây, mưa nhẹ, nền xanh tím; không có tờ lịch để phân biệt với bản gốc) cùng định dạng và kích thước. Xem `HUONG-DAN-DONG-GOI.md` mục 5.

## 9. Danh sách nghiệm thu thủ công

- [ ] Mở trên điện thoại Android (Chrome): màn chính hiện thời tiết nơi đang ở sau khi cấp quyền vị trí; đổi sang thành phố khác, thông tin và nền đổi theo.
- [ ] Bấm thẻ ngày trong 10 ngày: đồ thị giờ đổi theo ngày. Đổi tab Nhiệt độ / Khả năng mưa.
- [ ] Nút ngày âm lịch: lịch tháng, vuốt ngang đổi tháng, bấm ngày thấy giờ hoàng đạo, bấm nút danh sách thấy lễ cả năm.
- [ ] Cài đặt: đổi ngôn ngữ, cỡ chữ, phông, °C/°F, kiểu khung Sáng/Kính mờ, tắt hiệu ứng nền; đóng mở lại app vẫn giữ.
- [ ] Back: từ popup về màn chính; ở màn chính thoát app; thoát bằng Back rồi mở lại không treo.
- [ ] Bật chế độ máy bay: mở lại app, vẫn xem được lịch âm và thời tiết đã lưu (có nhãn "dữ liệu cũ" nếu quá 30 phút).
- [ ] Cài như ứng dụng (Chrome: Cài đặt ứng dụng); dựng gói Android và Windows theo `HUONG-DAN-DONG-GOI.md`.

## 10. Quyết định thiết kế đã chốt (đừng đảo ngược khi chưa hỏi chủ dự án)

- Thông tin thời tiết nằm hết trên màn chính; không có màn thời tiết riêng, không có dải theo giờ/theo ngày dạng thanh ngang (đã bị chủ dự án yêu cầu bỏ ở bản gốc).
- Lịch âm chỉ mở bằng nút ngày âm lịch góc trên trái (nhỏ gọn theo yêu cầu).
- Nút bấm và ô nhập nhỏ gọn, cân đối với chữ.
- Hai kiểu khung (Kính mờ mặc định, Sáng) do chủ dự án yêu cầu để dễ đọc.
- Không dùng thư viện ngoài; một file HTML.

## 11. Liên hệ với bản gốc

Các khối `//#LUNAR`, `//#WX`, `//#SKY`, `//#LAYERS` và phần CSS thời tiết/popup được sao từ bản gốc 2.3.
Khi bản gốc sửa các khối này, cần **chuyển tay** sang bản tách nếu muốn đồng bộ (so sánh theo tên khối; không có script tự đồng bộ).
Nếu hai app cùng đặt trên một tên miền: bộ nhớ SW và khóa `localStorage` của bản tách đã tách riêng (`tla-`, `tla_`).
Bản gốc cũng đã được vá một dòng ở `sw.js` (chỉ xóa bộ nhớ có tiền tố `tt-`) để không xóa nhầm bộ nhớ của bản tách; dòng này không đổi hành vi bản gốc.
