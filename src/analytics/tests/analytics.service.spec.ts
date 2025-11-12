import { Test } from '@nestjs/testing';
import { AnalyticsService } from '../analytics.service';
import { DatabaseService } from '../../../shared/database/database.service';
import { EventsService } from '../../events/events.service';

describe('AnalyticsService', () => {
  let analyticsService: AnalyticsService;
  let databaseService: DatabaseService;
  let eventsService: EventsService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AnalyticsService,
        {
          provide: DatabaseService,
          useValue: {
            get: jest.fn(),
            query: jest.fn(),
          },
        },
        {
          provide: EventsService,
          useValue: {
            getTopEvents: jest.fn(),
          },
        },
      ],
    }).compile();

    analyticsService = moduleRef.get<AnalyticsService>(AnalyticsService);
    databaseService = moduleRef.get<DatabaseService>(DatabaseService);
    eventsService = moduleRef.get<EventsService>(EventsService);
  });

  describe('getDashboardStats', () => {
    it('should return dashboard statistics', async () => {
      jest.spyOn(databaseService, 'get')
        .mockResolvedValueOnce({ count: 100 }) // totalUsers
        .mockResolvedValueOnce({ count: 1000 }); // totalEvents
      
      jest.spyOn(eventsService, 'getTopEvents').mockResolvedValue([
        { event_type: 'page_view', count: 500 },
        { event_type: 'click', count: 300 },
      ]);

      const result = await analyticsService.getDashboardStats('7d');

      expect(result).toEqual({
        totalUsers: 100,
        totalEvents: 1000,
        topEvents: [
          { event_type: 'page_view', count: 500 },
          { event_type: 'click', count: 300 },
        ],
        dateRange: '7d',
      });
    });
  });

  describe('getUserMetrics', () => {
    it('should return user metrics count', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue({ count: 25 });

      const result = await analyticsService.getUserMetrics(1, 'page_view');

      expect(databaseService.get).toHaveBeenCalledWith(
        'SELECT COUNT(*) as count FROM events WHERE user_id = ? AND event_type = ?',
        [1, 'page_view']
      );
      expect(result).toBe(25);
    });

    it('should return 0 when no events found', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue(null);

      const result = await analyticsService.getUserMetrics(1, 'page_view');

      expect(result).toBe(0);
    });
  });

  describe('calculateMetrics - retention', () => {
    it('should calculate retention metrics', async () => {
      jest.spyOn(databaseService, 'get')
        .mockResolvedValueOnce({ users: 70 }) // weeklyUsers
        .mockResolvedValueOnce({ users: 100 }); // monthlyUsers

      const result = await analyticsService.calculateMetrics('retention', {});

      expect(result).toEqual({
        weekly: 70,
        monthly: 100,
        retention: '70.00',
      });
    });

    it('should handle zero monthly users', async () => {
      jest.spyOn(databaseService, 'get')
        .mockResolvedValueOnce({ users: 0 }) // weeklyUsers
        .mockResolvedValueOnce({ users: 0 }); // monthlyUsers

      const result = await analyticsService.calculateMetrics('retention', {});

      expect(result).toEqual({
        weekly: 0,
        monthly: 0,
        retention: '0.00',
      });
    });
  });

  describe('calculateMetrics - engagement', () => {
    it('should calculate engagement metrics', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue({ avg_events: 12.5 });

      const result = await analyticsService.calculateMetrics('engagement', {});

      expect(result).toEqual({
        average_events_per_user: 12.5,
      });
    });
  });

  describe('calculateMetrics - conversion', () => {
    it('should calculate conversion metrics', async () => {
      jest.spyOn(databaseService, 'get')
        .mockResolvedValueOnce({ count: 50 }) // signups
        .mockResolvedValueOnce({ count: 1000 }); // pageViews

      const result = await analyticsService.calculateMetrics('conversion', {});

      expect(result).toEqual({
        signups: 50,
        page_views: 1000,
        conversion_rate: '5.00',
      });
    });
  });

  describe('calculateRetentionRate', () => {
    it('should calculate retention rate', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue({ returning_users: 45 });

      const result = await analyticsService.calculateRetentionRate('2024-01-01', '2024-01-31');

      expect(databaseService.get).toHaveBeenCalledWith(`
      SELECT COUNT(DISTINCT user_id) as returning_users 
      FROM events 
      WHERE timestamp BETWEEN ? AND ?
      AND user_id IN (
        SELECT DISTINCT user_id FROM events 
        WHERE timestamp < ?
      )
    `, ['2024-01-01', '2024-01-31', '2024-01-01']);
      expect(result).toBe(45);
    });

    it('should return 0 when no returning users', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue(null);

      const result = await analyticsService.calculateRetentionRate('2024-01-01', '2024-01-31');

      expect(result).toBe(0);
    });
  });
});