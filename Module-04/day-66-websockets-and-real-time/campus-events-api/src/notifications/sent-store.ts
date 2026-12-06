import { Injectable } from '@nestjs/common';

export interface SentStore {
  has(key: string): Promise<boolean>;
  record(key: string): Promise<void>;
}

@Injectable()
export class InMemorySentStore implements SentStore {
  private readonly keys = new Set<string>();

  async has(key: string): Promise<boolean> {
    return this.keys.has(key);
  }

  async record(key: string): Promise<void> {
    this.keys.add(key);
  }
}
