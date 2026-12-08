import { Inject, Injectable, Logger } from '@nestjs/common';
import { MAILER } from '../mail/mail.token.js';
import type { MailerService, SendMailInput } from '../mail/mail.types.js';
import { SENT_STORE } from './sent-store.token.js';
import type { SentStore } from './sent-store.js';
import { Event } from '../events/events.interfaces.js';
import Handlebars from 'handlebars';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly inFlight = new Map<string, Promise<void>>();

  constructor(
    @Inject(MAILER) private readonly mailer: MailerService,
    @Inject(SENT_STORE) private readonly sent: SentStore,
  ) {}

  sendEventUpdated(event: Event): void {
    const key = `event-update-confirmation:${event.id}`;
    void this.sendOnce(event, key).catch((error) => {
      this.logger.error(
        `Event update confirmation failed for event ${event.id}`,
        error?.stack,
      );
    });
  }

  private async sendOnce(event: Event, key: string): Promise<void> {
    if (await this.sent.has(key)) {
      this.logger.warn(`Duplicate suppressed for key=${key}`);
      return;
    }

    const existingAttempt = this.inFlight.get(key);
    if (existingAttempt) {
      await existingAttempt;
      return;
    }

    const attempt = this.deliverAndRecord(event, key);
    this.inFlight.set(key, attempt);
    try {
      await attempt;
    } finally {
      this.inFlight.delete(key);
    }
  }

  private async deliverAndRecord(event: Event, key: string): Promise<void> {
    const input = this.composeNotification(event, key);
    await this.mailer.send(input);
    await this.sent.record(key);
  }

  private composeNotification(
    event: Event,
    idempotencyKey: string,
  ): SendMailInput {
    const subject = `Event Updated`;
    const appUrl = process.env.APP_URL || 'http://localhost:3001/api/v1';

    const htmlTemplate = Handlebars.compile(`
        <!doctype html><html><body style="margin:0;background:#f4f6fa;font-family:Arial,sans-serif;color:#172033">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fa;padding:24px 8px">
            <tr><td align="center"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff">
            <tr><td style="background:#18345c;color:#ffffff;padding:24px">
            <h1 style="margin:0;font-size:24px">Your event has been updated</h1>
            </td></tr>
            <tr><td style="padding:24px">
            <p>Selam {{organizerId}},</p>
            <p>Details for your event <strong>{{eventTitle}}</strong> have been updated.</p>
            <p>Event ID #{{eventId}}.</p>
            <p><a href="{{eventUrl}}" style="display:inline-block;background:#2457d6;color:#fff;padding:12px 18px;text-decoration:none">Review event details</a></p>
            <p style="font-size:12px;color:#667085">This is an automated notification regarding an event you organize.</p>
            </td></tr>
        </table></td></tr>
        </table></body></html>
    `);

    const text = [
      'Your event has been updated',
      '',
      `Selam ${event.organizerId},`,
      `Details for your event ${event.title} have been updated.`,
      '',
      `Event ID #${event.id}.`,
      `${appUrl}/events/${event.id}`,
    ].join('\n');

    const html = htmlTemplate({
      organizerId: event.organizerId,
      eventTitle: event.title,
      eventId: event.id,
      eventUrl: `${appUrl}/events/${event.id}`,
    });

    return { to: event.organizerEmail, subject, html, text, idempotencyKey };
  }
}
