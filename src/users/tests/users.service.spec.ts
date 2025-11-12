import { Test } from '@nestjs/testing';
import { UsersService } from '../users.service';
import { DatabaseService } from '../../../shared/database/database.service';
import { ConflictException } from '@nestjs/common';

describe('UsersService', () => {
  let usersService: UsersService;
  let databaseService: DatabaseService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: DatabaseService,
          useValue: {
            run: jest.fn(),
            get: jest.fn(),
            query: jest.fn(),
          },
        },
      ],
    }).compile();

    usersService = moduleRef.get<UsersService>(UsersService);
    databaseService = moduleRef.get<DatabaseService>(DatabaseService);
  });

  describe('create', () => {
    it('should create a user successfully', async () => {
      const createUserDto = { 
        email: 'test@company.com', 
        planType: 'basic' 
      };
      
      jest.spyOn(databaseService, 'run').mockResolvedValue({ id: 1 });

      const result = await usersService.create(createUserDto);

      expect(databaseService.run).toHaveBeenCalledWith(
        'INSERT INTO users (email, plan_type) VALUES (?, ?)',
        ['test@company.com', 'basic']
      );
      expect(result).toEqual({
        id: 1,
        email: 'test@company.com',
        planType: 'basic',
        createdAt: expect.any(String),
      });
    });

    it('should throw ConflictException for duplicate email', async () => {
      const createUserDto = { 
        email: 'duplicate@company.com', 
        planType: 'basic' 
      };
      
      jest.spyOn(databaseService, 'run').mockRejectedValue(
        new Error('UNIQUE constraint failed: users.email')
      );

      await expect(usersService.create(createUserDto)).rejects.toThrow(
        ConflictException
      );
    });
  });

  describe('findOne', () => {
    it('should return a user by id', async () => {
      const mockUser = {
        id: 1,
        email: 'test@company.com',
        planType: 'basic',
        createdAt: '2024-01-01T00:00:00.000Z'
      };
      
      jest.spyOn(databaseService, 'get').mockResolvedValue(mockUser);

      const result = await usersService.findOne(1);

      expect(databaseService.get).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE id = ?',
        [1]
      );
      expect(result).toEqual(mockUser);
    });

    it('should return null for non-existent user', async () => {
      jest.spyOn(databaseService, 'get').mockResolvedValue(null);

      const result = await usersService.findOne(999);

      expect(result).toBeNull();
    });
  });

  describe('getUserAnalytics', () => {
    it('should return user analytics', async () => {
      const mockAnalytics = [
        { id: 1, email: 'user1@test.com', plan_type: 'basic', event_count: 5 },
        { id: 2, email: 'user2@test.com', plan_type: 'enterprise', event_count: 15 },
      ];
      
      jest.spyOn(databaseService, 'query').mockResolvedValue(mockAnalytics);

      const result = await usersService.getUserAnalytics();

      expect(databaseService.query).toHaveBeenCalledWith(`
      SELECT u.id, u.email, u.plan_type, COUNT(e.id) as event_count 
      FROM users u 
      LEFT JOIN events e ON u.id = e.user_id 
      GROUP BY u.id
    `);
      expect(result).toEqual(mockAnalytics);
    });
  });

  describe('validateUserAccess', () => {
    it('should return true for enterprise user accessing reports', async () => {
      const enterpriseUser = {
        id: 1,
        email: 'admin@company.com',
        planType: 'enterprise',
        createdAt: '2024-01-01T00:00:00.000Z'
      };
      
      jest.spyOn(usersService, 'findOne').mockResolvedValue(enterpriseUser);

      const result = await usersService.validateUserAccess(1, 'reports');

      expect(result).toBe(true);
    });

    it('should return false for basic user accessing reports', async () => {
      const basicUser = {
        id: 2,
        email: 'user@company.com',
        planType: 'basic',
        createdAt: '2024-01-01T00:00:00.000Z'
      };
      
      jest.spyOn(usersService, 'findOne').mockResolvedValue(basicUser);

      const result = await usersService.validateUserAccess(2, 'reports');

      expect(result).toBe(false);
    });

    it('should return false for non-existent user', async () => {
      jest.spyOn(usersService, 'findOne').mockResolvedValue(null);

      const result = await usersService.validateUserAccess(999, 'reports');

      expect(result).toBe(false);
    });
  });
});