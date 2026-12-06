import { Injectable, Logger, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";

export interface SendMailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface PasswordResetMailInput {
  to: string;
  fullName: string;
  rawToken: string;
  locale?: "vi" | "en";
  expiresMinutes?: number;
}

export interface OAuthLinkVerificationMailInput {
  to: string;
  fullName: string;
  provider: "GOOGLE" | "MICROSOFT";
  rawEmailToken: string;
  locale?: "vi" | "en";
  expiresMinutes?: number;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Shared transactional SMTP service (ADR-003 §2.4, Spec 021 & Spec 025).
 * Never logs raw security tokens or credentials.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(@Optional() private readonly config?: ConfigService) {}

  private readEnv(key: string, fallback = ""): string {
    const fromEnv = process.env[key];
    if (fromEnv !== undefined && String(fromEnv).trim() !== "") {
      return String(fromEnv).trim();
    }
    const fromConfig = this.config?.get<string | number | boolean>(key);
    if (fromConfig !== undefined && String(fromConfig).trim() !== "") {
      return String(fromConfig).trim();
    }
    return fallback;
  }

  getFrontendUrl(): string {
    return this.readEnv("FRONTEND_URL", "http://localhost:5173").replace(/\/+$/, "");
  }

  private createTransporter() {
    const host = this.readEnv("SMTP_HOST", "localhost");
    const portRaw = Number(this.readEnv("SMTP_PORT", "1025"));
    const port = Number.isInteger(portRaw) && portRaw > 0 ? portRaw : 1025;
    const secureRaw = this.readEnv("SMTP_SECURE", "false").toLowerCase();
    const secure = secureRaw === "true" || secureRaw === "1" || port === 465;
    const user = this.readEnv("SMTP_USER", "");
    const pass = this.readEnv("SMTP_PASS", "");

    return nodemailer.createTransport({
      host,
      port,
      secure,
      ...(user ? { auth: { user, pass } } : {}),
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }

  async sendMail(input: SendMailInput): Promise<{ messageId: string }> {
    const from = this.readEnv("MAIL_FROM", "EduBranch AI <no-reply@edubranch.local>");
    const transporter = this.createTransporter();
    try {
      const info = await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });
      this.logger.log(`Transactional email dispatched (messageId=${info.messageId})`);
      return { messageId: info.messageId };
    } finally {
      if (typeof transporter.close === "function") {
        transporter.close();
      }
    }
  }

  async sendPasswordResetEmail(
    input: PasswordResetMailInput,
  ): Promise<{ resetUrl: string; messageId: string }> {
    const locale = input.locale === "en" ? "en" : "vi";
    const expiresMinutes = input.expiresMinutes ?? 30;
    const resetUrl = `${this.getFrontendUrl()}/reset-password?token=${encodeURIComponent(input.rawToken)}`;
    const safeName = escapeHtml(input.fullName || input.to);
    const safeUrl = escapeHtml(resetUrl);

    const subject =
      locale === "en"
        ? "[EduBranch AI] Reset your password"
        : "[EduBranch AI] Đặt lại mật khẩu tài khoản của bạn";

    const text =
      locale === "en"
        ? `Hello ${input.fullName},\n\nWe received a request to reset your EduBranch AI password.\nOpen this one-time link within ${expiresMinutes} minutes:\n${resetUrl}\n\nIf you did not request this change, you can safely ignore this email.`
        : `Xin chào ${input.fullName},\n\nHệ thống EduBranch AI nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn.\nVui lòng mở liên kết một lần dưới đây trong vòng ${expiresMinutes} phút:\n${resetUrl}\n\nNếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.`;

    const html =
      locale === "en"
        ? `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#202124;line-height:1.6">` +
          `<h2 style="color:#2A4E7F;margin-bottom:12px">Reset your EduBranch AI password</h2>` +
          `<p>Hello <strong>${safeName}</strong>,</p>` +
          `<p>Use the one-time link below within <strong>${expiresMinutes} minutes</strong> to set a new password:</p>` +
          `<p style="margin:20px 0"><a href="${safeUrl}" style="background:#2A4E7F;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Set a new password</a></p>` +
          `<p style="font-size:12px;color:#696A70;word-break:break-all">${safeUrl}</p>` +
          `<p style="font-size:12px;color:#696A70">If you did not request a password reset, you can safely ignore this message.</p>` +
          `</div>`
        : `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#202124;line-height:1.6">` +
          `<h2 style="color:#2A4E7F;margin-bottom:12px">Đặt lại mật khẩu EduBranch AI</h2>` +
          `<p>Xin chào <strong>${safeName}</strong>,</p>` +
          `<p>Vui lòng nhấn vào liên kết một lần dưới đây trong vòng <strong>${expiresMinutes} phút</strong> để thiết lập mật khẩu mới:</p>` +
          `<p style="margin:20px 0"><a href="${safeUrl}" style="background:#2A4E7F;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Đặt lại mật khẩu</a></p>` +
          `<p style="font-size:12px;color:#696A70;word-break:break-all">${safeUrl}</p>` +
          `<p style="font-size:12px;color:#696A70">Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bỏ qua thư này.</p>` +
          `</div>`;

    const { messageId } = await this.sendMail({ to: input.to, subject, text, html });
    return { resetUrl, messageId };
  }

  async sendOAuthLinkVerificationEmail(
    input: OAuthLinkVerificationMailInput,
  ): Promise<{ verifyUrl: string; messageId: string }> {
    const locale = input.locale === "en" ? "en" : "vi";
    const expiresMinutes = input.expiresMinutes ?? 15;
    const providerLabel = input.provider === "GOOGLE" ? "Google" : "Microsoft";
    const verifyUrl = `${this.getFrontendUrl()}/auth/oauth/callback?linkToken=${encodeURIComponent(
      input.rawEmailToken,
    )}&provider=${input.provider.toLowerCase()}`;
    const safeName = escapeHtml(input.fullName || input.to);
    const safeUrl = escapeHtml(verifyUrl);

    const subject =
      locale === "en"
        ? `[EduBranch AI] Confirm linking your ${providerLabel} account`
        : `[EduBranch AI] Xác nhận liên kết tài khoản ${providerLabel}`;

    const text =
      locale === "en"
        ? `Hello ${input.fullName},\n\nSomeone signed in with ${providerLabel} using your EduBranch AI email address.\nTo confirm that you own this account and link ${providerLabel}, open this one-time link within ${expiresMinutes} minutes:\n${verifyUrl}\n\nIf this was not you, do not click the link.`
        : `Xin chào ${input.fullName},\n\nCó yêu cầu đăng nhập bằng ${providerLabel} trùng với địa chỉ email tài khoản EduBranch AI của bạn.\nĐể xác nhận quyền sở hữu và liên kết ${providerLabel}, vui lòng mở liên kết một lần dưới đây trong vòng ${expiresMinutes} phút:\n${verifyUrl}\n\nNếu không phải bạn thực hiện, tuyệt đối không nhấn vào liên kết này.`;

    const html =
      locale === "en"
        ? `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#202124;line-height:1.6">` +
          `<h2 style="color:#2A4E7F;margin-bottom:12px">Confirm ${providerLabel} account link</h2>` +
          `<p>Hello <strong>${safeName}</strong>,</p>` +
          `<p>Open the one-time link below within <strong>${expiresMinutes} minutes</strong> to confirm ownership and link ${providerLabel} to your EduBranch AI account:</p>` +
          `<p style="margin:20px 0"><a href="${safeUrl}" style="background:#2A4E7F;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Confirm ${providerLabel} link</a></p>` +
          `<p style="font-size:12px;color:#696A70;word-break:break-all">${safeUrl}</p>` +
          `</div>`
        : `<div style="font-family:Inter,Arial,sans-serif;max-width:560px;color:#202124;line-height:1.6">` +
          `<h2 style="color:#2A4E7F;margin-bottom:12px">Xác nhận liên kết tài khoản ${providerLabel}</h2>` +
          `<p>Xin chào <strong>${safeName}</strong>,</p>` +
          `<p>Nhấn vào liên kết một lần dưới đây trong vòng <strong>${expiresMinutes} phút</strong> để xác nhận quyền sở hữu và liên kết ${providerLabel} với tài khoản EduBranch AI của bạn:</p>` +
          `<p style="margin:20px 0"><a href="${safeUrl}" style="background:#2A4E7F;color:#ffffff;padding:10px 18px;border-radius:8px;text-decoration:none;display:inline-block">Xác nhận liên kết ${providerLabel}</a></p>` +
          `<p style="font-size:12px;color:#696A70;word-break:break-all">${safeUrl}</p>` +
          `</div>`;

    const { messageId } = await this.sendMail({ to: input.to, subject, text, html });
    return { verifyUrl, messageId };
  }
}
