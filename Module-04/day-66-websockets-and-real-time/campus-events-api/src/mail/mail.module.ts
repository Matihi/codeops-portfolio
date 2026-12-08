import { Module } from '@nestjs/common';
import { MAILER } from './mail.token.js';
import { ConsoleMailerService } from './console-mailer.service.js';
import { SmtpMailerService } from './smtp-mailer.service.js';

@Module({
  providers: [
    {
      provide: MAILER,
      useClass:
        process.env.MAILER_MODE === 'smtp'
          ? SmtpMailerService
          : ConsoleMailerService,
    },
  ],
  exports: [MAILER],
})
export class MailModule {}
