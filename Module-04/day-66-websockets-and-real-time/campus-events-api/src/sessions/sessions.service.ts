import { Inject, Injectable } from '@nestjs/common';
import { SESSION_REPOSITORY } from './sessions.token.js';
import type { Session, SessionRepository } from './sessions.interfaces.js';
import {
  SessionForEventNotFoundError,
  SessionNotFoundError,
} from './sessions.errors.js';
import type { Page } from '../common/common.interfaces.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';

@Injectable()
export class SessionsService {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly repository: SessionRepository,
  ) {}

  async findAll(): Promise<Session[]> {
    return this.repository.findAll();
  }

  async findAllByEventId(id: string): Promise<Page<Session>> {
    const rows = await this.repository.findAllByEventId(id);
    const total = rows.length;
    return {
      items: rows,
      total,
      page: 1,
      limit: total,
      totalPages: 1,
    };
  }

  async findById(id: string): Promise<Session> {
    const session = await this.repository.findById(id);
    if (!session) {
      throw new SessionNotFoundError(id);
    }
    return session;
  }

  async findOneByEventId(sessionId: string, eventId: string): Promise<Session> {
    const session = await this.repository.findOneByEventId(sessionId, eventId);
    if (!session) {
      throw new SessionForEventNotFoundError(sessionId, eventId);
    }
    return session;
  }

  async updateSessionForEvent(
    sessionId: string,
    eventId: string,
    dto: UpdateSessionDto,
  ): Promise<Session> {
    const session = await this.repository.findOneByEventId(sessionId, eventId);
    if (!session) {
      throw new SessionForEventNotFoundError(sessionId, eventId);
    }

    const definedUpdates = Object.fromEntries(
      Object.entries(dto).filter(
        ([_, value]) => value !== undefined && value !== null,
      ),
    ) as UpdateSessionDto;

    const keys = Object.keys(definedUpdates) as Array<
      keyof typeof definedUpdates
    >;

    if (keys.length === 0) {
      return session;
    }

    const sessionToBeUpdated = {
      ...session,
      startsAt: session.startsAt.toISOString(),
      endsAt: session.endsAt.toISOString(),
    };

    for (const key of keys) {
      this.assignValue(sessionToBeUpdated, definedUpdates, key);
    }

    return this.repository.save({
      ...sessionToBeUpdated,
      startsAt: new Date(sessionToBeUpdated.startsAt),
      endsAt: new Date(sessionToBeUpdated.endsAt),
    });
  }

  private assignValue<T extends object, K extends keyof T>(
    target: T,
    source: Partial<T>,
    key: K,
  ) {
    const value = source[key];
    if (value !== undefined && value !== null) {
      target[key] = value;
    }
  }
}
