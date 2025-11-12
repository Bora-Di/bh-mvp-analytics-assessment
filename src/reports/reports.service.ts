import { Injectable, ForbiddenException, NotFoundException, Inject } from '@nestjs/common';
import { DatabaseService } from '../shared/database/database.service';
import { UsersService } from '../users/users.service';
import { CreateReportDto, GenerateReportDto } from './dto/create-report.dto';
import { Report } from './entities/report.entity';

@Injectable()
export class ReportsService {
  constructor(
    private databaseService: DatabaseService,
    @Inject(UsersService) private usersService: UsersService,
  ) {}

  async create(createReportDto: CreateReportDto): Promise<Report> {
    const result = await this.databaseService.run(
      `INSERT INTO reports (name, query_sql, created_by, is_public) 
       VALUES (?, ?, ?, ?)`,
      [
        createReportDto.name,
        createReportDto.querySql,
        createReportDto.createdBy,
        createReportDto.isPublic ? 1 : 0,
      ]
    );

    return {
      id: result.id,
      name: createReportDto.name,
      querySql: createReportDto.querySql,
      createdBy: createReportDto.createdBy,
      createdAt: new Date().toISOString(),
      isPublic: createReportDto.isPublic,
    };
  }

  async execute(id: number): Promise<{ reportName: string; data: any[] }> {
    const report = await this.databaseService.get<Report>(
      'SELECT * FROM reports WHERE id = ?',
      [id]
    );

    if (!report) {
      throw new NotFoundException('Report not found');
    }

    const data = await this.databaseService.query(report.querySql);
    return { reportName: report.name, data };
  }

  async generate(generateReportDto: GenerateReportDto) {
    const startTime = Date.now();
    
    const hasAccess = await this.usersService.validateUserAccess(generateReportDto.userId, 'reports');
    if (!hasAccess) {
      throw new ForbiddenException('Access denied');
    }

    let result: any;
    
    switch (generateReportDto.reportType) {
      case 'user_activity':
        result = await this.generateUserActivityReport(generateReportDto.userId);
        break;
      case 'daily_summary':
        result = await this.generateDailySummaryReport(generateReportDto.dateRange);
        break;
      case 'user_engagement':
        result = await this.generateUserEngagementReport();
        break;
      default:
        throw new NotFoundException('Unknown report type');
    }

    const duration = Date.now() - startTime;

    return {
      ...result,
      metadata: {
        generated_at: new Date().toISOString(),
        generation_time_ms: duration,
        requested_by: generateReportDto.userId,
        format: generateReportDto.format,
      },
    };
  }

  private async generateUserActivityReport(userId: number) {
    const data = await this.databaseService.query(`
      SELECT event_type, COUNT(*) as count 
      FROM events 
      WHERE user_id = ? 
      GROUP BY event_type
    `, [userId]);

    const formatted = data.map((r: any) => `${r.event_type}: ${r.count} events`).join('\n');
    const htmlReport = `<html><body><h1>User Activity Report</h1><pre>${formatted}</pre></body></html>`;
    const csvData = 'Event Type,Count\n' + data.map((r: any) => `${r.event_type},${r.count}`).join('\n');

    return {
      type: 'user_activity',
      data,
      formatted,
      html: htmlReport,
      csv: csvData,
    };
  }

  private async generateDailySummaryReport(dateRange?: string) {
    const data = await this.databaseService.query(`
      SELECT DATE(timestamp) as date, COUNT(*) as events 
      FROM events 
      GROUP BY DATE(timestamp) 
      ORDER BY date DESC
    `);

    const formatted = data.map((r: any) => `${r.date}: ${r.events} events`).join('\n');
    const total = data.reduce((sum: number, r: any) => sum + r.events, 0);
    const average = (total / data.length).toFixed(2);

    return {
      type: 'daily_summary',
      data,
      formatted,
      summary: `Total: ${total} events, Average: ${average} events/day`,
    };
  }

  private async generateUserEngagementReport() {
    const data = await this.databaseService.query(`
      SELECT u.email, COUNT(e.id) as events, u.plan_type 
      FROM users u 
      LEFT JOIN events e ON u.id = e.user_id 
      GROUP BY u.id
    `);

    const formatted = data.map((r: any) => `${r.email} (${r.plan_type}): ${r.events} events`).join('\n');
    const highEngagement = data.filter((r: any) => r.events > 10);
    const lowEngagement = data.filter((r: any) => r.events <= 2);

    return {
      type: 'user_engagement',
      data,
      formatted,
      insights: {
        high_engagement_users: highEngagement.length,
        low_engagement_users: lowEngagement.length,
        total_users: data.length,
      },
    };
  }
}