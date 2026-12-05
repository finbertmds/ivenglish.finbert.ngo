# Kế hoạch website ôn động từ bất quy tắc

## Mục tiêu

Ôn 68 động từ thông dụng bằng giao diện tiếng Việt trên máy tính và điện thoại. Mỗi từ có nghĩa tiếng Việt, ba dạng V1/V2/V3, cách nghe từng dạng và ít nhất một câu mẫu cho mỗi dạng. Tiến độ được lưu trên trình duyệt.

## Luồng học

| Chế độ | Đề bài | Phản hồi |
|---|---|---|
| Flashcard | Hiện từ hoặc nghĩa tiếng Việt. Người học tự nhớ rồi lật thẻ. | Hiện ba dạng, nghĩa, nút nghe từng dạng và các nút Quên, Khó, Nhớ. |
| Điền câu | Hiện câu tiếng Anh có chỗ trống và từ gợi ý. Xoay vòng câu V1, V2, V3 giữa các lượt luyện. | Hiện đáp án, câu hoàn chỉnh, bản dịch và giải thích dấu hiệu ngữ pháp. |
| Gõ hai dạng | Cho sẵn một dạng có nhãn V1, V2 hoặc V3. Người học gõ hai dạng còn lại. | Chấm từng ô. Chỉ xếp bài là đúng khi cả hai ô đều đúng. |

Ví dụ với **write / wrote / written**:

| Dạng | Câu | Dấu hiệu |
|---|---|---|
| V1 | She can **write** clearly. | Sau động từ khuyết thiếu `can`. |
| V2 | She **wrote** an email yesterday. | Quá khứ đơn với `yesterday`. |
| V3 | She has **written** three emails today. | Hiện tại hoàn thành với `has`. |

Chấm bài sau khi chuẩn hóa hoa thường và khoảng trắng. Chấp nhận biến thể khi ngữ cảnh cho phép. Ví dụ, `got` và `gotten` có thể xuất hiện trong bài gõ dạng từ, còn bài điền câu phải xác định đáp án theo từng câu.

## Học từ mới theo quy luật

Ưu tiên học theo nhóm khi gặp từ mới. Trên trang **Hôm nay**, sau khi hoàn thành bài đến hạn của chế độ đã chọn, giới thiệu tối đa 5 từ mới trong cùng một nhóm. Hiện tên quy luật, hai ví dụ và lưu ý về ngoại lệ trước khi bắt đầu. Có thể chọn nhóm từ mới khác trên cùng màn hình.

- Dùng sáu nhóm và danh sách thành viên trong `irregular-verb-groups.md`. Lưu ánh xạ từ ID sang nhóm trong dữ liệu của ứng dụng và xác thực mỗi ID thuộc đúng một nhóm.
- Sắp nhóm theo mặc định từ **V1 = V2 = V3**, **V2 = V3**, **V1 = V3**, **i → a → u**, **V3 thường kết thúc bằng -en/-n** đến **Dạng đặc biệt**. Nếu nhóm hiện tại còn ít hơn 5 từ, phiên có thể dùng số từ còn lại của nhóm đó.
- Áp dụng nhóm cho cả flashcard, điền câu và gõ hai dạng. Lịch ôn vẫn dùng khóa ID động từ và chế độ.
- Khi ôn bài đến hạn, trộn nhóm trong mỗi chế độ và ẩn tên quy luật trước khi trả lời. Sau khi chấm, hiện lại mẹo nhớ để giải thích đáp án.

## Lịch ôn lặp lại ngắt quãng

Lưu tiến độ theo khóa gồm ID động từ và chế độ học. Bài đến hạn đứng trước bài mới. Nếu bài đã được giới thiệu trong một chế độ, nó vẫn có thể là bài mới trong chế độ khác.

| Kết quả | Xử lý |
|---|---|
| Quên hoặc gõ sai | Đưa bài về cuối hàng đợi của phiên và đặt lại bậc ôn. Nếu thoát trước khi hoàn thành lượt thử lại, bài vẫn đến hạn. |
| Đúng nhưng Khó | Ôn lại sau 1 ngày. |
| Nhớ | Lần thành công đầu tiên hẹn sau 1 ngày, rồi tăng qua 3, 7, 14 và 30 ngày nếu tiếp tục nhớ đúng hạn. Giữ mốc 30 ngày sau khi đạt bậc cuối. |

Nếu trả lời đúng ở lượt thử lại sau lỗi, hẹn ôn sau 1 ngày. Lần nhớ đúng vào ngày ôn tiếp theo mới tăng lên mốc 3 ngày. Ghi kết quả một lần cho mỗi lượt trả lời. Tính ngày đến hạn theo lịch địa phương để số bài trên trang Hôm nay khớp với ngày người học nhìn thấy.

## Dữ liệu và phát âm

- Dùng `irregular-verbs.csv` làm nguồn từ vựng. Mỗi dòng có ID, V1, V2, V3 và nghĩa tiếng Việt. Dấu `|` phân tách các biến thể trong cùng một ô.
- Bổ sung bộ 204 câu mẫu liên kết theo ID và dạng. Mỗi câu lưu mẫu có một chỗ trống, đáp án chấp nhận được, bản dịch và giải thích ngắn.
- Dùng giọng tiếng Anh của trình duyệt. Cho phép phát riêng từng dạng. Với từ có cùng chính tả nhưng khác cách đọc như `read`, dùng audio theo dạng nếu giọng trình duyệt đọc sai. Kiểm tra tương tự với `say/said` và `lead/led` trong lúc thử nghe.
- Lưu tiến độ bằng localStorage có phiên bản. Giữ dữ liệu từ vựng riêng với trạng thái học để có thể thêm từ mà vẫn giữ tiến độ cũ.

## Các mốc triển khai và nghiệm thu

1. **Dữ liệu.** Xác thực đủ 68 ID duy nhất, đủ dạng từ và 204 câu mẫu. Kiểm tra đáp án biến thể và ngữ cảnh, đặc biệt với các dạng có cùng chính tả.
2. **Giao diện.** Làm trang Hôm nay, ba chế độ luyện và màn hình kết quả phiên. Kiểm tra thao tác bằng bàn phím và trên màn hình điện thoại.
3. **Lịch ôn.** Kiểm tra thứ tự bài đến hạn, bài mới, bài phải thử lại, mốc 1/3/7/14/30 ngày và khả năng khôi phục tiến độ sau khi tải lại.
4. **Phát âm.** Kiểm tra trình duyệt có/không có giọng tiếng Anh và hai cách đọc của `read`. Hiển thị trạng thái rõ ràng nếu thiết bị không phát được.

5. **Học theo nhóm.** Kiểm tra bài mới thuộc cùng một nhóm, đổi nhóm có tác dụng với bài mới, và bài ôn đến hạn gồm nhiều nhóm có thể xuất hiện trong cùng phiên.
