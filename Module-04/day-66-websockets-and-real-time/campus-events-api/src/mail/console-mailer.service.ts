import { Injectable, Logger } from '@nestjs/common';
import { MailerService, SendMailInput } from './mail.types.js';
import { join } from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import { maskEmail } from './mail.utils.js';

@Injectable()
export class ConsoleMailerService implements MailerService {
  private readonly logger = new Logger('Mail');

  async send(input: SendMailInput): Promise<void> {
    const directory = join(process.cwd(), 'tmp', 'mail');
    await mkdir(directory, { recursive: true });
    const safeId = new Date().toISOString().replace(/[:.]/g, '-');
    await writeFile(join(directory, `${safeId}.html`), input.html, 'utf-8');
    await writeFile(join(directory, `${safeId}.txt`), input.text, 'utf-8');

    this.logger.log(`to=${maskEmail(input.to)} subject="${input.subject}"`);
    this.logger.log(`Rendered HTML and text saved in ${directory} `);
  }
}
