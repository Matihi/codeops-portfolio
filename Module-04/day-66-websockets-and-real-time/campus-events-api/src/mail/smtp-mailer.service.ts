import { Injectable } from '@nestjs/common';
import { MailerService, SendMailInput } from './mail.types.js';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class SmtpMailerService implements MailerService {
  private readonly transport: Transporter;

  constructor(config: ConfigService) {
    const host = config.getOrThrow<string>('SMTP_HOST');
    const user = config.getOrThrow<string>('SMTP_USER');
    const pass = config.getOrThrow<string>('SMTP_PASS');

    this.transport = nodemailer.createTransport({
      host,
      port: Number(config.get('SMTP_PORT') || 587),
      secure: Number(config.get('SMTP_PORT') ?? 587) === 465,
      auth: { user, pass },
    });
  }

  async send(input: SendMailInput): Promise<void> {
    await this.transport.sendMail({
      from: process.env.MAIL_FROM || 'Campus Events <no-reply@example.com>',
      to: input.to,
      subject: input.subject,
      html: input.html,
      text: input.text,
    });
  }
}
