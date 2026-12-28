# AnAn Nihongo · Đánh giá tốc độ và trải nghiệm học

## Cập nhật sau đợt triển khai

Các số đo và mục tồn đọng bên dưới ghi lại thời điểm đánh giá ban đầu. Bản phát hành tiếp theo đã thay đổi trình đọc và bổ sung các chức năng sau.

- PDF.js đọc theo Content-Range với khối 1 MiB, ưu tiên đầu và cuối tệp. Trên đường dẫn PDF có Server-Timing cho xác thực, tra bài và nguồn tệp. Ba tệp PDF mẫu trên Drive trả 206 cho truy vấn một phần. Kết quả đo ban đầu không đại diện cho production.
- Mục lục có tìm kiếm và bộ lọc. Trình đọc hỗ trợ nhảy trang, đánh dấu, tô sáng đoạn văn, ghi chú và soạn câu hỏi cho AnAn. Tô sáng dựa vào lớp văn bản và lần xuất hiện đầu tiên của đoạn chữ trên trang. PDF chỉ có ảnh cần OCR trước.
- Vị trí PDF, mốc YouTube hoặc MP3, mục tiêu và sổ câu sai dùng Vercel Blob riêng tư. Dữ liệu được phân theo tài khoản. Khi không có kết nối, giao diện thông báo lưu cục bộ. Nếu phiên bản từ máy khác xung đột, bản trên máy được giữ riêng để tránh ghi đè. Dữ liệu học dạng JSON đồng bộ tối đa 60.000 byte mỗi bản ghi. Phiên khách chỉ lưu trên trình duyệt.
- Trang /learn có mục tiêu câu mỗi ngày, chuỗi ngày luyện tập và danh sách học tiếp. Ngân hàng N4 và N5 có 20 câu mỗi cấp. Thi thử rút gọn 15 phút, trả kết quả theo dạng bài, không mô phỏng thang điểm chính thức.
- Sửa luồng bỏ qua, lỗi tải nét, upsert từ vựng, điều hướng sau đăng nhập và đọc dữ liệu chat nhiều gói. Đã gỡ thao tác xóa tài khoản không đầy đủ ở cả giao diện lẫn máy chủ. Chưa triển khai xóa tài khoản Auth vĩnh viễn.
- MP3 hỗ trợ tốc độ, lặp A–B và lời thoại do quản trị viên nhập tại /admin/materials. Đây cũng là nơi xem báo lỗi theo bài. Khi Drive từ chối phát trực tiếp, dùng bản xem trước của Drive với các điều khiển do Drive cung cấp.
- Bản sao tài liệu trên Supabase Storage chỉ được dùng cho các ID trong biến môi trường PDF_STORAGE_LESSON_IDS, phân cách bằng dấu phẩy. Nếu bật, cần bucket riêng lesson-pdfs và tệp tương ứng theo mã bài dạng 123.pdf, được phép đọc theo phiên. URL ký có thời hạn 60 giây. Mặc định vẫn dùng Drive và chưa sao chép học liệu sang kho khác.

Chạy npm test, npm run lint và npm run build để kiểm tra khi thay đổi mã. Tài khoản production dùng biến BLOB_READ_WRITE_TOKEN của kho riêng tư đã liên kết. Tuyệt đối không đưa biến này vào mã phía trình duyệt.

## Kết luận ban đầu

Trong thử nghiệm cục bộ, thời gian từ lúc mở đường dẫn bài học đến khi trang PDF đầu tiên vẽ xong giảm **1,63 giây**, tương đương **31,8%**. Điểm còn phụ thuộc nhiều nhất vào môi trường thực là thời gian chờ Google Drive và số lần phải đọc từng phần của tệp. Chưa có số đo trên tài liệu cụ thể của học viên hay website đang chạy thật.

Nên ưu tiên sửa cách ghi kết quả ôn tập và thao tác xóa tài khoản trước khi thêm nội dung. Tính năng đầu tiên đáng làm là **tiếp tục đúng trang đang đọc**. Với 407–891 mục mỗi khóa trong dữ liệu mẫu, tìm lại bài và vị trí đọc là hai thao tác có thể rút ngắn rõ rệt.

## 1. Phép đo trước và sau

| Chỉ số | Trước | Sau |
|---|---:|---:|
| Thời gian hiện trang đầu trên máy tính, trung vị | 5,138 giây | 3,506 giây |
| Ba lượt đo độc lập trên máy tính, mili giây | 5.138 / 5.199 / 4.778 | 3.512 / 3.204 / 3.506 |
| HTML của đường dẫn bài học sau giải nén | 340.451 byte | 231.453 byte |
| Lượt gọi xác thực từ toàn trang tới khi đọc được, trung vị | 39 | 10 |
| Lượt gọi nguồn tài liệu tới khi đọc được, trung vị | 9 | 7 |
| Vị trí mà nút Tiếp lệch với mục lục trong dữ liệu mẫu | 78 | 0 |

**Cách đo.** Dùng bản build production của Next.js và Chromium 149 trên máy cục bộ. Mỗi lượt mở thẳng bài PDF từ một phiên trình duyệt mới, khung nhìn 1.366 × 800. Mốc kết thúc là lúc trình đọc nhận sự kiện vẽ trang và nút phóng to được bật. Đây là thời gian chờ đọc được trang đầu, có thể còn dữ liệu đang truyền ở nền.

Mẫu gồm 891 mục N3 từ CSV, tài liệu thử 48 trang có chữ Nhật và hình ảnh, dung lượng 4.656.706 byte. Dịch vụ giả lập chờ 75 ms mỗi lần xác thực hoặc truy vấn, 160 ms trước khi trả PDF rồi gửi từng khối 32 KiB cách nhau 16 ms, hỗ trợ HTTP Range. Bản thử sử dụng cùng mẫu ở cả hai lần. Các số liệu chưa phản ánh độ trễ thật của Drive, vùng triển khai, thiết bị yếu hoặc mạng di động. Số lượt gọi gồm cả tác vụ tải trước của trang. Không thể suy ra mức tiết kiệm băng thông từ số lượt gọi.

**Kiểm tra bổ sung.** Đã xem giao diện ở 375 × 812, thử mở mục lục, chọn bài, chuyển trang và phóng to. API tài liệu trả 401 khi chưa đăng nhập. Kiểm tra phân trang bao gồm danh sách rỗng, các mốc quanh 1.000 và 2.000 bản ghi, cùng trường hợp truy vấn lỗi. Kiểm tra thứ tự dùng 2.976 mục của bốn khóa trong dungmori.csv. Đây là dữ liệu nhập mẫu, số liệu trên cơ sở dữ liệu thật có thể khác.

## 2. Những thay đổi đã có trong mã cục bộ

- **Trình đọc.** Trước đây trình duyệt lần lượt tải thư viện chính, giao diện và worker rồi mới đọc PDF. Trang bài học giờ báo trình duyệt tải sớm hai mô-đun nếu bài là PDF. Thư viện chính vẫn chạy trước giao diện theo đúng phụ thuộc. Worker khởi động trong lúc giao diện được nạp. Xem [LessonPdfViewer](components/LessonPdfViewer.tsx) và [LessonPlayer](components/LessonPlayer.tsx).
- **Đọc từng phần.** Tăng kích thước khối yêu cầu của PDF.js từ 64 lên 512 KiB, hạn chế khởi tạo trước các trang chưa xem. Vẫn cho phép truyền liên tục. Tệp nhỏ hoặc máy chủ thiếu thông tin cần thiết cho Range có thể vẫn tải toàn bộ. Không có bảo đảm mọi PDF đều nhanh hơn.
- **Xác thực.** [Middleware](middleware.ts) bỏ qua tài nguyên PDF.js công khai và đường dẫn chuyên phục vụ PDF. [API tài liệu](app/api/lesson-pdf/%5BlessonId%5D/route.ts) vẫn xác thực từng yêu cầu, tra bài qua Supabase theo phiên, giữ chính sách cookie phiên khi làm mới và trả tài liệu với private, no-store. Không đưa tài liệu vào bộ nhớ đệm công khai.
- **Khóa học.** Giảm số trường lấy từ cơ sở dữ liệu, truyền một cây bài học thay cho cả cây và danh sách phẳng, chạy song song các truy vấn độc lập. Phân trang khi tìm bài đầu tiên. Giảm tải trước liên kết trong lúc mở bài, giữ tải trước đường dẫn bài kế tiếp. Xem [danh sách khóa](app/learn/page.tsx), [bố cục bài học](app/learn/%5BcourseId%5D/%28player%29/layout.tsx) và [hàm phân trang](lib/readPages.ts).
- **Điều hướng.** [Cây bài học](lib/lessonTree.ts) dùng chung thứ tự tiếng Việt có xét số. Bài trực tiếp trong thư mục đứng trước các thư mục con, tương ứng với thứ tự nút Tiếp trước đây. Khung mục lục 320 px mặc định đóng trên điện thoại và tự đóng khi chọn bài. Thanh điều khiển PDF có vùng riêng trên màn hình hẹp. Nút chat được dời khỏi hàng nút chuyển bài.

## 3. Các phát hiện còn mở

Những mục sau dựa trên đọc mã. Chưa thực hiện thao tác ghi hoặc xóa dữ liệu ở hệ thống thật.

| Ưu tiên | Tác động và bằng chứng | Cách xử lý và tiêu chí kiểm tra |
|---|---|---|
| Rất cao | **Bỏ qua vẫn được tính đúng.** [Luyện từ](app/practice/vocabulary/page.tsx#L232) gọi lưu kết quả đúng khi kết thúc bước TEST, cả [nút Bỏ qua](app/practice/vocabulary/page.tsx#L610) cũng đi qua hàm này. [Luyện viết](components/WritingWidget.tsx#L126) có thể gọi hoàn tất khi ký tự cuối lỗi. | Tách đúng, sai, bỏ qua và lỗi tải. Bỏ qua hoặc lỗi tải không tăng số đúng hay lùi ngày ôn. Kiểm tra cả trường hợp bấm hai lần liên tiếp. |
| Rất cao | **Xóa tài khoản chưa đúng mô tả.** [Hộp xác nhận](app/admin/users/UserManagementClient.tsx#L438) nói xóa tài khoản. [Hàm xóa](app/admin/users/actions.ts#L114) xóa từng phần dữ liệu, bỏ qua một số lỗi và giữ tài khoản Auth. [Đăng nhập Google](app/auth/callback/route.ts#L43) có thể tạo lại hồ sơ. | Ưu tiên tạm ẩn hoặc ghi rõ thao tác xóa hồ sơ và dữ liệu nào bị ảnh hưởng. Tách khóa đăng nhập khỏi xóa vĩnh viễn. Kiểm thử lỗi giữa chừng trên dữ liệu thử trước khi cho dùng lại. |
| Cao | **Hiển thị đã lưu dù có thể ghi lỗi.** [Lưu tiến độ từ](app/practice/vocabulary/page.tsx#L211) không nhận ID mới và cập nhật giao diện dù thao tác ghi có thể thất bại. Cặp người dùng và từ vựng đã có ràng buộc duy nhất. | Dùng upsert theo cặp khóa, nhận lại bản ghi, báo lỗi và cho thử lại. Ôn cùng từ hai lần rồi mở lại phải có một bản ghi với số lần đúng. |
| Cao | **Đứt luồng đăng ký và đăng nhập.** [Trang chủ](components/HomeContent.tsx#L201) và [giới thiệu](app/about/page.tsx#L148) có liên kết đến /register, /courses hoặc /contact chưa có trang tương ứng. [Đăng nhập](app/login/actions.ts#L96) đưa về /learn dù người học mở một bài cụ thể. | Dùng /login?signup=true và /learn, bổ sung hoặc gỡ liên kết liên hệ. Truyền đích nội bộ hợp lệ qua đăng nhập email và Google. Mở link bài khi chưa đăng nhập phải quay lại đúng bài sau xác thực. |
| Cao | **Học tiếp dễ quay sai bài.** [Chọn bài](app/learn/%5BcourseId%5D/page.tsx) dựa vào last_watched_at nhưng [hành động học](app/learn/actions.ts#L29) chỉ ghi mốc khi bấm hoàn thành hoặc hủy. | Tách vị trí xem gần nhất khỏi trạng thái hoàn thành. Thử đọc trang 12 rồi đóng khi chưa hoàn thành, đăng nhập lại và mở đúng trang 12. |
| Vừa | **Thống kê chưa có căn cứ đo.** [Hồ sơ](app/profile/page.tsx#L143) tính giờ theo số bài nhân 0,5. [Trang chủ](components/HomeContent.tsx#L16) đặt cố định mã khóa, số học viên và tỷ lệ đỗ. | Hiển thị rõ số ước tính, thay bằng dữ liệu đo hoặc bỏ chỉ số chưa có nguồn. Dùng mã khóa từ cơ sở dữ liệu để tránh dẫn sai khi đổi môi trường. |
| Vừa | **Chat có thể mất chữ hoặc gửi thừa lịch sử.** [Trình nhận phản hồi](components/Chatbot.tsx#L164) tách theo từng lần đọc luồng. Một dòng JSON chia qua hai lần có thể bị bỏ qua. [API](app/api/chat/route.ts#L121) chỉ dùng năm tin cuối. | Giữ phần dòng chưa đủ cho lần đọc tiếp, giải mã UTF-8 liên tục, chỉ gửi ngữ cảnh cần dùng. Kiểm tra câu chứa tiếng Nhật khi chia gói giữa ký tự. |
| Vừa | **Trải nghiệm và chi phí tải nền.** [Navbar](components/Navbar.tsx#L22) vẫn gọi useAuth dù có dữ liệu từ máy chủ. [Bố cục gốc](app/layout.tsx#L31) đánh dấu giao diện tiếng Việt là tiếng Nhật. | Chỉ truy vấn khi thiếu dữ liệu, nạp trình kết xuất Markdown lúc cần chat, đặt lang=vi cho giao diện và lang=ja cho nội dung tiếng Nhật. Kiểm tra trình đọc màn hình và bàn phím. |

ESLint trên app, components, hooks, lib, middleware.ts, utils và types còn **45 lỗi, 33 cảnh báo**. Các tệp được chỉnh trong lượt tối ưu không có lỗi ESLint. Nên xử lý trước các lỗi liên quan đến trạng thái React, sau đó cập nhật kiểu Supabase và giảm các kiểu any.

## 4. Thứ tự tính năng đề xuất

| Thứ tự | Tính năng | Bản đầu tiên nên làm |
|---|---|---|
| 1 | Học tiếp đúng vị trí | Lưu trang PDF theo người học và bài, cập nhật sau khi dừng cuộn và khi rời bài. Thêm mốc giây cho YouTube. Chỉ lưu vị trí với nguồn phát cho phép đọc thời gian. |
| 2 | Tìm kiếm và lọc học liệu | Tìm theo tiêu đề, thư mục, loại tệp, bài chưa hoàn thành. Cho nhập số trang PDF, đánh dấu và ghi chú theo trang. Phân biệt DOCX với PDF. |
| 3 | Sổ câu sai và ôn tập hôm nay | Gắn mã câu ổn định, lưu lỗi qua nhiều phiên, gợi ý bài ôn theo chủ điểm và từ đến hạn. Tận dụng sáu dạng bài N5–N4 và chế độ làm lại đã có. |
| 4 | Luyện nghe theo đoạn | Dữ liệu mẫu có 767 MP3. Tách âm thanh khỏi nhãn video, thêm lặp A–B, tốc độ phát và bản chép lời với tệp có quyền phát trực tiếp. |
| 5 | Quản lý chất lượng tài liệu | Báo tệp lỗi ngay trong bài. Trang quản trị phân loại liên kết lỗi, thời gian mở chậm và định dạng sai để xử lý theo tần suất gặp. |

## 5. Cách quyết định có cần chuyển khỏi Drive

1. Đo trên một số PDF đang dùng thật, gồm bản nhỏ, bản quét lớn và tài liệu có nhiều chữ Nhật. Ghi thời gian từ chọn bài đến vẽ trang đầu, thời gian xác thực, tra dữ liệu, chờ byte đầu từ Drive, số yêu cầu, tổng byte và lỗi. Tách lần mở đầu với mở lại, điện thoại với máy tính. Không ghi nội dung tài liệu hoặc thông tin phiên.
2. Kiểm tra yêu cầu từng phần có nhận HTTP 206 với Content-Range đúng và phản hồi ban đầu có Content-Length, Accept-Ranges phù hợp. Nếu Drive thường trả toàn tệp, ưu tiên tối ưu tệp gốc và cách phân phối. Đo cả trường hợp đọc trang đầu rồi nhảy đến cuối.
3. Nếu thời gian chờ Drive vẫn chiếm phần lớn, thử một nhóm tài liệu được phép lưu trữ trên kho riêng hỗ trợ Range và URL ký ngắn hạn sau khi xác thực. So sánh trung vị, phân vị 95, tỷ lệ lỗi và chi phí truyền. Chỉ mở rộng khi có lợi ích đo được. Giữ Drive làm phương án dự phòng trong giai đoạn thử.
