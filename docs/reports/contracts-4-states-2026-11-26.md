# Điều khoản hợp đồng giáo viên: NJ, IA, IN, NY (2026-11-26)

Bước 3 của hướng điều khoản hợp đồng (D-143, D-145, D-146).

## Nguồn

Các hợp đồng đều đã có sẵn trong Release `docs-*` của pipeline, nên không tải lại gì từ website.

| Bang | Nguồn | Tài liệu | Học khu |
| --- | --- | ---: | ---: |
| New Jersey | PERC (`perc.state.nj.us`) | 379 | 241 |
| Iowa | PERB (`perbstorage.blob.core.windows.net`) | 305 | 305 |
| Indiana | IEERB/IFI (`gateway.ifionline.org`) | 277 | 253 |
| New York | SeeThroughNY | 267 | 267 |

Khoảng 2/3 hợp đồng của NJ, IA và IN là bản scan. Workflow `contracts-collect.yml` OCR các bản này
bằng tesseract trên 12 máy chạy song song, tổng khoảng 16.000 trang (D-022: tất định, không gọi API).

## Một học khu có nhiều tài liệu

Một học khu có thể có hợp đồng của nhiều năm, hoặc thêm bản ghi nhớ sửa đổi. Khi đó lấy hợp đồng mới
nhất trong các tài liệu đọc được ít nhất một điều khoản so sánh được.

## Kiểm tay

Mỗi bang lấy ngẫu nhiên 32 hợp đồng (20 + 12) rồi đối chiếu từng câu trích.

- **Trước khi sửa:** có 22 ô sai. Các lỗi gồm:
  - số của nhân viên khác (thư ký, nhân viên 12 tháng, trợ giảng, cố vấn);
  - trần tích lũy dùng để tính tiền trả khi nghỉ hưu;
  - "3.5" bị đọc thành 5;
  - ngày nghỉ chỉ cho năm đầu;
  - "không giới hạn" nằm trong câu phủ định.

  Cả 22 ô đã được sửa và đưa vào bộ chuẩn `pipeline/contracts/gold-<bang>.tsv`. Bộ chuẩn dùng `?`
  cho ô chưa kiểm.
- **Mẫu thứ ba lấy sau khi sửa:** 10 hợp đồng mỗi bang, khoảng 50 ô. Còn 1 ô sai: một câu phủ định
  "không giới hạn". Ô này đã được sửa.
- **Bộ chuẩn Ohio** vẫn 0 sai.

Ước tính trên dữ liệu mới khoảng 2% ô sai. Mức này cao hơn Ohio, nên trang luôn hiện câu trích và
số trang để người xem tự kiểm.

## Độ phủ (học khu)

| Bang | Có dòng | Thời hạn | Ngày làm việc | Nghỉ bệnh/năm | Trần tích lũy | Việc riêng | Trang index (≥ 2 điều khoản) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NJ | 213 | 196 | 138 | 84 | 19 | 60 | 48 |
| IA | 216 | 178 | 63 | 16 | 73 | 65 | 56 |
| IN | 234 | 207 | 28 | 16 | 101 | 82 | 53 |
| NY | 257 | 229 | 119 | 60 | 129 | 82 | 96 |

- **NJ ít trần tích lũy:** luật NJ (N.J.S.A. 18A:30-3) cho tích lũy không giới hạn, nên hợp đồng
  thường không nhắc lại.
- **IN ít số ngày làm việc:** hợp đồng Indiana ít khi ghi điều khoản này.
