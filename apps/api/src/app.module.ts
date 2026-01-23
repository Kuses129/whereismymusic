import { Module } from '@nestjs/common';
import { SearchModule } from './search/search.module';
import { DashboardModule } from './dashboard/dashboard.module';

@Module({
  imports: [SearchModule, DashboardModule],
})
export class AppModule {}
