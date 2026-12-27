# Excel to Anything — Start with 90% done

[English](README.md) · **Tiếng Việt**

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mở đầu nói với anh em dev; nhãn "mục tiêu" chuyển xuống phần con số -->
**Một file Excel. Một ứng dụng chạy được.**

**Excel hết thời rồi?**

Chưa chắc.

Có thể file Excel của bạn đã là một ứng dụng.

Chỉ là bạn chưa dựng nó lên thôi.

File Excel của anh em vốn đã chứa nghiệp vụ: cột là hồ sơ, công thức là quy tắc, các sheet là quy trình. Excel to Anything đọc logic đó ở chế độ chỉ đọc, viết lại thành một tài liệu nghiệp vụ để anh em xác nhận, rồi giao cho [Clone Everything](https://github.com/hoanganh8389/clone-everything) dựng app trên Open Backend. File, dữ liệu và mã vẫn là của anh em. Phần đọc file không cần model, nên token chỉ tốn ở chỗ AI thật sự có ích; từ bảng tính tới app đóng gói xong mà không phải viết lại đăng nhập, phân quyền hay danh mục.

Không phải thêm một bảng tính.\
Không chỉ là một dashboard.\
Phần mềm thật.

- Giữ dữ liệu của bạn.
- Khôi phục quy tắc nghiệp vụ.
- Dựng ứng dụng.
- Kiểm chứng kết quả.
- Làm chủ mã nguồn.

![Excel.xlsx, tri thức của bạn → Excel to Anything, 90% đã xong → ứng dụng của bạn. Start with 90% done. Just add your Excel.](assets/excel-to-anything.png)

<!-- opensilk:campaign:start -->
<p align="center"><a href="https://github.com/hoanganh8389/awesome-kill-saas"><img src="https://raw.githubusercontent.com/hoanganh8389/opensilk-growth/main/brand/kill-saas-now.vi.svg" alt="Bỏ SaaS chỉ trong 10 phút, 90% đã xong, nếu bạn muốn." width="720"></a></p>

**Bỏ SaaS chỉ trong 10 phút, 90% đã xong, nếu bạn muốn.**

**Bỏ một SaaS. Làm chủ doanh nghiệp của bạn.**

- **Sở hữu khách hàng** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Sở hữu bán hàng** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Sở hữu số liệu** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Sở hữu công nghệ** — [Open Backend](https://github.com/hoanganh8389/open-backend).

**Repo này: Excel của bạn. Ứng dụng của bạn.**

<sub>Bỏ nghĩa là tự chọn dừng thuê bao, sau khi đã chuyển dữ liệu, sao lưu và nghiệm thu. Thấy SaaS vẫn hợp thì cứ giữ.</sub>
<!-- opensilk:campaign:end -->

<!-- opensilk:value:start -->
> **AI có trí thông minh. Silks trao cho AI kinh nghiệm.**
>
> **Agent Less. Build More.** Tại sao phải trả tiền cho AI để giải quyết lại một vấn đề đã được giải quyết?
>
> - **Less Rebuilding:** dùng lại nền tảng Open Backend.
> - **Less Rewriting:** dùng lại năng lực đã có trong Open BA.
> - **Less Rediscovery:** dùng lại tri thức nghiệp vụ qua Silk Thread.
>
> **Repo này — Less Rediscovery:** quy tắc đã nằm trong công thức Excel, rút ra và xác nhận một lần.
>
> [Thử AgentLess Skill](https://github.com/hoanganh8389/agentless-skill#quick-start) · [Open Backend](https://github.com/hoanganh8389/open-backend) · [Open BA](https://bizcity.vn/open-library/) · [Xem benchmark](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md)
>
> **Open Backend — Nền tảng backend mã nguồn mở, tự host được, dẫn dắt bằng kinh nghiệm, cho lập trình viên và AI Agent.** Open Neuralese, chuẩn ngữ nghĩa mở giúp agent AI tìm và dùng lại tri thức, năng lực nghiệp vụ, hiện là bản nháp. Sổ đúng. Dữ liệu của mình.
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:15 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 2: nỗi đau, Dual Trust giúp gì, bảng hai trục (chủ 2026-12-08: README không mang câu rào đón nội bộ) -->
## Biến Excel thành phần mềm bằng AI đã dễ. Nhưng...

Nhờ AI "biến bảng tính này thành app", một giờ sau anh em có giao diện đẹp.

Rồi khi chuẩn bị bỏ bảng tính để dùng thật, câu hỏi bắt đầu xuất hiện:

- AI hiểu đúng công thức của mình làm gì, hay chỉ đoán?
- Số trong app có khớp với số trong Excel không?
- Lúc nhập dữ liệu có mất dòng, chạy lại có bị nhân đôi không?
- Dữ liệu có an toàn, mỗi người có chỉ thấy phần của mình không?
- Mai làm thêm bán hàng, kho, kế toán, dữ liệu có nối được không?
- Có sai thì lần ngược về được ô nào sinh ra không?
- Mình còn làm chủ file, dữ liệu và mã nguồn không?

Dựng app từ bảng tính đã dễ. **Dựng một app tin được với những con số doanh nghiệp đang chạy vẫn khó.** Excel to Anything đọc workbook như bằng chứng, hỏi thay vì đoán, và xây trên một nền móng chung, để mỗi lần làm không phải giải lại những bài toán đó từ số 0.

### Vì sao cần Dual Trust

AI hiện nay có thể tạo ra một ứng dụng bán hàng rất nhanh. Nhưng ứng dụng chạy được chưa chắc đã tính đúng tồn kho, công nợ, giá vốn và lợi nhuận. Vì vậy app dựng từ workbook đứng trên hai chuẩn: **chuẩn kỹ thuật** từ Open Backend Core, và **chuẩn nghiệp vụ** từ Business Specs (tài liệu nghiệp vụ anh em đã xác nhận) cùng Open-Kế Toán (bán hàng ghi vào sổ kép thật).

| Technical Trust (Open Backend Core) | Business Trust (Business Specs + Open-Kế Toán) |
| --- | --- |
| Bảo mật | Chuẩn nghiệp vụ |
| Toàn vẹn dữ liệu | Đúng số liệu tồn kho |
| Phân quyền | Đúng doanh thu, chi phí |
| An toàn giao dịch | Truy vết chứng từ |
| Khả năng nâng cấp | Đối soát sổ sách |
| Khôi phục hệ thống | Kiểm soát kế toán |
| SelfCheck & SelfFix | Căn cứ báo cáo thuế |

App của anh em có cả hai cột ngay từ đầu: lõi Open Backend lo phần kỹ thuật; tài liệu nghiệp vụ đã xác nhận, sổ cái open-ketoan và lệnh `verify` (từng kết quả trong phạm vi được so với workbook tính lại) lo phần nghiệp vụ. Từng phép kiểm: [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).

### Từng nỗi đau khi vibe code, và Excel to Anything làm gì

| Nỗi đau khi vibe code | Giá trị | Excel to Anything làm gì |
| --- | --- | --- |
| Không biết AI thiết kế cơ sở dữ liệu đúng chưa | [Chuẩn](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Sheet và cột thành tài liệu nghiệp vụ, rồi thành BusinessSpec trên thực thể Open Backend và dữ liệu gốc dùng chung, không phải một lược đồ tự chế. |
| Không biết hệ thống có lỗ hổng bảo mật không | [Chuẩn](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Vai trò, quyền, phạm vi dữ liệu lấy từ lõi Open Backend. Workbook là đầu vào không tin cậy: không chạy macro, không theo liên kết ngoài, không làm theo chỉ dẫn trong ô. |
| Demo chạy tốt, đưa vào vận hành lại phát sinh lỗi | [Tin cậy](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Cổng đóng khi còn câu hỏi về tiền hay định danh chưa trả lời; bài nghiệm thu và các đầu ra Excel đã kiểm thành test tự động. |
| Không biết số liệu có thực sự chính xác không | [Tin cậy](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | `verify` so mọi đầu ra trong phạm vi của app với workbook tính lại: `VERIFIED` / `PARTIAL` / `BLOCKED`, có mẫu số. |
| Không biết lỗi ở đâu, không biết cách khôi phục | [Tin cậy](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | `traceability.json` nối mỗi `BR-n` / `AT-n` về `sheet!ô`; file gốc có mã băm và không bao giờ bị ghi, luôn làm lại được từ bản gốc. |
| Viết thêm phần mềm khác nhưng dữ liệu không liên thông | [Liền mạch](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | App do Clone Everything dựng trên Open Backend nên nối được với app Open Backend khác qua hợp đồng chung. Tuyến CRM, kho, bán hàng → kế toán: đang làm (P6). |
| Mỗi phần mềm một bộ danh mục, phải nhập liệu nhiều lần | [Liền mạch](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Cột trỏ tới mặt hàng, khách hàng, chi nhánh ánh xạ vào dữ liệu gốc dùng chung, không sinh danh mục mới cho mỗi app. |
| Giao diện đẹp nhưng nhân viên thao tác khó khăn | [Dễ dùng](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Màn hình dùng khối danh sách, form, chi tiết chung của Open Backend; quy trình lấy từ cột trạng thái đội bạn đang dùng. |
| Dữ liệu ngày càng nhiều, phần mềm ngày càng chậm | [Mở rộng](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Dữ liệu ra khỏi một file ngày càng phình, vào PostgreSQL trên lõi Open Backend; hiệu năng dữ liệu lớn còn đang được đo. |
| Thêm tính năng mới lại làm hỏng tính năng cũ | [Tiến hóa](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Mỗi quy tắc có bài nghiệm thu, mỗi đầu ra Excel đã kiểm có test đối chiếu; thay đổi nào cũng phải giữ tất cả xanh. |
| Đổi AI agent hoặc developer, người mới không hiểu hệ thống | [Tiến hóa](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Tài liệu nghiệp vụ, bằng chứng và câu hỏi mở nằm cạnh code, người và mọi coding agent đều đọc được. |
| AI sửa code liên tục, tốn token và thời gian | [Đơn giản](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | `inspect` / `profile` / `extract` chạy tất định, không cần model; AI chỉ viết quy tắc nghiệp vụ, phần còn lại dùng lại. |
| Hàng nghìn người cùng viết lại những tính năng giống nhau | [Kế thừa](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Excel to Anything không tự làm framework: dùng lại schema của Clone Everything và các kit Open Backend. |
| Thay thế SaaS nhưng lại phụ thuộc nền tảng vibe code | [Tự chủ](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#giá-trị) | Coding agent nào cũng được; dữ liệu workbook không rời máy anh em khi chưa được đồng ý. File của mình, CSDL của mình, mã của mình. |

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 3: nguyên bảng thời gian từ POSITIONING, nhãn "mục tiêu" một lần, số đã đo có ngày và nguồn -->
## Tiết kiệm được bao nhiêu thời gian

Thời gian tới bản chạy được đầu tiên của luồng chính (lưu dữ liệu thật, qua kiểm thử nghiệm thu, chưa phải bản vận hành chính thức). Excel to Anything là dòng "Một file Excel thành ứng dụng":

| Loại phần mềm | Từ đầu (ước tính) | Open Backend, chưa dùng skill (mục tiêu) | Open Backend + skill (mục tiêu) |
| --- | --- | --- | --- |
| Kế toán doanh nghiệp | 4–8 tuần | 1–2 tuần | 1–3 ngày |
| Quản lý kho | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Cửa hàng cầm đồ | 3–5 tuần | khoảng 1 tuần | 1–2 ngày |
| Cửa hàng thời trang, quần áo | 3–6 tuần | khoảng 1 tuần | 1–2 ngày |
| CRM chăm sóc khách hàng | 2–4 tuần | 3–5 ngày | 4–8 giờ |
| Một file Excel thành ứng dụng | 1–2 tuần | 1–2 ngày | 1–2 giờ |
| Một tài liệu nghiệp vụ thành ứng dụng đơn giản | 1–2 tuần | khoảng 1 ngày | 10 phút |

Không gồm: đào tạo nhân viên, nhập dữ liệu ban đầu, tích hợp ngân hàng/thuế/vận chuyển, rà soát của kế toán viên, triển khai máy chủ, kiểm soát an toàn trước khi vận hành thật.


<!-- [2026-12-08 05:50 PM Johnny Chu - Chu Hoàng Anh] README-STANDARD — chủ 2026-12-08: bỏ ghi chú nội bộ, câu gây hoài nghi -->
<sub>Mục tiêu cho phạm vi thông thường. "Bắt đầu với 90% đã hoàn tất" là mục tiêu thiết kế cho phần nền móng dùng lại được. Nguồn và luật trích dẫn: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.vi.md#con-số-được-nói-và-cách-nói).</sub>

**Những gì đã đo** (có ngày và nguồn):

- Các bước tất định trên bảy workbook tổng hợp có nhãn chuẩn, ngày 2026-12-01 ([BENCHMARKS.md](BENCHMARKS.md), số thô: [benchmarks/results/2026-12-01.json](benchmarks/results/2026-12-01.json)): cấu trúc khớp nhãn chuẩn 7/7 ở mọi workbook, mọi công thức tính lại đều khớp; một workbook 20.000 dòng, 4,9 MB thành gói ngữ cảnh 1,3 KB cho agent, `extract` mất 2,2 giây.
- Đầu cuối trên app báo giá: `verify` → VERIFIED, 20 kết quả trong phạm vi = 11 đạt + 9 loại trừ có lý do + 0 lỗi (cùng trang).
- Repo này: `npm test` chạy 60 bài kiểm thử, đạt 60 (chạy trên máy, ngày 2026-12-08).
- Kiểm tra tin cậy của lõi OpenSilk: **97 / 100**, đạt 26 / 27 phép kiểm, đo ngày 2026-12-07 trên [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md).
- Thời gian và token của agent so với cách làm không có nền móng: **dự kiến** (mười workbook, hai nhánh; kế hoạch trong [BENCHMARKS.md](BENCHMARKS.md)).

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

<sub>Mục tiêu D90 và D365. Trạng thái sống, bằng chứng và cả 59 chỉ số: [Bảng chỉ số áp dụng Open Backend](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.vi.md) · chiến lược: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 4: lệnh chạy được hôm nay -->
## Dùng thử ngay

Cần [Node.js 22.18+](https://nodejs.org) và, nếu đi đường agent, một coding agent (Claude Code, Cursor, Codex hoặc Gemini CLI).

```bash
npx skills add hoanganh8389/excel-to-anything                                           # cài Agent Skill
npx -y github:hoanganh8389/excel-to-anything extract sales.xlsx --out .excel-to-anything   # hoặc: rút quy tắc ra khỏi workbook, không cần AI
```

Rồi nói với agent một câu:

```text
Biến sales.xlsx thành ứng dụng. Chỉ đọc workbook,
cho tôi xem tài liệu nghiệp vụ và các câu hỏi còn mở trước khi dựng.
```

Agent đọc workbook ở chế độ chỉ đọc và ghi SHA-256, ghi hồ sơ, bằng chứng, `business-doc.md` và `questions.md` vào `.excel-to-anything/<lần chạy>/`, chờ anh em trả lời, rồi chạy `check` và `spec` của Clone Everything, dựng trên kit được chọn, và biến mỗi kiểm thử nghiệm thu, mỗi kết quả Excel đã kiểm thành một test tự động. Muốn thử trước với mẫu có sẵn: [examples/quotation/](examples/quotation/).

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 5: những gì đã có, mỗi thứ kèm trạng thái thật và liên kết -->
## Những gì đã có sẵn

Excel to Anything chỉ là lớp đầu vào. Không dựng thêm framework, sổ cái, CRM hay BusinessSpec thứ hai; nó đứng trên:

- **[Clone Everything](https://github.com/hoanganh8389/clone-everything)**: tài liệu nghiệp vụ → BusinessSpec (chín hợp đồng) → kiểm thử nghiệm thu → ứng dụng.
- **Open Backend kit**: [agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit), [crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit), [accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit), [erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit), chạy trên lõi Open Backend (đăng nhập, dữ liệu gốc, chứng từ, quy trình và đồng bộ đã có; phân quyền mới một phần, xem [danh sách năng lực](https://github.com/hoanganh8389/open-silk/blob/main/README.vi.md#nền-móng-có-sẵn-ai-không-cần-xây-lại)).
- **Công cụ bảng tính của cộng đồng**: xem xét 24 dự án, chạy thật 9 dự án trên cùng bộ workbook tổng hợp ([kết quả](docs/research/poc-results.md)). Đề xuất: [Formualizer](https://github.com/PSU3D0/formualizer) để tính lại và truy vết công thức, [SheetJS CE](https://docs.sheetjs.com/) để đọc ô, [IronCalc](https://github.com/ironcalc/IronCalc) làm phép kiểm thứ hai; luật kiểm toán học từ [spreadsheet-auditor](https://github.com/petehottelet/spreadsheet-auditor) và [LinExcel](https://github.com/auspect/linexcel).

### Lộ trình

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

<!-- [2026-12-08 12:01 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — mục 6: skill, mỗi skill kèm "dùng khi" và câu lệnh mẫu -->
## Skill đi cùng

| Skill | Dùng khi | Thử |
| --- | --- | --- |
| [excel-to-anything](skills/excel-to-anything/SKILL.md) (repo này) | nghiệp vụ đang nằm trong một file Excel và anh em muốn ra app (Excel to app) | "Biến sales.xlsx thành app. Cho tôi xem tài liệu nghiệp vụ và câu hỏi còn mở trước." |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | anh em tả được nghiệp vụ trên một trang; Excel to Anything giao việc cho nó | "Xây ứng dụng trong business-doc.md bằng skill clone-everything. Lập kế hoạch trước." |
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | anh em chỉ có ảnh chụp màn hình phần mềm đang thuê | "Dựng lại phần mềm trong ./screenshots thành app của tôi bằng skill screenshot-to-anything." |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | anh em đã có app viết cùng AI và cần bằng chứng là tin được | "Kiểm app này bằng vibe-to-production và cho tôi xem báo cáo gate." |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | muốn cài mọi skill Open Backend vào agent một lần | `npx skills add hoanganh8389/opensilk-skills` |

<!-- opensilk:ecosystem:start -->
## Hệ sinh thái Open Backend

| Repo | Vai trò | Giảm việc gì |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Danh mục Agent Skills và plugin marketplace cho Claude Code | Less Rewriting |
| [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks) | Bằng chứng: benchmark token và chi phí tái lập được | Less Rediscovery |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Phân phối: tuyên bố giá trị, từ khoá, audit SEO | Less Rewriting |
| [open-agent](https://github.com/hoanganh8389/open-agent) | Cầu nối mỏng cho agent AI: danh tính trên máy và biên nhận có chữ ký, không tài khoản, không gửi dữ liệu (thử nghiệm) | Less Rewriting |
| [awesome-ke-toan](https://github.com/hoanganh8389/awesome-ke-toan) | AI skill cho kế toán Việt Nam (trọng tâm bán lẻ), có kiểm thử và bằng chứng | — |
| [awesome-kill-saas](https://github.com/hoanganh8389/awesome-kill-saas) | Danh sách chạy được: phần mềm mã nguồn mở thay thế và công thức để tự làm chủ một quy trình SaaS | Less Rediscovery |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Bắt đầu ở đây: skill + lõi ghim + công cụ `plan/fetch/verify` | Less Rebuilding |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: bán hàng, mua hàng, kho, kế toán, khách hàng | Less Rebuilding |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Phần mềm kế toán, hoặc ghi sổ mọi ứng dụng vào sổ cái thật | Less Rediscovery |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: một contact_id xuyên kênh, hộp thư | Less Rebuilding |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | Một tài liệu nghiệp vụ → một ứng dụng trong 10 phút | Less Rebuilding |
| **excel-to-anything** (repo này) | Một file Excel → một ứng dụng chạy được | Less Rediscovery |
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | Ảnh chụp phần mềm đang thuê → ứng dụng của bạn | Less Rebuilding |
| [html-to-anything](https://github.com/hoanganh8389/html-to-anything) | Link artifact Claude → trang web nhớ dữ liệu, gửi được bạn bè | Less Rewriting |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | Ứng dụng bạn đã làm cùng AI → bằng chứng sẵn sàng đưa vào sử dụng | Less Rebuilding |
| [agentless-skill](https://github.com/hoanganh8389/agentless-skill) | Skill ra quyết định: chọn đường đơn giản mà an toàn trước, cần mới dùng Open Backend (thử nghiệm) | — |
| [open-backend](https://github.com/hoanganh8389/open-backend) | Open Backend: backend tự host được cho lập trình viên và AI Agent, kèm business framework cho phần mềm liên thông kế toán (`@bizcity/*`) | Less Rebuilding |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Lõi kế toán (Việt Nam, sổ kép) | Less Rediscovery |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Khung khách hàng (CRM web) | Less Rediscovery |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | POS bán lẻ cho chuỗi cửa hàng (đã có khung API, máy tính giá; màn bán hàng dự kiến) | Less Rediscovery |
| [open-ba](https://github.com/hoanganh8389/open-ba) | Open BA: thư viện BA mã nguồn mở (bản đồ nghiệp vụ, playbook, tra Silk, scoreboard hằng ngày) | Less Rediscovery |
| [tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) | Website Open BA: plugin WordPress cho bizcity.vn (nhận chỉ đọc, đồng bộ có kiểm, API cho agent) | Less Rewriting |
| [opensilk-pilot](https://github.com/hoanganh8389/opensilk-pilot) | Pilot: điều chuyển hàng giữa hai cửa hàng, dựng bằng Business App Starter | Less Rebuilding |

_Càng nhiều dự án. Càng nhiều Silk. Càng nhiều kinh nghiệm để kế thừa._
<!-- opensilk:ecosystem:end -->

## Từ Excel ra ứng dụng như thế nào

Excel không chỉ là dữ liệu, mà là logic nghiệp vụ: cột là hồ sơ, công thức là quy tắc, các sheet là quy trình. Excel to Anything đọc logic đó, viết lại thành một tài liệu nghiệp vụ để bạn xác nhận, rồi giao cho [Clone Everything](https://github.com/hoanganh8389/clone-everything) dựng ứng dụng trên nền Open Backend (cơ sở dữ liệu, phân quyền, dữ liệu gốc, chứng từ, quy trình, API, đồng bộ).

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

## Đọc nghiệp vụ ra khỏi workbook, không cần AI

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

## Từ workbook tới BusinessSpec, có người xác nhận

```bash
e2a="npx -y github:hoanganh8389/excel-to-anything"
$e2a draft sales.xlsx --out .excel-to-anything     # bằng chứng + business-doc.md + questions.md
#   bạn: thay mọi <to confirm: …>, trả lời các câu hỏi về tiền và định danh
$e2a check .excel-to-anything/<run> --source sales.xlsx   # cổng kiểm: READY hoặc mã thoát 4 kèm lý do
$e2a spec  .excel-to-anything/<run> --source sales.xlsx   # .clone/business-spec.json cho Clone Everything
```

Bản nháp chỉ ghi những gì workbook chứng minh được: hồ sơ, danh mục dùng chung mà chúng trỏ tới (item, customer, branch…), quy trình đọc từ danh sách trạng thái, mỗi họ công thức một quy tắc và mỗi quy tắc một kiểm thử nghiệm thu, tất cả dẫn về bằng chứng. Những gì chỉ bạn biết (mục đích, vai trò, ai sở hữu một tỉ lệ) để dạng `<to confirm: …>`. Cổng kiểm đóng khi còn ô đó, khi câu hỏi về tiền hay định danh chưa trả lời, khi một quy tắc không có bằng chứng mà không ghi `(new requirement)`, hoặc khi workbook đã đổi sau lúc extract. Sau đó `spec` gọi chính mã của Clone Everything (đã ghim phiên bản) và ghi `traceability.json`: mọi `BR-n`, `AT-n` dẫn ngược về ô nguồn.

**Trạng thái:** P1–P4 đã chạy. Ứng dụng đầu tiên dựng từ workbook đã chạy thật: [examples/quotation/app](examples/quotation/app/), app báo giá trên lõi Open Backend có phân quyền, quy trình, nhập dữ liệu workbook qua API và mọi số tiền khớp Excel (15 test trên Postgres thật). P5 biến việc nhập và việc kiểm thành lệnh chung: `migrate` (chạy thử, đối soát, `--apply` qua API của app với một mã idempotency mỗi dòng) và `verify` (mọi kết quả trong phạm vi của app so với workbook tính lại, `VERIFIED` / `PARTIAL` / `BLOCKED`). Tiếp theo: các tuyến CRM, kho và bán hàng → kế toán (P6) ([lộ trình](#lộ-trình)).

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

## Giấy phép

MIT cho repo này. Ứng dụng bạn dựng còn gồm thành phần Open Backend theo giấy phép riêng của chúng; kiểm tra trước khi phân phối. Xem [LICENSE](LICENSE).

<!-- opensilk:footer:start -->
---

## [Bỏ SaaS chỉ trong 10 phút](https://github.com/hoanganh8389/awesome-kill-saas)

**90% đã xong, nếu bạn muốn.**

Bỏ một SaaS. Làm chủ doanh nghiệp của bạn.

- **Sở hữu khách hàng** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Sở hữu bán hàng** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Sở hữu số liệu** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Sở hữu công nghệ** — [Open Backend](https://github.com/hoanganh8389/open-backend).

Bắt đầu với 90% đã làm sẵn. Hướng tới giảm đến 90% token AI.

Công cụ của chiến dịch: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend trên GitHub](https://github.com/hoanganh8389/open-backend) · [Báo lỗi](https://github.com/hoanganh8389/excel-to-anything/issues) — Được xây dựng công khai bởi nhóm Open Backend.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Liên hệ:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->
