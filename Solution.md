### Phân tích vấn đề
- File có dung lượng khoảng 1GB, số dòng lên đến hàng chục triệu, việc load toàn bộ lên RAM là tuyệt đối không nên.
- Cần tính tổng một vài thuộc tính gộp theo campaign_id.
- Dữ liệu cần để xếp hạng chỉ có thể tính được từ tổng cuối cùng chứ không tính được trong quá trình xử lý dữ liệu.

### Ý tưởng
- Nếu không thể load toàn bộ lên RAM thì chia file thành từng batch để xử lý.
- Do yêu cầu chỉ là tính tổng, không có yêu cầu nào phức tạp đặc thù -> từng batch hoàn toàn có thể xử lý song song (parallel) rồi xử lý kết quả sau, nhưng mỗi luồng song song mà đều load toàn bộ batch của nó thì vẫn là load toàn bộ 1GB file lên RAM -> xử lý theo chunk -> đảm bảo vừa tối ưu về performance vừa tối ưu bộ nhớ.
- Lưu các giá trị của một campaign theo campaign_id vào Map để khi truy cập giá trị đã tính để cộng thêm giá trị mới thì độ phức tạp là O(1).
- Sau khi đã tổng hợp được kết quả, để lấy Top K phần tử theo yêu cầu mà muốn K có thể tùy biến được thì nên dùng sắp xếp vun đống (Heap Selection) để thay vì phải fullsort với độ phức tạp O(nlogn) thì sẽ chỉ có O(nlogk) ở đây k = 10.

### Triển khai thực tế xử lý vấn đề
- Sử dụng thư viện Piscina để tạo ra các Worker Thread xử lý các batch data với kích thước của 1 batch được tính bằng tổng dung lượng file / số thread.
- Sử dụng chức năng stream của NodeJS để load dữ liệu batch theo các chunk nhỏ để xử lý.
- Với mỗi batch, không thể đảm bảo khối dữ liệu của nó là lý tưởng (lý tưởng là bắt đầu bằng đầu dòng của dòng đầu tiên và kết thúc bằng kết dòng của dòng cuối cùng) mà nó hoàn toàn có thể bị cắt ở giữa của một dòng nào đó -> mỗi batch, ở đầu batch, nếu dòng bị cắt, tìm đến dòng mới luôn và ở cuối batch, nếu bị cắt, đọc dư ra vài byte để đọc đến cuối dòng.
- Dữ liệu của mỗi dòng được cộng tiếp vào giá trị trước đó theo campaign_id được lưu trong Map
- Sau khi toàn bộ Worker Thread đã xong thì đi qua từng kết quả của chúng để tổng hợp lại kết quả cuối cùng.
- Sử dụng thuật toán sắp xếp vun đống lấy ra danh sách các phần tử theo yêu cầu và xuất ra file csv cũng sử dụng dụng write stream.

## Chi tiết về thuật toán sắp xếp vun đống sử dụng
Mảng kết quả với k phần tử là mảng A

Mảng có giá trị cần sắp xếp là mảng B
- Tạo sẵn mảng A và quy ước mảng có tối đa k phần tử.
- Đưa sẵn k phần tử đầu của mảng B vào A.
- Sắp xếp mảng A để phần tử nhỏ nhất ở cuối mảng.
- Lần lượt lọc qua các phần tử còn lại của mảng B, nếu nó lớn hơn phần tử nhỏ nhất ở cuối mảng thì đưa nó vào thay thế ở vị trí đó và sắp xếp lại mảng A theo bubble, nếu không lớn hơn thì bỏ qua.
- Sau khi đi qua toàn bộ phần tử của mảng B thì toàn bộ giá trị trong mảng A là lớn nhất và sắp xếp từ đầu mảng đến cuối mảng.
- Độ phức tạp O(nlogk)