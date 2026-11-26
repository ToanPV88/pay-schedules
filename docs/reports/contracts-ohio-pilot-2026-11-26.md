# Thử đọc điều khoản hợp đồng giáo viên Ohio (2026-11-26)

Thử nghiệm bước 1 của hướng "điều khoản hợp đồng" (D-143). Chưa đổi schema, chưa có trang web.

## Nguồn

- 544 hợp đồng Ohio do SERB đăng (`dam.assets.ohio.gov/.../Contracts/`), mỗi học khu lấy bản mới
  nhất trong các Release `docs-production-*`. Danh sách nằm ở `pipeline/contracts/ohio-serb.csv`.
- Workflow `contracts-collect.yml` kiểm sha256 (544/544 khớp), chạy `pdftotext -layout` rồi phát
  hành chữ ở Release `contracts-ohio-20261126-45762856510`.

## Cách đọc

Bộ đọc là `pay_pipeline.contracts.terms`: tất định, không gọi API (D-022).

- Đọc regex trên chữ từng trang. Mỗi giá trị kèm câu trích và số trang.
- Khi các ứng viên hòa nhau, bộ đọc bỏ trống thay vì đoán.

## Bộ chuẩn: 30 hợp đồng chọn ngẫu nhiên, đối chiếu tay

Bộ chuẩn nằm ở `pipeline/contracts/gold-ohio.tsv`. Kết quả này là in-sample: bộ đọc được chỉnh trên chính bộ này.

| Trường | Đúng | Bỏ sót | Sai |
| --- | ---: | ---: | ---: |
| Thời hạn: bắt đầu | 29 | 0 | 0 |
| Thời hạn: kết thúc | 30 | 0 | 0 |
| Số ngày làm việc/năm | 26 | 1 | 0 |
| Ngày nghỉ bệnh/năm | 25 | 1 | 0 |
| Trần tích lũy nghỉ bệnh | 26 | 2 | 0 |
| Ngày nghỉ việc riêng | 24 | 3 | 0 |

Lệnh chấm: `pay-pipeline contracts-eval --gold contracts/gold-ohio.tsv --text <thư mục chữ>`.
Lệnh trả mã lỗi khi có ô sai.

## Mẫu ngoài bộ chuẩn

Hai mẫu, mỗi mẫu 20 hợp đồng, đối chiếu từng câu trích.

- **Mẫu 1:** phát hiện 4 lỗi ở số ngày làm việc:
  - "180 days plus 3": đã cộng thêm;
  - "for a total of 185": đã lấy số tổng;
  - "184 for returning": đã lấy số của giáo viên cũ;
  - "maximum use … 184 days": nói về nghỉ bệnh, đã loại.

  Cả 4 lỗi đã được sửa.
- **Mẫu 2:** lấy mới sau khi sửa.
  - Ngày làm việc: 15/15 đúng.
  - Nghỉ bệnh/năm: 16/16 đúng.
  - Trần tích lũy: 12/12 đúng.
  - Nghỉ việc riêng: 8/9 đúng. Ô sai là 2 ngày nghỉ để đi phỏng vấn khi bị cắt giảm biên chế; lỗi này đã được loại.
  - Thời hạn: 17/20 hợp đồng đọc được, và câu trích khớp.

## Độ phủ trên 544 hợp đồng

| Trường | Đọc được | Giá trị hay gặp |
| --- | ---: | --- |
| Thời hạn bắt đầu / kết thúc | 92% / 93% | 2024-07-01 → 2027-06-30 |
| Số ngày làm việc | 70% | 184 (139), 183 (82), 185 (63), 182 (40) |
| Ngày nghỉ bệnh/năm | 70% | 15 (379) |
| Trần tích lũy nghỉ bệnh | 67% | không giới hạn (101), 300 (37), 260 (20) |
| Ngày nghỉ việc riêng | 56% | 3 (243), 4 (41), 2 (8) |

Luật Ohio (ORC 3319.141) cho 15 ngày nghỉ bệnh mỗi năm. Vì vậy trường này gần như hằng số và ít giá trị so sánh. Các trường có giá trị so sánh là trần tích lũy, số ngày làm việc và số ngày nghỉ việc riêng.

## Giới hạn

- Bỏ sót nhiều hơn sai. Phần lớn ô trống rơi vào ba trường hợp:
  - hợp đồng là bản scan;
  - câu nằm trong bảng;
  - điều khoản chỉ ghi "theo luật".
- Bộ đọc mới chỉnh cho Ohio; bang khác cần bộ chuẩn riêng.
