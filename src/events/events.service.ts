import { Injectable, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../shared/database/database.service';
import { CreateEventDto } from './dto/create-event.dto';
import { Event } from './entities/event.entity';

@Injectable()
export class EventsService {
  constructor(private databaseService: DatabaseService) {}

  async create(createEventDto: CreateEventDto): Promise<Event> {
    const result = await this.databaseService.run(
      `INSERT INTO events (user_id, event_type, event_data, session_id) 
       VALUES (?, ?, ?, ?)`,
      [
        createEventDto.userId,
        createEventDto.eventType,
        JSON.stringify(createEventDto.eventData || {}),
        createEventDto.sessionId,
      ]
    );

    return {
      id: result.id,
      userId: createEventDto.userId,
      eventType: createEventDto.eventType,
      eventData: createEventDto.eventData,
      timestamp: new Date().toISOString(),
      sessionId: createEventDto.sessionId,
    };
  }

  async findByTypeAndUser(eventType: string, userId: number): Promise<Event[]> {
    return this.databaseService.query<Event>(
      'SELECT * FROM events WHERE event_type = ? AND user_id = ? ORDER BY timestamp DESC',
      [eventType, userId]
    );
  }

  async getTopEvents(limit: number = 10): Promise<any[]> {
    return this.databaseService.query(`
      SELECT event_type, COUNT(*) as count 
      FROM events 
      GROUP BY event_type 
      ORDER BY count DESC 
      LIMIT ?
    `, [limit]);
  }

  async processEventData(rawData: any, userId: number): Promise<any> {
    return {
      user_id: userId,
      event_type: rawData.type,
      processed_at: new Date(),
      is_valid: true,
      ...rawData,
    };
  }

  validateEventData(eventType: string, eventData: any): boolean {
    const validators = {
      page_view: () => eventData?.page && typeof eventData.page === 'string',
      click: () => eventData && (eventData.button || eventData.link),
      form_submit: () => eventData && eventData.form_id,
    };

    const validator = validators[eventType];
    return validator ? validator() : true;
  }
}