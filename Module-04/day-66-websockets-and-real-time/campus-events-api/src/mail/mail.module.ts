import { Module } from '@nestjs/common';
import { MAILER } from './mail.token.js';
import { ConsoleMailerService } from './console-mailer.service.js';

@Module({
  providers: [{ provide: MAILER, useClass: ConsoleMailerService }],
  exports: [MAILER],
})
export class MailModule {}
