# Thời tiết & Lịch âm: hướng dẫn đưa lên mạng và đóng gói

## 1. Bộ file (đặt chung một thư mục trên hosting)
`index.html`, `manifest.json`, `sw.js`, `icon-48.png` … `icon-1024.png` (11 file), `icon-maskable-192.png`, `icon-maskable-512.png` (tổng 16 file).
Thư mục `tests/` và các file `.md` không cần đưa lên hosting.

## 2. Đưa lên mạng (bắt buộc HTTPS)
Dùng GitHub Pages, Netlify, Cloudflare Pages hoặc Vercel. Với GitHub Pages: tạo một **kho (repository) mới** cho bản này (ví dụ `weather-lunar`),
tải 16 file lên **bằng cách kéo thả** (không mở file ra rồi sao chép nội dung, vì sẽ làm hỏng ảnh), bật Pages cho nhánh chính. Địa chỉ sẽ dạng
`https://<tên>.github.io/weather-lunar/`.

Nếu đặt chung tên miền với bản "Thời tiết & Lịch": bộ nhớ offline và dữ liệu lưu của hai app đã tách riêng (tiền tố `tla-` / `tla_`), không đụng nhau.

Kiểm tra sau khi đưa lên (Chrome, F12 > Application): Manifest không báo lỗi, Service Workers ở trạng thái "activated"; tích Offline rồi tải lại trang: app phải mở được.
Mở trực tiếp `.../icon-512.png` phải thấy icon (nền xanh tím, mặt trời, đám mây, mưa nhẹ; không có tờ lịch) và `.../manifest.json` phải thấy 13 mục `icons`.

## 3. Android (APK/AAB)
1. https://www.pwabuilder.com, dán địa chỉ, chờ chấm điểm.
2. **Package for stores > Android**. Cần cài trực tiếp: chọn "Other Android" (APK). Cần lên Google Play: AAB.
3. *Package ID* khác bản gốc, ví dụ `vn.thaonh.thoitietlicham`. Để PWABuilder tạo khóa ký mới và **giữ lại `signing.keystore` cùng mật khẩu** (mất là không cập nhật được app).
4. Đưa `assetlinks.json` (có trong gói tải về) lên `https://<tên-miền>/.well-known/assetlinks.json` để app chạy toàn màn hình không hiện thanh địa chỉ.

## 4. Windows
**Package for stores > Windows**, tải gói MSIX. Cài thử: dùng "test package" của PWABuilder (kèm hướng dẫn cài chứng chỉ thử) hoặc bật Developer Mode.
Phát hành rộng cần tài khoản Microsoft Partner Center. Chỉ dùng cho máy cá nhân: có thể dùng Chrome/Edge > **Cài đặt ứng dụng** ở thanh địa chỉ, không cần đóng gói.

## 5. Lỗi đã gặp ở bản gốc: "Couldn't find a suitable base image… 512x512" (Status code 500)
PWABuilder cần tải được một PNG vuông từ 512x512 trong `manifest.json` để tạo ảnh cho gói Windows; lỗi nghĩa là nó không đọc được `icon-512.png`. Cách xử lý:
1. Tải các icon bằng **kéo thả** (xem mục 2). Nếu tải bằng cách dán nội dung, ảnh sẽ hỏng.
2. Chờ 1 đến 3 phút cho GitHub Pages cập nhật. Mở `.../icon-512.png` trên trình duyệt, lưu về: file phải nặng khoảng **50 KB** (50.905 byte) và có kích thước 512x512.
3. Mở `.../manifest.json`, phải thấy các icon `icon-512.png` và `icon-1024.png`.
4. Vào PWABuilder bằng **cửa sổ ẩn danh**, nhập lại địa chỉ, bấm Start rồi tạo lại gói.
5. Nếu vẫn lỗi: ghi lại **nguyên văn** thông báo mới (hoặc chụp ảnh) để phân tích. Tình trạng hiện tại: chưa có xác nhận build Windows thành công.

## 6. Quyền và giới hạn
- Chỉ xin quyền **vị trí** (để hiện thời tiết nơi đang ở). Không camera, micro, thông báo.
- Cần mạng cho: lần đầu tải thời tiết mỗi thành phố, tìm thành phố, đổi tọa độ thành tên địa danh. Mất mạng: thời tiết hiện dữ liệu đã lưu lần gần nhất (nhãn "dữ liệu cũ" nếu quá 30 phút); lịch âm hoạt động bình thường.
- Cài đặt và danh sách thành phố lưu trên máy; gỡ app hoặc xóa dữ liệu trình duyệt sẽ mất.

## 7. Cập nhật phiên bản
1. Sửa file cần thiết.
2. `sw.js`: tăng số trong `const V = P + 'v2'` (thành `v3`…). Bắt buộc.
3. `index.html`: tăng `VER`, thêm một dòng ở đầu mảng `CHG`.
4. Chạy `node tests/smoke.js` (phải báo 0 lỗi), tải lại các file lên hosting. App đã cài tự nhận bản mới ở lần mở sau (có thể phải mở lại 2 lần).
Bản APK/MSIX không cần đóng gói lại vì nội dung lấy từ website.
