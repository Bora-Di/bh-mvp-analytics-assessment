import { Controller, Get, Query, Param, ParseIntPipe } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { MetricsQueryDto } from './dto/metrics-query.dto';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('dashboard')
  getDashboard(@Query() query: MetricsQueryDto) {
    return this.analyticsService.getDashboardStats(query.dateRange);
  }

  @Get('metrics/:type')
  calculateMetrics(@Param('type') type: string, @Query() params: MetricsQueryDto) {
    return this.analyticsService.calculateMetrics(type, params);
  }

  @Get('user_metrics/:user_id')
  getUserMetrics(
    @Param('user_id', ParseIntPipe) userId: number,
    @Query('metric_type') metricType: string,
  ) {
    return this.analyticsService.getUserMetrics(userId, metricType);
  }

  @Get('retention_analysis')
  getRetentionData(@Query() query: MetricsQueryDto) {
    if (!query.start_date || !query.end_date) {
      throw new Error('start_date and end_date are required');
    }
    return this.analyticsService.calculateRetentionRate(query.start_date, query.end_date);
  }
}