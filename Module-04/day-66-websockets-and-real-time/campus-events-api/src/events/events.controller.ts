import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
} from '@nestjs/common';
import { EventsService } from './events.service.js';
import type { Event } from './events.interfaces.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import { SessionsService } from '../sessions/sessions.service.js';
import { Session } from '../sessions/sessions.interfaces.js';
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
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'node:path';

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
    return this.eventsService.findById(id);
  }

  @Get(':id/sessions')
  @Header('Cache-Control', 'public, max-age=60')
  async findSessions(@Param('id') id: string): Promise<Page<Session>> {
    await this.eventsService.findById(id);
    return this.sessionsService.findAllByEventId(id);
  }

  @Get(':eventId/sessions/:sessionId')
  @Header('Cache-Control', 'public, max-age=60')
  async findSessionForEvent(
    @Param('eventId') eventId: string,
    @Param('sessionId') sessionId: string,
  ): Promise<Session> {
    await this.eventsService.findById(eventId);
    return this.sessionsService.findOneByEventId(sessionId, eventId);
  }

  @Post()
  @Roles('admin')
  @Header('Cache-Control', 'no-store')
  async create(
    @Body() dto: CreateEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Event> {
    return this.eventsService.create(dto, user.id, user.email);
  }

  @Patch(':id')
  @CheckPolicy('update')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
    @CurrentUser() user: AuthUser,
  ): Promise<Event> {
    return this.eventsService.update(id, dto, user.id);
  }

  @Patch(':eventId/sessions/:sessionId')
  @CheckSessionPolicy('update')
  async updateSessionForEvent(
    @Param('eventId') eventId: string,
    @Param('sessionId') sessionId: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<Session> {
    return this.sessionsService.updateSessionForEvent(sessionId, eventId, dto);
  }

  @Post(':id/poster')
  @Roles('admin', 'organizer')
  @CheckPolicy('update')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, callback) => {
          const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
          callback(null, safeName + extname(file.originalname).toLowerCase());
        },
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (req, file, callback) => {
        const allowed = ['image/jpeg', 'image/png'];
        if (!allowed.includes(file.mimetype)) {
          return callback(
            new BadRequestException('File type not allowed'),
            false,
          );
        }
        callback(null, true);
      },
    }),
  )
  async uploadFile(
    @Param('id') eventId: string,
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('A file is required');
    }
    return this.eventsService.attachFile(eventId, user, file.filename);
  }
}
