import { Inject, Injectable } from '@nestjs/common';
import { EVENT_REPOSITORY } from './events.token.js';
import type { Event, EventRepository } from './events.interfaces.js';
import { EventNotFoundError } from './events.errors.js';
import { CreateEventDto } from './dto/create-event.dto.js';
import { FindEventsQueryDto } from './dto/find-events-query.dto.js';
import type { AuthUser, Page } from '../common/common.interfaces.js';
import { UpdateEventDto } from './dto/update-event.dto.js';
import { EventPolicy } from '../common/policies/event.policy.js';
import { unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { NotificationsService } from '../notifications/notifications.service.js';

@Injectable()
export class EventsService {
  constructor(
    @Inject(EVENT_REPOSITORY) private readonly repository: EventRepository,
    private readonly policy: EventPolicy,
    private readonly notifications: NotificationsService,
  ) {}

  async findAll(query: FindEventsQueryDto): Promise<Page<Event>> {
    let rows = await this.repository.findAll();
    if (query.category) {
      rows = rows.filter((row) => row.category === query.category);
    }
    if (query.location) {
      rows = rows.filter((row) => row.location === query.location);
    }
    if (query.isPublished !== undefined) {
      rows = rows.filter((row) => row.isPublished === query.isPublished);
    }

    let rowsWithEventDateString = rows.map((row) => ({
      ...row,
      eventDate: row.eventDate.toISOString(),
    }));

    if (query.order === 'asc') {
      rows = [...rowsWithEventDateString]
        .sort((a, b) => a[query.sortBy].localeCompare(b[query.sortBy]))
        .map((row) => ({ ...row, eventDate: new Date(row.eventDate) }));
    } else if (query.order === 'desc') {
      rows = [...rowsWithEventDateString]
        .sort((a, b) => -a[query.sortBy].localeCompare(b[query.sortBy]))
        .map((row) => ({ ...row, eventDate: new Date(row.eventDate) }));
    }
    const total = rows.length;
    const offset = (query.page - 1) * query.limit;
    const start = offset;
    const end = start + query.limit;
    const items = rows.slice(start, end);
    const totalPages = Math.ceil(total / query.limit);
    return {
      items,
      total,
      page: query.page,
      limit: query.limit,
      totalPages,
    };
  }

  async findById(id: string): Promise<Event> {
    const event = await this.repository.findById(id);
    if (!event) {
      throw new EventNotFoundError(id);
    }
    return event;
  }

  async findUpcoming(): Promise<Page<Event>> {
    const rows = await this.repository.findUpcoming();
    const total = rows.length;
    return {
      items: rows,
      total,
      page: 1,
      limit: total,
      totalPages: 1,
    };
  }

  async create(
    dto: CreateEventDto,
    organizerId: number,
    organizerEmail: string,
  ): Promise<Event> {
    const idNum =
      Math.max(
        0,
        ...(await this.repository.findAll())
          .map((event) => event.id)
          .map((id) => Number(id?.slice(4))),
      ) + 1;
    const id = `evt-${idNum}`;
    return this.repository.save({
      id,
      ...dto,
      eventDate: new Date(dto.eventDate),
      organizerId,
      organizerEmail,
    });
  }

  async update(
    eventId: string,
    dto: UpdateEventDto,
    organizerId: number,
  ): Promise<Event> {
    const event = await this.repository.findById(eventId);
    if (!event) {
      throw new EventNotFoundError(eventId);
    }

    const definedUpdates = Object.fromEntries(
      Object.entries(dto).filter(
        ([_, value]) => value !== undefined && value !== null,
      ),
    ) as UpdateEventDto;

    const keys = Object.keys(definedUpdates) as Array<
      keyof typeof definedUpdates
    >;
    if (keys.length === 0) {
      return event;
    }

    const eventToBeUpdated = {
      ...event,
      eventDate: event.eventDate.toISOString(),
    };

    for (const key of keys) {
      this.assignValue(eventToBeUpdated, definedUpdates, key);
    }

    const updatedEvent = await this.repository.save({
      ...eventToBeUpdated,
      eventDate: new Date(eventToBeUpdated.eventDate),
    });
    if (organizerId !== updatedEvent.organizerId) {
      this.notifications.sendEventUpdated(updatedEvent);
    }
    return updatedEvent;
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

  async attachFile(
    eventId: string,
    user: AuthUser,
    fileName: string,
  ): Promise<{ eventId: string; fileName: string }> {
    const filePath = join(process.cwd(), 'uploads', fileName);
    const event = await this.repository.findById(eventId);
    if (!event) {
      await this.deleteFile(filePath);
      throw new EventNotFoundError(eventId);
    }

    if (!this.policy.can(user, 'update', event)) {
      await this.deleteFile(filePath);
      throw new EventNotFoundError(eventId);
    }

    if (event.posterFile) {
      const filePath = join(process.cwd(), 'uploads', event.posterFile);
      await this.deleteFile(filePath);
    }

    await this.repository.save({
      ...event,
      posterFile: fileName,
    });
    return { eventId, fileName };
  }

  private async deleteFile(filePath: string): Promise<void> {
    try {
      await unlink(filePath);
    } catch (error) {
      if (error instanceof Error) {
        console.log(`Failed to delete file: ${error.message}`);
      } else {
        console.log(`Failed to delete file: ${error}`);
      }
    }
  }
}
