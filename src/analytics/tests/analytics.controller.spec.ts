import { Test } from '@nestjs/testing';
import { AnalyticsController } from '../analytics.controller';
import { AnalyticsService } from '../analytics.service';

describe('AnalyticsController', () => {
  let analyticsController: AnalyticsController;
  let analyticsService: AnalyticsService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [
        {
          provide: AnalyticsService,
          useValue: {
            getDashboardStats: jest.fn(),
            calculateMetrics: jest.fn(),
            getUserMetrics: jest.fn(),
            calculateRetentionRate: jest.fn(),
          },
        },
      ],
    }).compile();

    analyticsController = moduleRef.get<AnalyticsController>(AnalyticsController);
    analyticsService = moduleRef.get<AnalyticsService>(AnalyticsService);
  });

  describe('getDashboard', () => {
    it('should return dashboard stats', async () => {
      const mockStats = {
        totalUsers: 100,
        totalEvents: 1000,
        topEvents: [{ event_type: 'page_view', count: 500 }],
        dateRange: '7d',
      };
      
      jest.spyOn(analyticsService, 'getDashboardStats').mockResolvedValue(mockStats);

      const result = await analyticsController.getDashboard({ dateRange: '7d' });

      expect(analyticsService.getDashboardStats).toHaveBeenCalledWith('7d');
      expect(result).toEqual(mockStats);
    });
  });

  describe('calculateMetrics', () => {
    it('should calculate metrics for given type', async () => {
      const mockMetrics = { weekly: 70, monthly: 100, retention: '70.00' };
      
      jest.spyOn(analyticsService, 'calculateMetrics').mockResolvedValue(mockMetrics);

      const result = await analyticsController.calculateMetrics('retention', {});

      expect(analyticsService.calculateMetrics).toHaveBeenCalledWith('retention', {});
      expect(result).toEqual(mockMetrics);
    });
  });

  describe('getUserMetrics', () => {
    it('should return user metrics', async () => {
      jest.spyOn(analyticsService, 'getUserMetrics').mockResolvedValue(25);

      const result = await analyticsController.getUserMetrics(1, 'page_view');

      expect(analyticsService.getUserMetrics).toHaveBeenCalledWith(1, 'page_view');
      expect(result).toBe(25);
    });
  });

  describe('getRetentionData', () => {
    it('should return retention data', async () => {
      jest.spyOn(analyticsService, 'calculateRetentionRate').mockResolvedValue(45);

      const result = await analyticsController.getRetentionData({
        start_date: '2024-01-01',
        end_date: '2024-01-31',
      });

      expect(analyticsService.calculateRetentionRate).toHaveBeenCalledWith('2024-01-01', '2024-01-31');
      expect(result).toBe(45);
    });
  });
});