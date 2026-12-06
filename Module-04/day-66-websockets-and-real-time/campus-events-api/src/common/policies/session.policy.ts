import { Injectable } from '@nestjs/common';
import { AuthUser } from '../common.interfaces.js';
import { Event } from '../../events/events.interfaces.js';
import { Session } from '../../sessions/sessions.interfaces.js';

export type SessionAction = 'update';

@Injectable()
export class SessionPolicy {
  can(
    user: AuthUser,
    action: SessionAction,
    event: Event,
    session: Session,
  ): boolean {
    if (user.roles.includes('admin')) {
      return true;
    }

    switch (action) {
      case 'update':
        return session.eventId === event.id && event.organizerId === user.id;

      default: {
        const unreachable: never = action;
        return unreachable;
      }
    }
  }
}
