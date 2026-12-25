# Contract: course access và QA runners

[DỮ-KIỆN] Nguồn OPD-001→A, CourseController/service hiện hành, d0ab9ff, spec011 INV-01; contract shape không đổi, chỉ sửa authorization predicate theo G0.

| Actor/request | Expected |
|---|---|
| Student unenrolled GET `/api/v1/courses/:courseId` có thật dù có published case | 403 |
| Student enrolled GET course | 200 safe projection, có semester và section_code (nullable) cùng lecturer_name, không có lecturer_id hoặc thông tin mã mời |
| Course không tồn tại | 404 giữ contract hiện hành |
| Lecturer owner / foreign, Admin | owner200 / foreign403; Admin200 theo quyền hiện hành |
| Student unenrolled GET course cases | 403 |
| Student unenrolled direct GET `/api/v1/cases/:id` PUBLISHED | 200; không enroll ngầm |
| Student direct DRAFT case | 403 INV-01 |

## Test runner contract đề xuất

[ĐỀ-XUẤT; FR-003/004] Runner nhận explicit BaseUrl và run fixture target/manifest (tham số implementation thiết kế trong tasks), reject target không isolated trước mutation. Runtime token chỉ memory; JSON raw parse trước khi sanitized evidence copy; token/password/header không ra artifact. HTTP error/shape/content sai → failed assertion và process exit nonzero; infra absent không PASS. Cleanup exactIDs chỉ created-by-run; restore snapshot state trong finally; không wildcard namespace/delete demo. Negative runner test cố ý sai oracle phải fail, không thay product assertions để làm xanh.

[ĐỀ-XUẤT; FR-005/006/007] Historical API/load results giữ nguyên; recovery evidence ghi runId/date/SHA/commands/exit/limits riêng. Không UI PASS thiếu ảnh, no expiry proof từ disabled code, no live-AI/cost proof từ workload0calls.
