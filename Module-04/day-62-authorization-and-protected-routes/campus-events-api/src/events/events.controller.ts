import {
  Body,
  Controller,
  Get,
  Header,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { EventsService } from './events.service.js';
import type { Event } from './events.interfaces.js';
import { EventNotFoundError } from './events.errors.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { Session } from '../sessions/sessions.interfaces.js';
import { SessionForEventNotFoundError } from '../sessions/sessions.errors.js';
import type { AuthUser, Page } from '../common/common.interfaces.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorators.js';
import { UseInterceptors } from '@nestjs/common';
import { TimingInterceptor } from '../common/interceptors/timing.interceptor.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { EventPolicyGuard } from '../common/guards/event-policy.guard.js';
import { CheckPolicy } from '../common/decorators/check-policy.decorator.js';
import { UpdateSessionDto } from '../sessions/dto/update-session.dto.js';
import { SessionPolicyGuard } from '../common/guards/session-policy.guard.js';
import { CheckSessionPolicy } from '../common/decorators/check-session-policy.decorator.js';

@Controller({ path: 'events', version: '1' })
@UseGuards(RolesGuard, EventPolicyGuard, SessionPolicyGuard)
@UseInterceptors(TimingInterceptor)
export class EventsV1Controller {
  constructor(
    private readonly eventsService: EventsService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Get()
  @Header('Cache-Control', 'public, max-age=60')
  async findAll(@Query() query: FindEventsQueryDto): Promise<Page<Event>> {
    return this.eventsService.findAll(query);
  }

  @Get('upcoming')
  async findUpcoming(): Promise<Page<Event>> {
    return this.eventsService.findUpcoming();
  }

  @Get(':id')
  @Header('Cache-Control', 'public, max-age=60')
  async findById(@Param('id') id: string): Promise<Event> {
    try {
      return await this.eventsService.findById(id);
    } catch (error) {
      if (error instanceof EventNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }

  @Get(':id/sessions')
  @Header('Cache-Control', 'public, max-age=60')
  async findSessions(@Param('id') id: string): Promise<Page<Session>> {
    try {
      await this.eventsService.findById(id);
    } catch (error) {
      if (error instanceof EventNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
    return this.sessionsService.findAllByEventId(id);
  }

  @Get(':eventId/sessions/:sessionId')
  @Header('Cache-Control', 'public, max-age=60')
  async findSessionForEvent(
    @Param('eventId') eventId: string,
    @Param('sessionId') sessionId: string,
  ): Promise<Session> {
    try {
      await this.eventsService.findById(eventId);
      return await this.sessionsService.findOneByEventId(sessionId, eventId);
    } catch (error) {
      if (error instanceof EventNotFoundError) {
        throw new NotFoundException(error.message);
      }
      if (error instanceof SessionForEventNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }

  @Post()
  @Roles('admin')
  @Header('Cache-Control', 'no-store')
  async create(
    @Body() dto: CreateEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Event> {
    return this.eventsService.create(dto, user.id);
  }

  @Patch(':id')
  @CheckPolicy('update')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
  ): Promise<Event> {
    return this.eventsService.update(id, dto);
  }

  @Patch(':eventId/sessions/:sessionId')
  @CheckSessionPolicy('update')
  async updateSessionForEvent(
    @Param('eventId') eventId: string,
    @Param('sessionId') sessionId: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<Session> {
    try {
      return await this.sessionsService.updateSessionForEvent(
        sessionId,
        eventId,
        dto,
      );
    } catch (error) {
      if (error instanceof SessionForEventNotFoundError) {
        throw new NotFoundException(error.message);
      }
      throw error;
    }
  }
}
