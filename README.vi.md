# Excel to Anything — Start with 90% done

[English](README.md) · **Tiếng Việt**

**Một file Excel. Một ứng dụng chạy được.**

<sub>Bắt đầu với 90% đã hoàn tất, chỉ cần thêm file Excel của bạn. Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>

**Excel hết thời rồi?**

Chưa chắc.

Có thể file Excel của bạn đã là một ứng dụng.

Chỉ là bạn chưa dựng nó lên thôi.

## Biến Excel thành phần mềm bằng AI đã dễ. Nhưng...

Nhờ AI "biến bảng tính này thành app", một giờ sau bạn có giao diện đẹp.

Rồi khi chuẩn bị bỏ bảng tính để dùng thật, câu hỏi bắt đầu xuất hiện:

- AI hiểu đúng công thức của mình làm gì, hay chỉ đoán?
- Số trong app có khớp với số trong Excel không?
- Lúc nhập dữ liệu có mất dòng, chạy lại có bị nhân đôi không?
- Dữ liệu có an toàn, mỗi người có chỉ thấy phần của mình không?
- Mai làm thêm bán hàng, kho, kế toán, dữ liệu có nối được không?
- Có sai thì lần ngược về được ô nào sinh ra không?
- Mình còn làm chủ file, dữ liệu và mã nguồn không?

Dựng app từ bảng tính đã dễ. **Dựng một app đủ tin để giao những con số doanh nghiệp đang chạy vẫn khó.** Excel to Anything đọc workbook như bằng chứng, hỏi thay vì đoán, và xây trên một nền móng chung, để mỗi lần làm app bạn không phải giải lại những bài toán đó từ số 0.

## Nỗi đau khi vibe code, và Excel to Anything trả lời thế nào

| Nỗi đau khi vibe code | Giá trị | Excel to Anything làm gì |
| --- | --- | --- |
| Không biết AI thiết kế cơ sở dữ liệu đúng chưa | [Chuẩn](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#01-chuẩn--standard) | Sheet và cột thành tài liệu nghiệp vụ, rồi thành BusinessSpec trên thực thể OpenSilk và dữ liệu gốc dùng chung, không phải một lược đồ tự chế. |
| Không biết hệ thống có lỗ hổng bảo mật không | [Chuẩn](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#01-chuẩn--standard) | Vai trò, quyền, phạm vi dữ liệu lấy từ lõi OpenSilk. Workbook là đầu vào không tin cậy: không chạy macro, không theo liên kết ngoài, không làm theo chỉ dẫn trong ô. |
| Demo chạy tốt, đưa vào vận hành lại phát sinh lỗi | [Tin cậy](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#02-tin-cậy--trust) | Cổng đóng khi còn câu hỏi về tiền hay định danh chưa trả lời; bài nghiệm thu và các đầu ra Excel đã kiểm thành test tự động. |
| Không biết số liệu có thực sự chính xác không | [Tin cậy](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#02-tin-cậy--trust) | `verify` so mọi đầu ra trong phạm vi của app với workbook tính lại: `VERIFIED` / `PARTIAL` / `BLOCKED`, có mẫu số. |
| Không biết lỗi ở đâu, không biết cách khôi phục | [Tin cậy](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#02-tin-cậy--trust) | `traceability.json` nối mỗi `BR-n` / `AT-n` về `sheet!ô`; file gốc có mã băm và không bao giờ bị ghi, luôn làm lại được từ bản gốc. |
| Viết thêm phần mềm khác nhưng dữ liệu không liên thông | [Liền mạch](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#03-liền-mạch--continuity) | App do Clone Everything dựng trên OpenSilk nên nối được với app OpenSilk khác qua hợp đồng chung. Tuyến CRM, kho, bán hàng → kế toán: kế hoạch (P6). |
| Mỗi phần mềm một bộ danh mục, phải nhập liệu nhiều lần | [Liền mạch](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#03-liền-mạch--continuity) | Cột trỏ tới mặt hàng, khách hàng, chi nhánh ánh xạ vào dữ liệu gốc dùng chung, không sinh danh mục mới cho mỗi app. |
| Giao diện đẹp nhưng nhân viên thao tác khó khăn | [Dễ dùng](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#04-dễ-dùng--usability) | Màn hình dùng khối danh sách, form, chi tiết chung của OpenSilk; quy trình lấy từ cột trạng thái đội bạn đang dùng. |
| Dữ liệu ngày càng nhiều, phần mềm ngày càng chậm | [Mở rộng](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#05-mở-rộng-và-tiến-hóa--scalability--evolvability) | Dữ liệu ra khỏi một file ngày càng phình, vào PostgreSQL trên lõi OpenSilk; hiệu năng dữ liệu lớn còn đang được đo. |
| Thêm tính năng mới lại làm hỏng tính năng cũ | [Tiến hóa](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#05-mở-rộng-và-tiến-hóa--scalability--evolvability) | Mỗi quy tắc có bài nghiệm thu, mỗi đầu ra Excel đã kiểm có test đối chiếu; thay đổi nào cũng phải giữ tất cả xanh. |
| Đổi AI agent hoặc developer, người mới không hiểu hệ thống | [Tiến hóa](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#05-mở-rộng-và-tiến-hóa--scalability--evolvability) | Tài liệu nghiệp vụ, bằng chứng và câu hỏi mở nằm cạnh code, người và mọi coding agent đều đọc được. |
| AI sửa code liên tục, tốn token và thời gian | [Đơn giản](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#06-đơn-giản-và-kế-thừa--simplicity--reusability) | `inspect` / `profile` / `extract` chạy tất định, không cần model; AI chỉ viết quy tắc nghiệp vụ, phần còn lại dùng lại. |
| Hàng nghìn người cùng viết lại những tính năng giống nhau | [Kế thừa](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#06-đơn-giản-và-kế-thừa--simplicity--reusability) | Excel to Anything không tự làm framework: dùng lại schema của Clone Everything và các kit OpenSilk. |
| Thay thế SaaS nhưng lại phụ thuộc nền tảng vibe code | [Tự chủ](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#07-tự-chủ--sovereignty) | Coding agent nào cũng được; dữ liệu workbook không rời máy bạn khi chưa được bạn đồng ý. File của bạn, CSDL của bạn, mã của bạn. |

## Chỉ cần thêm file Excel của bạn.

Biến bảng tính thành ứng dụng doanh nghiệp chạy được.

Không phải thêm một bảng tính.\
Không chỉ là một dashboard.\
Phần mềm thật.

- Giữ dữ liệu của bạn.
- Khôi phục quy tắc nghiệp vụ.
- Dựng ứng dụng.
- Kiểm chứng kết quả.
- Làm chủ mã nguồn.

**Một file Excel. Một ứng dụng chạy được.**

![Excel.xlsx, tri thức của bạn → Excel to Anything, 90% đã xong → ứng dụng của bạn. Start with 90% done. Just add your Excel.](assets/excel-to-anything.png)

<sub>Con số 90% là mục tiêu dùng lại nền móng, chưa phải kết quả đo. Không phải workbook nào cũng tự thành ứng dụng chạy sản xuất.</sub>

## Từ Excel ra ứng dụng như thế nào

Excel không chỉ là dữ liệu, mà là logic nghiệp vụ: cột là hồ sơ, công thức là quy tắc, các sheet là quy trình. Excel to Anything đọc logic đó, viết lại thành một tài liệu nghiệp vụ để bạn xác nhận, rồi giao cho [Clone Everything](https://github.com/hoanganh8389/clone-everything) dựng ứng dụng trên nền OpenSilk (cơ sở dữ liệu, phân quyền, dữ liệu gốc, chứng từ, quy trình, API, đồng bộ).

```text
File Excel (chỉ đọc, có mã băm)
  → 1. Khảo sát   sheet, bảng, trường, công thức, lỗi, phần chưa hỗ trợ
  → 2. Bằng chứng  mỗi quy tắc trỏ về sheet!ô và công thức gốc
  → 3. Tài liệu   một trang tài liệu nghiệp vụ + những câu chỉ bạn trả lời được
  → 4. Spec       Clone Everything: BusinessSpec (chín hợp đồng) + kiểm thử nghiệm thu
  → 5. Dựng       một OpenSilk kit: ứng dụng, CSDL, mã nguồn của bạn
  → 6. Kiểm chứng ứng dụng ra cùng kết quả với Excel (hoặc chỗ sửa có ghi lại)
```

| Bước | Bạn nhận | Bạn làm |
| --- | --- | --- |
| 1. Khảo sát | `workbook-profile.json`: sheet, bảng, dòng tiêu đề, khoá, họ công thức, phần chưa hỗ trợ | không |
| 2. Bằng chứng | `excel-evidence.json`: mỗi phát hiện kèm ô nguồn và trạng thái (quan sát, suy luận, đã xác nhận, chưa rõ) | không |
| 3. Tài liệu | `business-doc.md` đúng khuôn Clone Everything + `questions.md` | trả lời câu hỏi, xác nhận tài liệu |
| 4. Spec | `.clone/business-spec.json`, kiểm thử nghiệm thu | duyệt kế hoạch |
| 5. Dựng | ứng dụng chạy trên kit hợp với workbook (CRM, kế toán, ERP hay chung) | không |
| 6. Kiểm chứng | `parity-report.json`: kết quả Excel so với ứng dụng, có cả mẫu số | xem các chỗ lệch |

Công thức là bằng chứng về hành vi, không phải về ý định. `TonKho!D2 = SUMIFS(Nhap!D:D,Nhap!A:A,A2) - SUMIFS(Xuat!D:D,Xuat!A:A,A2)` chứng minh "tồn = nhập trừ xuất theo mã hàng". Nó không chứng minh tồn đầu kỳ, kho, lô hay giá vốn. Những thứ đó thành câu hỏi, không bao giờ đoán.

## Dùng thử ngay

Agent Skill chạy được với Claude Code, Cursor, Codex hay Gemini CLI:

```bash
npx skills add hoanganh8389/excel-to-anything
```

Rồi nói với agent một câu:

```text
Turn examples/quotation/quotation.md into an app. Read the workbook only,
show me the business document and the open questions before you build anything.
```

Với file của bạn: `Biến sales.xlsx thành ứng dụng` cũng chạy như vậy. Agent sẽ:

1. đọc workbook ở chế độ chỉ đọc và ghi SHA-256 (file gốc không bao giờ bị sửa);
2. ghi `.excel-to-anything/<lần chạy>/` gồm hồ sơ, bằng chứng, `business-doc.md`, `questions.md`;
3. chờ bạn trả lời và xác nhận;
4. chạy `check` và `spec` của Clone Everything, rồi dựng trên kit mà Clone Everything chọn;
5. biến mỗi kiểm thử nghiệm thu và mỗi kết quả Excel đã kiểm thành một test tự động.

### Đọc nghiệp vụ ra khỏi workbook, không cần AI

Các bước xác định đã chạy được. Đọc file một lần, băm SHA-256, không bao giờ ghi đè, không cần model hay mạng:

```bash
npx -y github:hoanganh8389/excel-to-anything extract sales.xlsx --out .excel-to-anything
```

```text
Rules found (formula families, in column names)
  EV-001 Stock[In] = SUMIFS(In[Qty],In[Item],[Item])   [4/4 match saved values]
  EV-003 Stock[Closing] = [Opening]+[In]-[Out]   [4/4 match saved values]
Other evidence
  EV-006 reference: In[Item] refers to Stock[Item]
```

Mọi công thức được một engine độc lập ([Formualizer](https://github.com/PSU3D0/formualizer)) tính lại và so với giá trị Excel đã lưu, nên file lưu giá trị cũ sẽ bị phát hiện. Mỗi quy tắc được viết bằng tên cột, kèm các ô đầu vào nó thật sự đọc. Thư mục chạy có `excel-evidence.json`, `business-context.json` (gói gọn cho agent: 1,2 KB cho workbook 4,9 MB, 20.000 dòng), `audit-report.json` và bản nháp `questions.md` xếp theo mức ảnh hưởng: tiền, định danh, quy trình. Không tệp nào chứa giá trị ô. `inspect` chỉ in cấu trúc: bảng (nhiều bảng một sheet, tiêu đề nhiều dòng, dòng tổng), khoá, liên kết, phần chưa hỗ trợ (macro, liên kết ngoài, Power Query, `.xls` cũ).

### Từ workbook tới BusinessSpec, có người xác nhận

```bash
e2a="npx -y github:hoanganh8389/excel-to-anything"
$e2a draft sales.xlsx --out .excel-to-anything     # bằng chứng + business-doc.md + questions.md
#   bạn: thay mọi <to confirm: …>, trả lời các câu hỏi về tiền và định danh
$e2a check .excel-to-anything/<run> --source sales.xlsx   # cổng kiểm: READY hoặc mã thoát 4 kèm lý do
$e2a spec  .excel-to-anything/<run> --source sales.xlsx   # .clone/business-spec.json cho Clone Everything
```

Bản nháp chỉ ghi những gì workbook chứng minh được: hồ sơ, danh mục dùng chung mà chúng trỏ tới (item, customer, branch…), quy trình đọc từ danh sách trạng thái, mỗi họ công thức một quy tắc và mỗi quy tắc một kiểm thử nghiệm thu, tất cả dẫn về bằng chứng. Những gì chỉ bạn biết (mục đích, vai trò, ai sở hữu một tỉ lệ) để dạng `<to confirm: …>`. Cổng kiểm đóng khi còn ô đó, khi câu hỏi về tiền hay định danh chưa trả lời, khi một quy tắc không có bằng chứng mà không ghi `(new requirement)`, hoặc khi workbook đã đổi sau lúc extract. Sau đó `spec` gọi chính mã của Clone Everything (đã ghim phiên bản) và ghi `traceability.json`: mọi `BR-n`, `AT-n` dẫn ngược về ô nguồn.

**Trạng thái:** P1–P4 đã chạy. Ứng dụng đầu tiên dựng từ workbook đã chạy thật: [examples/quotation/app](examples/quotation/app/), app báo giá trên lõi OpenSilk có phân quyền, quy trình, nhập dữ liệu workbook qua API và mọi số tiền khớp Excel (15 test trên Postgres thật). P5 biến việc nhập và việc kiểm thành lệnh chung: `migrate` (chạy thử, đối soát, `--apply` qua API của app với một mã idempotency mỗi dòng) và `verify` (mọi kết quả trong phạm vi của app so với workbook tính lại, `VERIFIED` / `PARTIAL` / `BLOCKED`). Tiếp theo: các tuyến CRM, kho và bán hàng → kế toán (P6) ([lộ trình](#lộ-trình)).

## Ví dụ: bảng báo giá

[`examples/quotation/`](examples/quotation/) là một workbook báo giá tổng hợp được viết ra từng ô, bằng chứng agent rút ra, và tài liệu nghiệp vụ đã xác nhận. `clone-everything check` báo READY.

| Excel | Thành |
| --- | --- |
| `Lines!F2 = ROUND(D2*E2*(1-G2), 0)` | BR-1: thành tiền dòng = số lượng × đơn giá × (1 − chiết khấu), làm tròn tới đồng |
| Ràng buộc dữ liệu `G2:G500` từ 0 tới 0,3 | BR-2: chiết khấu từ 0% tới 30% |
| `Quote!C10 = SUM(Lines!F:F)` lọc theo số báo giá | BR-3: tổng báo giá = tổng các dòng của nó |
| Cột trạng thái Draft / Sent / Won / Lost | Quy trình: nháp → đã gửi → thắng / thua (cần xác nhận) |

## Làm được gì, và không làm gì

| Làm việc với | Báo là chưa hỗ trợ, không bao giờ đoán |
| --- | --- |
| File `.xlsx` trên máy bạn | `.xls`, macro `.xlsm`, VBA, Power Query, Power Pivot |
| Nhiều bảng một sheet, tiêu đề nhiều dòng, sheet ẩn | Liên kết ngoài, `INDIRECT` / `OFFSET` không có đích cố định |
| Tra cứu, tổng, điều kiện, làm tròn, ngày, chuỗi | Hàm tự định nghĩa, data table, tham chiếu vòng |

Không bao giờ: chạy macro, làm theo chỉ dẫn viết trong ô, gửi dữ liệu workbook cho model bạn chưa cho phép, ghi đè workbook, hay ghi bút toán ngoài cổng định khoản của open-ketoan.

## Dựng trên những gì đã chạy

Excel to Anything chỉ là lớp đầu vào. Không dựng thêm framework, sổ cái, CRM hay BusinessSpec thứ hai.

- **[Clone Everything](https://github.com/hoanganh8389/clone-everything)**: tài liệu nghiệp vụ → BusinessSpec (chín hợp đồng) → kiểm thử nghiệm thu → ứng dụng.
- **OpenSilk kit**: [agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit), [crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit), [accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit), [erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit).
- **Công cụ bảng tính của cộng đồng**: xem xét 24 dự án, chạy thật 9 dự án trên cùng bộ workbook tổng hợp ([kết quả](docs/research/poc-results.md)). Đề xuất: [Formualizer](https://github.com/PSU3D0/formualizer) để tính lại và truy vết công thức, [SheetJS CE](https://docs.sheetjs.com/) để đọc ô, [IronCalc](https://github.com/ironcalc/IronCalc) làm phép kiểm thứ hai; luật kiểm toán học từ [spreadsheet-auditor](https://github.com/petehottelet/spreadsheet-auditor) và [LinExcel](https://github.com/auspect/linexcel).

## Lộ trình

| Giai đoạn | Sản phẩm | Trạng thái |
| --- | --- | --- |
| P0 | Nghiên cứu, ma trận tái sử dụng, rà giấy phép, PoC trên workbook tổng hợp, ADR | PoC xong, ADR chờ duyệt ([kết quả](docs/research/poc-results.md)) |
| P1 | `inspect` / `profile`: hồ sơ workbook chỉ đọc | **xong** ([ghi chép](docs/phases/P1-inspect.md)) |
| P2 | `extract`: tính lại, truy vết, kiểm toán, gói bằng chứng và ngữ cảnh | **xong** ([ghi chép](docs/phases/P2-evidence.md)) |
| P3 | `draft` / `check` / `spec`: tài liệu nghiệp vụ, câu hỏi, cổng kiểm, cầu nối Clone Everything | **xong** ([ghi chép](docs/phases/P3-handoff.md)) |
| P4 | Lát dọc đầu tiên: workbook báo giá → [ứng dụng chạy thật trên agent-kit](examples/quotation/app/) | **xong** ([ghi chép](docs/phases/P4-first-app.md)) |
| P5 | `migrate` / `verify`: nhập theo giai đoạn có đối soát, chạy lại không trùng, cổng đối chiếu kết quả | **xong** ([ghi chép](docs/phases/P5-migrate-verify.md)) |
| P6 | Tuyến CRM, kho, bán hàng → kế toán | đang làm: một workbook → nhiều app ([P6a](docs/phases/P6a-routing.md)) và bán hàng ghi vào sổ cái open-ketoan thật ([P6b](docs/phases/P6b-ledger.md), [ví dụ](examples/shop/ledger/)) xong; CRM: định danh và trùng khách xong, ghi khách vào open-cake **đang bị chặn** ([P6c](docs/phases/P6c-crm.md)) |
| P7 | Kiểm cài trên máy sạch, benchmark các bước tất định, phát hành 0.2.0 | **xong** ([ghi chép](docs/phases/P7-distribution.md)); npm publish và benchmark agent mười workbook: chưa |

Kế hoạch đầy đủ: [docs/implementation-brief.md](docs/implementation-brief.md).

## Benchmark

Chưa đo. Kế hoạch và luật công bố số liệu ở [BENCHMARKS.md](BENCHMARKS.md).

## Vì sao cách này hiệu quả

<!-- opensilk:value:start -->
> **Đừng đốt token AI để xây lại cùng một hạ tầng doanh nghiệp.**
>
> Mỗi lần vibe-code một ứng dụng doanh nghiệp, AI lại dựng lại dữ liệu gốc, luồng chứng từ, phân quyền, cấu trúc cơ sở dữ liệu và tích hợp. Nếu phần lớn nền móng đó đã có sẵn thì sao?
>
> - Bắt đầu với 90% đã hoàn tất. Xây dựng với Dual Trust.
> - AI không cần xây lại nền móng. Con người không cần trở thành chuyên gia kỹ thuật. Cả hai tập trung vào nghiệp vụ.
> - Làm chủ mã nguồn và dữ liệu.
>
> <sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo. Bằng chứng: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

<!-- opensilk:scoreboard:start -->
## Tầm nhìn và bảng chỉ số cho ứng dụng doanh nghiệp do AI xây dựng

**Tầm nhìn:** Bất kỳ ai cũng có thể dùng AI để tự xây dựng và sở hữu phần mềm tin cậy.

**Sứ mệnh:** Dân chủ hoá quyền làm chủ công nghệ, dữ liệu và nghiệp vụ, để con người và AI xây, dùng, thay thế và nâng cấp ứng dụng độc lập như một hệ thống xuyên suốt, tin cậy, tự chủ.

**North Star:** Thời gian và chi phí để biến một ý định nghiệp vụ thành kết quả đúng, an toàn, kiểm chứng được và duy trì được, không phải số dòng code sinh ra.

| Chỉ số North Star | Mục tiêu D90 | Mục tiêu D365 |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>Đây là mục tiêu R&D, chưa phải kết quả đo; baseline đang được đo. Trạng thái sống, bằng chứng và cả 59 chỉ số: [Bảng chỉ số áp dụng OpenSilk](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.vi.md) · chiến lược: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

<!-- opensilk:ecosystem:start -->
## Hệ sinh thái OpenSilk

| Repo | Vai trò |
| --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Danh mục Agent Skills và plugin marketplace cho Claude Code |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Bằng chứng: benchmark token và chi phí tái lập được |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Phân phối: tuyên bố giá trị, từ khoá, audit SEO |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Bắt đầu ở đây: skill + lõi ghim + công cụ `plan/fetch/verify` |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: bán hàng, mua hàng, kho, kế toán, khách hàng |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Phần mềm kế toán, hoặc ghi sổ mọi ứng dụng vào sổ cái thật |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: một contact_id xuyên kênh, hộp thư |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | Một tài liệu nghiệp vụ → một ứng dụng trong 10 phút |
| **excel-to-anything** (repo này) | Một file Excel → một ứng dụng chạy được |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | Ứng dụng bạn đã làm cùng AI → bằng chứng sẵn sàng đưa vào sử dụng |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Lõi `@bizcity/*`: dữ liệu gốc, chứng từ, đồng bộ |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Lõi kế toán (Việt Nam, sổ kép) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Khung khách hàng (CRM web) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | POS bán lẻ cho chuỗi cửa hàng (P0: thiết kế, chưa có mã) |

_Bớt xây hạ tầng. Xây thêm nghiệp vụ. Làm chủ mã nguồn. Làm chủ dữ liệu._
<!-- opensilk:ecosystem:end -->

## Giấy phép

MIT cho repo này. Ứng dụng bạn dựng còn gồm thành phần OpenSilk theo giấy phép riêng của chúng; kiểm tra trước khi phân phối. Xem [LICENSE](LICENSE).

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Bắt đầu với 90% đã hoàn tất.**

Một tài liệu nghiệp vụ. Một ứng dụng. 10 phút.

Không cần xây dựng mọi thứ từ đầu. Chỉ cần tập trung vào nghiệp vụ đặc thù của bạn.

Phát triển nhanh. Tin cậy. Kết nối xuyên suốt.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk trên GitHub](https://github.com/hoanganh8389/open-silk) · [Báo lỗi](https://github.com/hoanganh8389/excel-to-anything/issues) — Được xây dựng công khai bởi nhóm OpenSilk.

<sub>Con số 90% là mục tiêu thiết kế, chưa phải kết quả đo.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
