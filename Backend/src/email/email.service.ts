import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter | null = null;
  private mailFrom = 'Vikas Marketing <contact@avchousehold.com>';

  constructor() {
    this.initTransporter();
  }

  private initTransporter() {
    const host = process.env.SMTP_HOST?.trim();
    const port = Number(process.env.SMTP_PORT) || 465;
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === 'true'
        : port === 465;
    const user = process.env.SMTP_USER?.trim();
    const pass = process.env.SMTP_PASSWORD || process.env.SMTP_PASS;

    this.mailFrom =
      process.env.MAIL_FROM?.trim() ||
      process.env.SMTP_FROM?.trim() ||
      'Vikas Marketing <contact@avchousehold.com>';

    if (!host || !user || !pass) {
      this.transporter = null;
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      pool: true,
      maxConnections: 5,
      maxMessages: 100,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: { user, pass },
    });
  }

  onModuleInit() {
    if (!this.transporter) {
      this.logger.warn(
        'SMTP transporter is not configured (missing SMTP_HOST, SMTP_USER, or SMTP_PASSWORD). Password reset emails will fail until configured.',
      );
      return;
    }

    this.logger.log(
      `SMTP transporter initialized (host=${process.env.SMTP_HOST}, port=${process.env.SMTP_PORT || 465}, secure=${process.env.SMTP_SECURE ?? 'true'}).`,
    );
  }

  onModuleDestroy() {
    this.transporter?.close();
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  async sendPasswordResetEmail(
    to: string,
    resetLink: string,
    expiryMinutes = 20,
  ): Promise<void> {
    if (!this.transporter) {
      this.logger.error('Password reset email aborted: SMTP is not configured.');
      throw new InternalServerErrorException('Email delivery is not configured');
    }

    const safeResetLink = this.escapeHtml(resetLink);
    const supportEmail = 'contact@avchousehold.com';

    const htmlTemplate = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your Vikas Marketing password</title>
</head>
<body style="margin:0;padding:0;background-color:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f3f4f6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:580px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="background-color:#111827;padding:24px 32px;text-align:left;">
              <h1 style="margin:0;font-size:20px;line-height:28px;font-weight:700;color:#ffffff;letter-spacing:-0.01em;">
                Vikas Marketing
              </h1>
              <p style="margin:4px 0 0 0;font-size:13px;line-height:18px;color:#d1d5db;">
                Account Security Notification
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h2 style="margin:0 0 12px 0;font-size:20px;line-height:28px;font-weight:700;color:#111827;">
                Reset your password
              </h2>
              <p style="margin:0 0 16px 0;font-size:15px;line-height:24px;color:#374151;">
                We received a request to reset the password for your Vikas Marketing account. Click the button below to choose a new password.
              </p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:28px 0;">
                <tr>
                  <td align="center" style="border-radius:8px;background-color:#2563eb;">
                    <a href="${safeResetLink}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">
                      Reset Password
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin:0 0 16px 0;font-size:14px;line-height:22px;color:#374151;">
                <strong>This link will expire in ${expiryMinutes} minutes</strong> and can only be used once.
              </p>
              <p style="margin:0 0 8px 0;font-size:13px;line-height:20px;color:#6b7280;">
                If the button above does not work, copy and paste this link into your browser:
              </p>
              <p style="margin:0 0 24px 0;padding:12px;background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;font-size:12px;line-height:18px;word-break:break-all;color:#1f2937;">
                <a href="${safeResetLink}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;">${safeResetLink}</a>
              </p>
              <div style="border-top:1px solid #e5e7eb;padding-top:20px;">
                <p style="margin:0 0 10px 0;font-size:13px;line-height:20px;color:#4b5563;">
                  <strong>Didn&rsquo;t request this?</strong> If you did not request a password reset, you can safely ignore this email. Your password will not be changed unless you open the link above and set a new one.
                </p>
                <p style="margin:0;font-size:13px;line-height:20px;color:#6b7280;">
                  Need help? Contact support at
                  <a href="mailto:${supportEmail}" style="color:#2563eb;text-decoration:none;">${supportEmail}</a>.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb;text-align:center;">
              <p style="margin:0;font-size:12px;line-height:18px;color:#9ca3af;">
                &copy; ${new Date().getFullYear()} Vikas Marketing. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

    const textTemplate = [
      'Vikas Marketing — Reset Your Password',
      '',
      'We received a request to reset the password for your Vikas Marketing account.',
      'Open the link below to set a new password:',
      resetLink,
      '',
      `This link will expire in ${expiryMinutes} minutes and can only be used once.`,
      '',
      'If you did not request a password reset, you can safely ignore this email and your password will remain unchanged.',
      '',
      `Need help? Contact support at ${supportEmail}.`,
    ].join('\n');

    try {
      await this.transporter.sendMail({
        from: this.mailFrom,
        to,
        subject: 'Reset your Vikas Marketing password',
        text: textTemplate,
        html: htmlTemplate,
      });
      this.logger.log('Password reset email dispatched successfully.');
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Unknown SMTP error';
      this.logger.error(`Failed to send password reset email: ${errMsg}`);
      throw new InternalServerErrorException(
        'Failed to send password reset email',
      );
    }
  }
}
