import { Test } from '@nestjs/testing';
import { ReportsService } from '../reports.service';
import { DatabaseService } from '../../../shared/database/database.service';
import { UsersService } from '../../users/users.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('ReportsService', () => {
  let reportsService: ReportsService;
  let databaseService: DatabaseService;
  let usersService: UsersService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportsService,
        {
          provide: DatabaseService,
          useValue: {
            run: jest.fn(),
            get: jest.fn(),
            query: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            validateUserAccess: jest.fn(),
          },
        },
      ],
    }).compile();

    reportsService = moduleRef.get<ReportsService>(ReportsService);
    databaseService = moduleRef.get<DatabaseService>(DatabaseService);
    usersService = moduleRef.get<UsersService>(UsersService);
  });

  describe('create', () => {
    it('should create a report successfully', async () => {
      const createReportDto = {
        name: 'Test Report',
        querySql: 'SELECT * FROM events',
        createdBy: 1,
        isPublic: true,
      };
      
      jest.spyOn(databaseService, 'run').mockResolvedValue({ id: 1 });

      const result = await reportsService.create(createReportDto);

      expect(databaseService.run).toHaveBeenCalledWith(
        `INSERT INTO reports (name, query_sql, created_by, is_public) 
       VALUES (?, ?, ?, ?)`,
        ['Test Report', 'SELECT * FROM events', 1, 1]
      );
      expect(result).toEqual({
        id: 1,
        name: 'Test Report',
        querySql: 'SELECT * FROM events',
        createdBy: 1,
        createdAt: expect.any(String),
        isPublic: true,
      });
    });
  });

  describe('execute', () => {
    it('should execute a report', async () => {
      const mockReport = {
        id: 1,
        name: 'Test Report',
        query_sql: 'SELECT * FROM events',
        created_by: 1,
        created_at: '2024-01-01T00:00:00.000Z',
        is_public: 1,
      };
      
      const mockData = [{ id: 1, event_type: 'page_view' }];
      
      jest.spyOn(databaseService, 'get').mockResolvedValue(mockReport);
      jest.spyOn(databaseService, 'query').mockResolvedValue(mockData);

      const result = await reportsService.execute(1);

      expect(databaseService.get).toHaveBeenCalledWith(
        'SELECT * FROM reports WHERE id = ?',
        [1]
      );
      expect(databaseService.query).toHaveBeenCalledWith('SELECT * FROM events');
      expect(result).toEqual({
        reportName: 'Test Report',
        data: mockData,
      });
    });

    it('should throw NotFoundException for non-existent report', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue(null);

      await expect(reportsService.execute(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('generate', () => {
    it('should generate user activity report', async () => {
      const generateReportDto = {
        reportType: 'user_activity',
        userId: 1,
        dateRange: '7d',
        format: 'json',
      };
      
      jest.spyOn(usersService, 'validateUserAccess').mockResolvedValue(true);
      jest.spyOn(databaseService, 'query').mockResolvedValue([
        { event_type: 'page_view', count: 10 },
        { event_type: 'click', count: 5 },
      ]);

      const result = await reportsService.generate(generateReportDto);

      expect(usersService.validateUserAccess).toHaveBeenCalledWith(1, 'reports');
      expect(result.type).toBe('user_activity');
      expect(result.data).toHaveLength(2);
      expect(result.metadata.requested_by).toBe(1);
    });

    it('should throw ForbiddenException for unauthorized user', async () => {
      const generateReportDto = {
        reportType: 'user_activity',
        userId: 1,
        dateRange: '7d',
      };
      
      jest.spyOn(usersService, 'validateUserAccess').mockResolvedValue(false);

      await expect(reportsService.generate(generateReportDto)).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException for unknown report type', async () => {
      const generateReportDto = {
        reportType: 'unknown_report',
        userId: 1,
      };
      
      jest.spyOn(usersService, 'validateUserAccess').mockResolvedValue(true);

      await expect(reportsService.generate(generateReportDto)).rejects.toThrow(NotFoundException);
    });
  });
});