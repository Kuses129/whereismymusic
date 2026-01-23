import { Controller, Get, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { JwtAuthGuard } from '../auth/guards';
import { OnboardingCompleteGuard } from '../common/guards';
import { CurrentUser } from '../auth/decorators';
import { User } from '@prisma/client';

@Controller('dashboard')
@UseGuards(JwtAuthGuard, OnboardingCompleteGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  async getDashboard(@CurrentUser() user: User) {
    return this.dashboardService.getDashboard(user.id);
  }

  @Get('profile')
  async getProfile(@CurrentUser() user: User) {
    return this.dashboardService.getProfile(user.id);
  }

  @Get('works')
  async getWorks(@CurrentUser() user: User) {
    return this.dashboardService.getWorks(user.id);
  }

  @Get('recordings')
  async getRecordings(@CurrentUser() user: User) {
    return this.dashboardService.getRecordings(user.id);
  }
}
