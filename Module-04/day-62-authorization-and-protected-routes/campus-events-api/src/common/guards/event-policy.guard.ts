import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { EventsService } from '../../events/events.service.js';
import { EventAction, EventPolicy } from '../policies/event.policy.js';
import { POLICY_KEY } from '../decorators/check-policy.decorator.js';
import { EventNotFoundError } from '../../events/events.errors.js';
import { AuthUser } from '../common.interfaces.js';

@Injectable()
export class EventPolicyGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly events: EventsService,
    private readonly policy: EventPolicy,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const action = this.reflector.get<EventAction>(
        POLICY_KEY,
        context.getHandler(),
      );
      if (!action) {
        return true;
      }
      const request = context.switchToHttp().getRequest();
      const event = await this.events.findById(request.params.id);

      request.event = event;

      const user: AuthUser = request.user;
      if (
        user.roles.includes('student') &&
        !user.roles.includes('admin') &&
        !user.roles.includes('organizer')
      ) {
        throw new ForbiddenException('Insufficient role');
      }

      if (!this.policy.can(user, action, event)) {
        throw new EventNotFoundError(request.params.id);
      }
      return true;
    } catch (error) {
      if (error instanceof EventNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
