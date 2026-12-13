import { InternalServerErrorException } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { EmailService } from './email.service';

jest.mock('nodemailer');

describe('EmailService', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    jest.clearAllMocks();
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('should initialize pooled SSL transporter for port 465 and send HTML + text recovery email', async () => {
    const sendMailMock = jest.fn().mockResolvedValue({ messageId: 'msg-1' });
    const closeMock = jest.fn();
    (nodemailer.createTransport as jest.Mock).mockReturnValue({
      sendMail: sendMailMock,
      close: closeMock,
    });

    process.env.SMTP_HOST = 'smtp.hostinger.com';
    process.env.SMTP_PORT = '465';
    process.env.SMTP_SECURE = 'true';
    process.env.SMTP_USER = 'contact@avchousehold.com';
    process.env.SMTP_PASSWORD = 'test-smtp-password';
    process.env.MAIL_FROM = 'Vikas Marketing <contact@avchousehold.com>';

    const service = new EmailService();
    const resetLink = 'https://app.avchousehold.com/reset-password?token=abc_123';

    await service.sendPasswordResetEmail('user@example.com', resetLink, 20);

    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.hostinger.com',
        port: 465,
        secure: true,
        pool: true,
        auth: {
          user: 'contact@avchousehold.com',
          pass: 'test-smtp-password',
        },
      }),
    );

    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'Vikas Marketing <contact@avchousehold.com>',
        to: 'user@example.com',
        subject: 'Reset your Vikas Marketing password',
        text: expect.stringContaining('20 minutes'),
        html: expect.stringContaining(resetLink),
      }),
    );
  });

  it('should throw InternalServerErrorException when SMTP is not configured', async () => {
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASSWORD;
    delete process.env.SMTP_PASS;

    const service = new EmailService();
    await expect(
      service.sendPasswordResetEmail(
        'user@example.com',
        'https://app.avchousehold.com/reset-password?token=abc',
      ),
    ).rejects.toThrow(InternalServerErrorException);
  });
});
