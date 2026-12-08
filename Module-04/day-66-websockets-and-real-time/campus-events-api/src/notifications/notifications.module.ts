import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { SENT_STORE } from './sent-store.token.js';
import { InMemorySentStore } from './sent-store.js';
import { MailModule } from '../mail/mail.module.js';

@Module({
  imports: [MailModule],
  providers: [
    NotificationsService,
    { provide: SENT_STORE, useClass: InMemorySentStore },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
