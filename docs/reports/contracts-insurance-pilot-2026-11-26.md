# Thử đọc phần phí bảo hiểm y tế giáo viên trả (2026-11-26)

Bước thử của D-149. Chưa đổi schema, chưa có trang web.

## Trường đọc

Phần trăm phí bảo hiểm y tế (medical/hospitalization) giáo viên phải trả, tính cho gói chính và theo
năm hiệu lực muộn nhất ghi trong hợp đồng. Bộ đọc là `pay_pipeline.contracts.insurance`: tất định,
mỗi giá trị kèm câu trích và trang.

- "Board shall pay 85% of the premium" được đọc thành 15.
- "employees will pay 14% of the premium" được đọc thành 14.

Bộ đọc bỏ qua các câu sau:

- nói về nha khoa, mắt, bảo hiểm nhân thọ;
- nói về người đã nghỉ hưu hoặc vợ/chồng cùng làm cho học khu;
- nói về phần tăng thêm của phí;
- nói về riêng thuốc kê đơn;
- nói về gói HDHP khi hợp đồng còn có gói PPO.

Khi một câu có nhiều mức khác nhau (gói đơn và gói gia đình khác mức), bộ đọc bỏ trống.

## Kết quả

| Bang | Đọc được | Hay gặp |
| --- | ---: | --- |
| OH | 80/544 (15%) | 15% (36), 20%, 10% |
| NY | 53/267 (20%) | 20%, 15%, 0% |
| IN | 9/277 | 20% |
| NJ | 5/363 | — (luật Chapter 78 quy định mức đóng theo bậc lương, hợp đồng thường không ghi số) |
| IA | 0/305 | — |

- **Kiểm tay trên Ohio:** ba mẫu, mỗi mẫu 25–30 hợp đồng.
  - Mẫu đầu sai khoảng 15%: vợ/chồng cùng làm cho học khu, phần tăng thêm của phí, đơn và gia đình
    khác mức, nhân viên làm bán thời gian, thuốc kê đơn.
  - Mẫu thứ ba, lấy sau khi sửa: còn 2 ô sai trên 25, cả hai cùng do thuốc kê đơn. Lỗi này đã sửa.
- **Đánh giá:** độ phủ thấp và tỷ lệ sai còn cao hơn các điều khoản khác. Mức đóng thay đổi theo năm,
  theo gói và theo loại bảo hiểm, nên một con số dễ gây hiểu sai.

## Đề xuất

Chưa đưa lên site. Muốn đưa lên thì cần thêm:

1. Bộ chuẩn 40 hợp đồng (OH và NY) với ngưỡng 0 sai.
2. Tách riêng mức đơn và mức gia đình.
3. Ghi rõ năm hiệu lực trên trang.
