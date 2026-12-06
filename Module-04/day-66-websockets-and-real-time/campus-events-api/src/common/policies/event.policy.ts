import { Injectable } from '@nestjs/common';
import { AuthUser } from '../common.interfaces.js';
import { Event } from '../../events/events.interfaces.js';

export type EventAction = 'update';

@Injectable()
export class EventPolicy {
  can(user: AuthUser, action: EventAction, event: Event): boolean {
    if (user.roles.includes('admin')) {
      return true;
    }

    switch (action) {
      case 'update':
        return event.organizerId === user.id;

      default: {
        const unreachable: never = action;
        return unreachable;
      }
    }
  }
}
