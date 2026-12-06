# EDUBRANCH AI — 10. CENTRALIZED CLOUD & PILOT CONFIGURATION GUIDE

> - **Document Class**: `[MASTER EXECUTION — CLOUD & PILOT CREDENTIALS CHECKLIST]`
> - **Quy tắc Bảo mật Tuyệt đối (`Directive §6 & §7`)**:
>   - **Tuyệt đối không gửi hoặc ghi secrets/API keys vào GitHub, Jira, tài liệu repo hay evidence công khai.** Chỉ điền trực tiếp vào tệp `.env` cục bộ trên máy chủ/worktree (đã được chặn bởi `.gitignore` và `.githooks/pre-commit`).
>   - Không bao giờ ghi nhận `Local OIDC`, `HTTP Wire Mock` hay `Mailpit` thành `Cloud Live PASS`.
>   - Không tự ý đăng ký dịch vụ trả phí hoặc phát sinh chi phí hosting khi chưa có sự cho phép của Product Owner.

---

## 1. Danh mục Cấu hình Cloud Tối thiểu Cần PO Cung cấp (Khi Sẵn sàng Kiểm thử Cloud Live)

| # | Dịch vụ Cloud | Biến môi trường trong `.env` (Điền cục bộ, không commit) | Cấu hình Callback / Endpoint Cần Khai báo Trên Console | Trạng thái Hiện tại |
|---:|---|---|---|---|
| **1** | **OpenAI Fallback (`Spec 020`)** | `OPENAI_API_KEY=sk-...` *(khóa OpenAI thật có quyền gọi `gpt-4o-mini` & `text-embedding-3-small`)* | Không cần callback URL. Hệ thống đã cấu hình sẵn `dimensions=768` và cô lập không gian vector theo `embedding_model`. | `BLOCKED_ON_CLOUD_CREDENTIAL` *(Nhánh chính Google Gemini 3.5 Flash đang chạy Live 100%)* |
| **2** | **Google OAuth 2.0 (`Spec 021` — `#4`)** | `GOOGLE_CLIENT_ID=...apps.googleusercontent.com`<br>`GOOGLE_CLIENT_SECRET=...`<br>`GOOGLE_REDIRECT_URI=http://localhost:5173/auth/oauth/callback` *(hoặc HTTPS domain của Pilot)* | Trên **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client IDs (Web application)**:<br>• *Authorized JavaScript origins*: `http://localhost:5173` (và `https://<pilot-domain>`)<br>• *Authorized redirect URIs*: `http://localhost:5173/auth/oauth/callback` (và `https://<pilot-domain>/auth/oauth/callback`) | `BLOCKED_ON_CLOUD_CREDENTIAL` *(Đã xác minh luồng OIDC/JWKS + chống chiếm đoạt `A4` cục bộ)* |
| **3** | **Microsoft Entra ID OIDC (`Spec 021` — `#5`)** | `MICROSOFT_CLIENT_ID=...`<br>`MICROSOFT_CLIENT_SECRET=...`<br>`MICROSOFT_TENANT_ID=common`<br>`MICROSOFT_REDIRECT_URI=http://localhost:5173/auth/oauth/callback` | Trên **Microsoft Entra Admin Center → App registrations**:<br>• *Supported account types*: Multitenant + personal Microsoft accounts (`common`)<br>• *Web Redirect URI*: `http://localhost:5173/auth/oauth/callback` (và `https://<pilot-domain>/auth/oauth/callback`) | `BLOCKED_ON_CLOUD_CREDENTIAL` *(Đã xác minh luồng OIDC `common` + `A4` cục bộ)* |
| **4** | **SMTP Gửi Email Thật (`Spec 021 & 025` — `#6, #9`)** | `SMTP_HOST=smtp.gmail.com` *(hoặc Resend/Brevo/SES SMTP)*<br>`SMTP_PORT=465`<br>`SMTP_SECURE=true`<br>`SMTP_USER=...`<br>`SMTP_PASS=...` *(App Password 16 ký tự nếu dùng Gmail)*<br>`MAIL_FROM="EduBranch AI <...>"` | Không cần callback; chỉ cần tài khoản SMTP hợp lệ cho môi trường Pilot để gửi thư Quên mật khẩu (`30` phút) và Nhắc hạn (`24H` / `2H`). | Cục bộ đang chạy thật qua **Mailpit** (`:51025`/`:58025`); chỉ cần điền khi đưa lên Pilot Online. |
| **5** | **Figma MCP (`Q7` — `Spec 026`)** | Đăng nhập lại trực tiếp trong **Antigravity Plugins Manager → Figma** (không qua `.env`). | Quyền đọc tệp thiết kế chuẩn `6CtSgJPKo4jCIbB7WwCaWw` (và quyền ghi nếu PO yêu cầu cập nhật trực tiếp lên Figma Cloud). | `BLOCKED_ON_FIGMA_AUTH` *(Không chặn code Typography/Responsive của `Spec 026`)* |

---

## 2. Phương án Chuẩn bị Hạ tầng Pilot Online Miễn phí / Chi phí `0đ` Trước Ngày Bảo vệ `15/12/2026`

Để Mentor và hội đồng truy cập qua URL HTTPS thật mà **không phát sinh chi phí trả phí ngoài ý muốn**, PO có thể chọn 1 trong 2 phương án khi bước vào `Giai đoạn 7 (Pilot Deployment)`:

1. **Phương án P1 (Khuyến nghị nếu nhóm có sẵn VPS sinh viên / GitHub Student Pack / máy chủ trường hoặc máy trạm bật liên tục)**:
   - Chạy nguyên khối `docker compose -f docker-compose.yml up -d --build` (đủ 6 dịch vụ `Frontend`, `Backend`, `AI Service`, `PostgreSQL 16 + pgvector`, `Redis 7`, `MinIO`) kết hợp **Cloudflare Tunnel (`cloudflared`)** hoặc **Caddy Reverse Proxy (Let's Encrypt HTTPS tự động)** gắn vào tên miền phụ của nhóm → HTTPS chuẩn, `0` cổng nội bộ `ai-service`/`postgres` lộ ra Internet, dữ liệu đồng nhất 100% với môi trường bảo vệ.
2. **Phương án P2 (Cloud PaaS miễn phí / tín dụng sinh viên có sẵn)**:
   - Triển khai trên hạ tầng Cloud mà PO đã có sẵn tài khoản miễn phí/tín dụng học thuật (chỉ thực hiện sau khi PO chỉ định rõ nền tảng và xác nhận không phát sinh phí).
