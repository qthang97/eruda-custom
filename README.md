# Eruda Full cho Android và web

Bản tùy chỉnh dựa trên [Eruda 3.4.3](https://github.com/liriliri/eruda/tree/0c55928fec802fb2102934c4b5928686178b467b), giấy phép MIT. Bản Full có 17 tab. Các lệnh cài từ npm và CDN trong tài liệu gốc ở cuối trang sẽ tải phiên bản tiêu chuẩn.

## Cài APK

Trong [GitHub Actions](https://github.com/qthang97/eruda-custom/actions/workflows/main.yml), chọn lần chạy thành công rồi tải **Eruda-Full-Android**. Giải nén tệp ZIP và mở tệp APK trên Android 8.0 trở lên với Android System WebView đã cập nhật. Tệp đi kèm có đuôi `.sha256` dùng để đối chiếu khi tải xuống.

1. Chọn **Mở Console** trên trang thử nghiệm để dùng ngay, kể cả khi ngoại tuyến.
2. Để gỡ lỗi trang web của bạn, nhập địa chỉ HTTPS vào thanh trên, nhấn mũi tên rồi chạm **`>_`**. Nút hình ngôi nhà đưa bạn về trang thử nghiệm.
3. Vuốt ngang thanh tab trong Eruda để đổi công cụ. Dùng nút quay lại để đóng bảng.

## Tìm kiếm và lưu trang

Chạm thanh địa chỉ, nhập từ khóa rồi nhấn **→** để tìm trên Google. Tên miền hoặc địa chỉ HTTPS mở trực tiếp. Ứng dụng lưu tối đa 50 từ khóa gần nhất trong bộ nhớ riêng trên máy. Chạm thanh địa chỉ để xem ba danh sách lưu trên máy.

- **Từ khóa** giữ lại lịch sử tìm kiếm của bản r6.
- **Đã xem** lưu 200 URL HTTPS gần nhất. Khi bạn mở lại một URL, ứng dụng đưa URL đó lên đầu danh sách. Trang nội bộ và địa chỉ có thông tin đăng nhập bị loại trừ.
- **Yêu thích** lưu các trang bạn đánh dấu bằng ☆ bên cạnh thanh địa chỉ. Chạm ★ để bỏ đánh dấu trang đang mở.

Chạm một mục để mở lại, nhấn giữ để xóa riêng hoặc chọn **Xóa tất cả** trong danh sách đó. Ba danh sách độc lập. URL có thể chứa từ khóa tìm kiếm hoặc thông tin riêng tư trong tham số. Xóa từ khóa vẫn giữ URL kết quả trong **Đã xem** nếu bạn chưa xóa mục đó. Tài khoản Google quản lý lịch sử riêng.

## Development View

Trên Android, chạm **`>_`** để mở DevTools dưới trang. Kéo thanh ngang màu xanh để đổi chiều cao bảng. Chạm thanh này để trở về chiều cao tự động. Chạm **×** hoặc Quay lại để đóng. Ứng dụng lưu chiều cao bảng trên thiết bị. Nếu WebView chặn khung riêng, bảng sẽ mở bên trong trang.

Tab **Elements** hiển thị hai cột trong cả chế độ thường và giả lập. Chọn phần tử trong cây HTML bên trái hoặc dùng biểu tượng chọn trên trang. Cột phải hiển thị các quy tắc CSS trong **Styles**. Chỉ những phần tử có CSS nội tuyến mới có dòng `element.style`. Bạn có thể xem CSS ngay cả khi tắt Development View.

Nếu trình duyệt chặn đọc một tệp CSS đã liên kết, Eruda thử đọc lại tệp HTTPS đó một lần theo chính sách CORS, không gửi cookie. Khi không lấy được mã gốc, **Giá trị đang áp dụng** cho biết kích thước, màu sắc, phông chữ và khoảng cách mà trình duyệt tính cho phần tử. Nếu đã có một số quy tắc, chạm tiêu đề này để mở rộng. Dùng bộ lọc trong **Computed Style** để tìm thuộc tính khác.

- Kéo vạch xanh giữa hai cột để chỉnh độ rộng. Chạm đúp vào vạch để chia đều.
- Dùng hai ngón trên vùng HTML/CSS để thu phóng cả hai cột từ 50% đến 300%. Vuốt ngang bằng một ngón bên ngoài vạch chia để đọc phần bị khuất. Các nút **− / +** trong Elements chỉ thay đổi tỷ lệ hai cột. Chạm số phần trăm để về 100%.
- Bật **Settings → Elements → Development View** để hiện ô tìm kiếm và trình sửa CSS. Nhập bộ chọn CSS hoặc văn bản, nhấn Enter hoặc ↑ và ↓ để chuyển kết quả.
- Chạm một dòng CSS hoặc nhập một khai báo như `color: red` rồi chọn **Áp dụng**. Thay đổi chỉ áp dụng cho phần tử đang chọn trên trang hiện tại. **Hoàn tác** có hiệu lực trước khi chọn phần tử khác. Tải lại trang để bỏ các chỉnh sửa tạm thời.

Trình duyệt lưu chế độ chỉnh sửa, độ rộng hai cột và tỷ lệ thu phóng riêng cho từng nguồn trang web.

## Giả lập kích thước trang

Chạm **Giả lập** trên thanh địa chỉ và chọn một trong 8 kích thước có sẵn, từ 320 × 568 đến 1920 × 1080. Chọn **Tùy chỉnh** để nhập từ 240 đến 2560 pixel CSS cho mỗi chiều. Dùng **Xoay** để đổi chiều rộng và chiều cao, hoặc **Tắt** để trang lấp đầy vùng hiển thị như ban đầu.

Trang chủ hiển thị kích thước thực tế mà trang web đo được. Tỷ lệ phần trăm trên thanh điều khiển cho biết mức zoom hiện tại. Dùng hai ngón trên trang web hoặc nút **− / +** ở cạnh kích thước để thu phóng trang theo các nấc đến 500%. DevTools ở khung dưới giữ nguyên tỷ lệ khi bạn phóng hoặc cuộn trang. Chạm vào kích thước để trang vừa khung trở lại. Khi chuột ảo đang bật, hãy dùng nút **− / +**. Ứng dụng thay đổi kích thước của WebView và giữ nguyên trang đang mở. Độ phân giải hệ thống, mật độ điểm ảnh và thông tin trình duyệt của thiết bị vẫn giữ nguyên.

Từ bản r4, WebView luôn nằm gọn trong màn hình. Khi giả lập, ứng dụng đặt tạm thẻ viewport để trình duyệt tự thu nhỏ nội dung. Kích thước thực tế có thể chênh vài pixel do làm tròn hoặc do trang tự điều chỉnh.

## Chuột ảo

Chạm biểu tượng chuột bên cạnh **Giả lập** để bật hoặc tắt. Vuốt một ngón để di chuyển con trỏ, chạm để nhấp tại đầu mũi tên và vuốt hai ngón để cuộn. Nút này hoạt động cả ở kích thước mặc định. Ứng dụng gửi thao tác di chuột và cuộn đến WebView, còn thao tác nhấp được chuyển thành một lần chạm tại vị trí con trỏ.

Trên trang chủ, tìm công cụ bằng tên hoặc mô tả tiếng Việt. Ví dụ, gõ `do toc do` để tìm Benchmark.

Ứng dụng chỉ hoạt động trong WebView của chính nó. Trang có chính sách bảo mật nội dung nghiêm ngặt có thể chặn việc nạp Eruda. Chỉ gỡ lỗi trên các trang bạn có quyền kiểm tra. Console có thể thực thi JavaScript trong trang đang mở.

Bản APK dùng chữ ký thử nghiệm. Các bản build trên cùng máy dùng lại khóa trong `android/.signing/`. Mỗi lần chạy trên máy GitHub mới sẽ tạo khóa khác. Android không thể cài đè hai APK cùng tên gói nhưng khác chữ ký. Gỡ ứng dụng sẽ xóa dữ liệu cục bộ của ứng dụng.

## Dùng trên web

Tải **Eruda-Full-Web** từ Actions hoặc chạy `npm run build`. Chép `dist/eruda.full.js` và các tệp giấy phép vào dự án thử nghiệm. Nạp tệp sau khi trang đã có phần tử `body`.

```html
<script src="./eruda.full.js"></script>
<script>
  eruda.init()
  eruda.show()
</script>
```

- `src/eruda.js` tạo Settings và 7 công cụ mặc định gồm Console, Elements, Network, Resources, Sources, Info và Snippets.
- `src/full.js` đăng ký thêm Monitor, Features, Timing, Code, Benchmark, Geolocation, Orientation, Touches và Vue. Mã plugin nằm trong gói. Mỗi plugin khởi tạo khi bạn mở tab lần đầu. Sau đó có thể gọi API của nó qua `eruda.get(tên)`.
- Để giới hạn công cụ, dùng `eruda.init({tool: ['console', 'network', 'timing']})`. Settings vẫn có mặt. Dùng `eruda.show('timing')` để chọn tab, `eruda.hide()` để ẩn hoặc `eruda.destroy()` để tháo bảng khỏi trang.
- `dist/eruda.js` giữ bản gọn với 8 tab và tải plugin theo yêu cầu từ Snippets. Bản Full dành cho trình duyệt hiện đại.
- Geolocation cần quyền người dùng và mạng để nạp Leaflet cùng bản đồ OpenStreetMap. Orientation và Touches phụ thuộc vào thiết bị. Vue dùng để kiểm tra trang có ứng dụng Vue.

## Kiểm thử và đóng gói

Cần Node.js 24, Chrome hoặc Chromium, JDK 17 trở lên, Android SDK Platform 36, Build Tools 36.0.0, OpenSSL, zip và unzip. Đặt `ANDROID_HOME` trỏ đến Android SDK. Nếu dùng Chromium, đặt `CHROME_BIN` trỏ đến tệp thực thi.

```sh
npm ci --ignore-scripts
npm audit --audit-level=high
npm run ci
npm run apk
```

`npm run ci` chạy ESLint, kiểm tra khai báo TypeScript, thử bộ công cụ gốc với Karma, build bằng webpack, kiểm tra ES5 cho bản gọn và polyfill rồi thử bản Full trong Chrome Headless. `android/build.sh` biên dịch ứng dụng, đóng gói mã Full, ký, xác minh chữ ký và so sánh JavaScript trong APK với bản build. Kết quả nằm trong `android/out/`.

Workflow chạy khi push hoặc mở pull request vào `main` và có thể chạy thủ công. Không cần khóa phát hành để tạo bản thử nghiệm. Không đưa thư mục `android/.signing/` lên GitHub.

---

## Tài liệu dự án gốc

<div align="center">
  <a href="https://eruda.liriliri.io/" target="_blank">
    <img src="https://eruda.liriliri.io/icon.png" width="400">
  </a>
</div>

<h1 align="center">Eruda</h1>

<div align="center">

Console for Mobile Browsers.

[![NPM version][npm-image]][npm-url]
[![Build status][ci-image]][ci-url]
[![Test coverage][codecov-image]][codecov-url]
[![Downloads][jsdelivr-image]][jsdelivr-url]
[![License][license-image]][npm-url]

</div>

[npm-image]: https://img.shields.io/npm/v/eruda?style=flat-square
[npm-url]: https://npmjs.org/package/eruda
[jsdelivr-image]: https://img.shields.io/jsdelivr/npm/hm/eruda?style=flat-square
[jsdelivr-url]: https://www.jsdelivr.com/package/npm/eruda
[ci-image]: https://img.shields.io/github/actions/workflow/status/liriliri/eruda/main.yml?branch=master&style=flat-square
[ci-url]: https://github.com/liriliri/eruda/actions/workflows/main.yml 
[codecov-image]: https://img.shields.io/codecov/c/github/liriliri/eruda?style=flat-square
[codecov-url]: https://codecov.io/github/liriliri/eruda?branch=master
[license-image]: https://img.shields.io/npm/l/eruda?style=flat-square
[donate-image]: https://img.shields.io/badge/$-donate-0070ba.svg?style=flat-square

<img src="https://eruda.liriliri.io/screenshot.jpg" style="width:100%">

## Demo

![Demo](https://eruda.liriliri.io/qrcode.png)

Browse it on your phone: [eruda.liriliri.io](https://eruda.liriliri.io/)

## Install

You can get it on npm.

```bash
npm install eruda --save-dev
```

Add this script to your page.

```html
<script src="node_modules/eruda/eruda.js"></script>
<script>eruda.init();</script>
```

It's also available on [jsDelivr](http://www.jsdelivr.com/projects/eruda) and [cdnjs](https://cdnjs.com/libraries/eruda).

```html
<script src="https://cdn.jsdelivr.net/npm/eruda"></script>
<script>eruda.init();</script>
```

For more detailed usage instructions, please read the documentation at [eruda.liriliri.io](https://eruda.liriliri.io/docs/)!

## Related Projects

* [eruda-android](https://github.com/liriliri/eruda-android): Simple webview with eruda loaded automatically.
* [chii](https://github.com/liriliri/chii): Remote debugging tool.
* [chobitsu](https://github.com/liriliri/chobitsu): Chrome devtools protocol JavaScript implementation.
* [licia](https://github.com/liriliri/licia): Utility library used by eruda.
* [luna](https://github.com/liriliri/luna): UI components used by eruda.
* [vivy](https://github.com/liriliri/vivy-docs): Icon image generation.

## Third Party

* [eruda-pixel](https://github.com/Faithree/eruda-pixel): UI pixel restoration tool.
* [eruda-webpack-plugin](https://github.com/huruji/eruda-webpack-plugin): Eruda webpack plugin.
* [eruda-vue-devtools](https://github.com/Zippowxk/vue-devtools-plugin): Eruda Vue-devtools plugin.

## Backers

<a rel="noreferrer noopener" href="https://opencollective.com/eruda" target="_blank"><img src="https://opencollective.com/eruda/backers.svg?width=890"></a>

## Contribution

Read [Contributing Guide](https://eruda.liriliri.io/docs/contributing.html) for development setup instructions.
