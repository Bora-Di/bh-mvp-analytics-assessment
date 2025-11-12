import { Injectable, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../shared/database/database.service';
import { CreateUserDto } from './dto/create-user.dto';
import { User, PlanType } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(private databaseService: DatabaseService) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    try {
      const result = await this.databaseService.run(
        'INSERT INTO users (email, plan_type) VALUES (?, ?)',
        [createUserDto.email, createUserDto.planType]
      );

      return {
        id: result.id,
        email: createUserDto.email,
        planType: createUserDto.planType,
        createdAt: new Date().toISOString(),
      };
    } catch (error) {
      if (error.message.includes('UNIQUE constraint failed')) {
        throw new ConflictException('User with this email already exists');
      }
      throw error;
    }
  }

  async findAll(): Promise<User[]> {
    return this.databaseService.query<User>('SELECT * FROM users');
  }

  async findOne(id: number): Promise<User | null> {
    return this.databaseService.get<User>('SELECT * FROM users WHERE id = ?', [id]);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.databaseService.get<User>('SELECT * FROM users WHERE email = ?', [email]);
  }

  async getUserAnalytics(): Promise<any[]> {
    return this.databaseService.query(`
      SELECT u.id, u.email, u.plan_type, COUNT(e.id) as event_count 
      FROM users u 
      LEFT JOIN events e ON u.id = e.user_id 
      GROUP BY u.id
    `);
  }

  async validateUserAccess(userId: number, resource: string): Promise<boolean> {
    const user = await this.findOne(userId);
    if (!user) return false;

    const accessRules = {
      reports: user.planType !== 'basic',
      analytics: user.planType !== 'basic',
      admin: user.planType === 'enterprise',
    };

    return accessRules[resource] || false;
  }
}