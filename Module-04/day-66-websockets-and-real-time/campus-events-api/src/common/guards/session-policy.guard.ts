import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EventsService } from '../../events/events.service.js';
import { SessionsService } from '../../sessions/sessions.service.js';
import { SessionAction, SessionPolicy } from '../policies/session.policy.js';
import { SESSION_POLICY_KEY } from '../decorators/check-session-policy.decorator.js';
import { AuthUser } from '../common.interfaces.js';
import { SessionForEventNotFoundError } from '../../sessions/sessions.errors.js';

@Injectable()
export class SessionPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly events: EventsService,
    private readonly sessions: SessionsService,
    private readonly policy: SessionPolicy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const action = this.reflector.get<SessionAction>(
      SESSION_POLICY_KEY,
      context.getHandler(),
    );

    if (!action) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const event = await this.events.findById(request.params.eventId);
    const session = await this.sessions.findOneByEventId(
      request.params.sessionId,
      request.params.eventId,
    );

    request.session = session;

    const user: AuthUser = request.user;
    if (
      user.roles.includes('student') &&
      !user.roles.includes('admin') &&
      !user.roles.includes('organizer')
    ) {
      throw new ForbiddenException('Insufficient role');
    }

    if (!this.policy.can(user, action, event, session)) {
      throw new SessionForEventNotFoundError(
        request.params.sessionId,
        request.params.eventId,
      );
    }

    return true;
  }
}
