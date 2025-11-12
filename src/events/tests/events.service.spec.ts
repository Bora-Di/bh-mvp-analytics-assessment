import { Test } from '@nestjs/testing';
import { EventsService } from '../events.service';
import { DatabaseService } from '../../../shared/database/database.service';

describe('EventsService', () => {
  let eventsService: EventsService;
  let databaseService: DatabaseService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: DatabaseService,
          useValue: {
            run: jest.fn(),
            query: jest.fn(),
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    eventsService = moduleRef.get<EventsService>(EventsService);
    databaseService = moduleRef.get<DatabaseService>(DatabaseService);
  });

  describe('create', () => {
    it('should create an event successfully', async () => {
      const createEventDto = {
        userId: 1,
        eventType: 'page_view',
        eventData: { page: '/home' },
        sessionId: 'session_123'
      };
      
      jest.spyOn(databaseService, 'run').mockResolvedValue({ id: 1 });

      const result = await eventsService.create(createEventDto);

      expect(databaseService.run).toHaveBeenCalledWith(
        `INSERT INTO events (user_id, event_type, event_data, session_id) 
       VALUES (?, ?, ?, ?)`,
        [1, 'page_view', '{"page":"/home"}', 'session_123']
      );
      expect(result).toEqual({
        id: 1,
        userId: 1,
        eventType: 'page_view',
        eventData: { page: '/home' },
        timestamp: expect.any(String),
        sessionId: 'session_123',
      });
    });
  });

  describe('findByTypeAndUser', () => {
    it('should return events by type and user', async () => {
      const mockEvents = [
        {
          id: 1,
          user_id: 1,
          event_type: 'page_view',
          event_data: '{"page":"/home"}',
          timestamp: '2024-01-01T00:00:00.000Z',
          session_id: 'session_123'
        }
      ];
      
      jest.spyOn(databaseService, 'query').mockResolvedValue(mockEvents);

      const result = await eventsService.findByTypeAndUser('page_view', 1);

      expect(databaseService.query).toHaveBeenCalledWith(
        'SELECT * FROM events WHERE event_type = ? AND user_id = ? ORDER BY timestamp DESC',
        ['page_view', 1]
      );
      expect(result).toEqual(mockEvents);
    });
  });

  describe('getTopEvents', () => {
    it('should return top events', async () => {
      const mockTopEvents = [
        { event_type: 'page_view', count: 10 },
        { event_type: 'click', count: 5 },
      ];
      
      jest.spyOn(databaseService, 'query').mockResolvedValue(mockTopEvents);

      const result = await eventsService.getTopEvents(5);

      expect(databaseService.query).toHaveBeenCalledWith(`
      SELECT event_type, COUNT(*) as count 
      FROM events 
      GROUP BY event_type 
      ORDER BY count DESC 
      LIMIT ?
    `, [5]);
      expect(result).toEqual(mockTopEvents);
    });
  });

  describe('validateEventData', () => {
    it('should validate page_view event data', () => {
      const isValid = eventsService.validateEventData('page_view', { page: '/home' });
      expect(isValid).toBe(true);
    });

    it('should invalidate page_view event without page', () => {
      const isValid = eventsService.validateEventData('page_view', {});
      expect(isValid).toBe(false);
    });

    it('should validate click event data', () => {
      const isValid = eventsService.validateEventData('click', { button: 'submit' });
      expect(isValid).toBe(true);
    });

    it('should validate form_submit event data', () => {
      const isValid = eventsService.validateEventData('form_submit', { form_id: 'login_form' });
      expect(isValid).toBe(true);
    });

    it('should return true for unknown event types', () => {
      const isValid = eventsService.validateEventData('custom_event', { any: 'data' });
      expect(isValid).toBe(true);
    });
  });

  describe('processEventData', () => {
    it('should process event data', async () => {
      const rawData = { type: 'page_view', page: '/home' };
      const userId = 1;

      const result = await eventsService.processEventData(rawData, userId);

      expect(result).toEqual({
        user_id: 1,
        event_type: 'page_view',
        processed_at: expect.any(Date),
        is_valid: true,
        type: 'page_view',
        page: '/home',
      });
    });
  });
});