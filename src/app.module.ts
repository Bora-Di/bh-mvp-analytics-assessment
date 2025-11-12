import { Module } from '@nestjs/common';
import { DatabaseModule } from './shared/database/database.module';
import { UsersModule } from './users/users.module';
import { EventsModule } from './events/events.module';
import { ReportsModule } from './reports/reports.module';
import { AnalyticsModule } from './analytics/analytics.module';

@Module({
  imports: [
    DatabaseModule,
    UsersModule,
    EventsModule,
    ReportsModule,
    AnalyticsModule,
  ],
})
export class AppModule {}