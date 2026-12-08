export interface Event {
  readonly id: string;
  title: string;
  description: string;
  location: string;
  eventDate: Date;
  category: string;
  isPublished: boolean;
  organizerId: number;
  organizerEmail: string;
  posterFile?: string;
}

export interface EventRepository {
  findAll(): Promise<Event[]>;
  findById(id: string): Promise<Event | undefined>;
  findUpcoming(): Promise<Event[]>;
  save(event: Event): Promise<Event>;
}
