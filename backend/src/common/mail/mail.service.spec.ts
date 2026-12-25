import * as nodemailer from "nodemailer";
import { ConfigService } from "@nestjs/config";
import { MailService } from "./mail.service";

jest.mock("nodemailer");

describe("MailService (ADR-003 §2.4 / Spec 021)", () => {
  const sendMailMock = jest.fn();
  const closeMock = jest.fn();
  const createTransportMock = nodemailer.createTransport as jest.Mock;
  const savedEnv = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...savedEnv };
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.FRONTEND_URL;
    sendMailMock.mockResolvedValue({ messageId: "<msg-001@edubranch.local>" });
    createTransportMock.mockReturnValue({
      sendMail: sendMailMock,
      close: closeMock,
    });
  });

  afterAll(() => {
    process.env = savedEnv;
  });

  it("dispatches password reset email with encoded token URL and closes transporter without logging raw token", async () => {
    const config = new ConfigService({
      SMTP_HOST: "mailpit",
      SMTP_PORT: "1025",
      FRONTEND_URL: "http://localhost:5173/",
    });
    const service = new MailService(config);
    const logSpy = jest.spyOn((service as any).logger, "log");

    const res = await service.sendPasswordResetEmail({
      to: "student@vku.udn.vn",
      fullName: "Nguyễn <An>",
      rawToken: "secret-reset-token-abc123",
      locale: "vi",
    });

    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({ host: "mailpit", port: 1025, secure: false }),
    );
    expect(res.resetUrl).toBe("http://localhost:5173/reset-password?token=secret-reset-token-abc123");
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "student@vku.udn.vn",
        subject: expect.stringContaining("Đặt lại mật khẩu"),
        html: expect.stringContaining("Nguyễn &lt;An&gt;"),
      }),
    );
    expect(closeMock).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(logSpy.mock.calls)).not.toContain("secret-reset-token-abc123");
  });

  it("dispatches English OAuth link verification email with SMTP auth when configured", async () => {
    process.env.SMTP_HOST = "smtp.uni.edu";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_USER = "mailer";
    process.env.SMTP_PASS = "smtp-pass";
    process.env.FRONTEND_URL = "https://edubranch.example.edu";

    const service = new MailService();
    const res = await service.sendOAuthLinkVerificationEmail({
      to: "lecturer@uni.edu",
      fullName: "Dr. Tran",
      provider: "MICROSOFT",
      rawEmailToken: "link-token-xyz",
      locale: "en",
    });

    expect(createTransportMock).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.uni.edu",
        port: 587,
        auth: { user: "mailer", pass: "smtp-pass" },
      }),
    );
    expect(res.verifyUrl).toBe(
      "https://edubranch.example.edu/auth/oauth/callback?linkToken=link-token-xyz&provider=microsoft",
    );
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "lecturer@uni.edu",
        subject: "[EduBranch AI] Confirm linking your Microsoft account",
      }),
    );
  });
});
