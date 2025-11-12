import { Injectable, Inject } from '@nestjs/common';
import { DatabaseService } from '../shared/database/database.service';
import { EventsService } from '../events/events.service';

@Injectable()
export class AnalyticsService {
  constructor(
    private databaseService: DatabaseService,
    @Inject(EventsService) private eventsService: EventsService,
  ) {}

  async getDashboardStats(dateRange?: string) {
    const [totalUsers, totalEvents, topEvents] = await Promise.all([
      this.getTotalUsers(),
      this.getTotalEvents(),
      this.getTopEvents(),
    ]);

    return {
      totalUsers,
      totalEvents,
      topEvents,
      dateRange,
    };
  }

  async getUserMetrics(userId: number, metricType: string) {
    const result = await this.databaseService.get<{ count: number }>(
      'SELECT COUNT(*) as count FROM events WHERE user_id = ? AND event_type = ?',
      [userId, metricType]
    );

    return result?.count || 0;
  }

  async calculateMetrics(metricType: string, params: any) {
    switch (metricType) {
      case 'retention':
        return this.calculateRetentionMetrics();
      case 'engagement':
        return this.calculateEngagementMetrics();
      case 'conversion':
        return this.calculateConversionMetrics();
      default:
        throw new Error(`Unknown metric type: ${metricType}`);
    }
  }

  async calculateRetentionRate(startDate: string, endDate: string) {
    const result = await this.databaseService.get<{ returning_users: number }>(`
      SELECT COUNT(DISTINCT user_id) as returning_users 
      FROM events 
      WHERE timestamp BETWEEN ? AND ?
      AND user_id IN (
        SELECT DISTINCT user_id FROM events 
        WHERE timestamp < ?
      )
    `, [startDate, endDate, startDate]);

    return result?.returning_users || 0;
  }

  private async getTotalUsers(): Promise<number> {
    const result = await this.databaseService.get<{ count: number }>('SELECT COUNT(*) as count FROM users');
    return result?.count || 0;
  }

  private async getTotalEvents(): Promise<number> {
    const result = await this.databaseService.get<{ count: number }>('SELECT COUNT(*) as count FROM events');
    return result?.count || 0;
  }

  private async getTopEvents(limit: number = 5) {
    return this.eventsService.getTopEvents(limit);
  }

  private async calculateRetentionMetrics() {
    const [weeklyUsers, monthlyUsers] = await Promise.all([
      this.databaseService.get<{ users: number }>(
        `SELECT COUNT(DISTINCT user_id) as users FROM events WHERE timestamp >= datetime('now', '-7 days')`
      ),
      this.databaseService.get<{ users: number }>(
        `SELECT COUNT(DISTINCT user_id) as users FROM events WHERE timestamp >= datetime('now', '-30 days')`
      ),
    ]);

    const weekly = weeklyUsers?.users || 0;
    const monthly = monthlyUsers?.users || 0;
    const retention = monthly > 0 ? (weekly / monthly * 100) : 0;

    return {
      weekly,
      monthly,
      retention: retention.toFixed(2),
    };
  }

  private async calculateEngagementMetrics() {
    const result = await this.databaseService.get<{ avg_events: number }>(`
      SELECT AVG(event_count) as avg_events 
      FROM (SELECT user_id, COUNT(*) as event_count FROM events GROUP BY user_id)
    `);

    return {
      average_events_per_user: result?.avg_events || 0,
    };
  }

  private async calculateConversionMetrics() {
    const [signups, pageViews] = await Promise.all([
      this.databaseService.get<{ count: number }>(`SELECT COUNT(*) as count FROM events WHERE event_type = 'signup'`),
      this.databaseService.get<{ count: number }>(`SELECT COUNT(*) as count FROM events WHERE event_type = 'page_view'`),
    ]);

    const signupsCount = signups?.count || 0;
    const pageViewsCount = pageViews?.count || 0;
    const conversionRate = pageViewsCount > 0 ? (signupsCount / pageViewsCount * 100) : 0;

    return {
      signups: signupsCount,
      page_views: pageViewsCount,
      conversion_rate: conversionRate.toFixed(2),
    };
  }
}