import { Controller, Get, Param } from '@nestjs/common';
import { DashboardService } from './dashboard.service';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  /**
   * Get full dashboard data for the logged-in artist.
   * For now, we use a hardcoded artist ID - will come from auth later.
   */
  @Get()
  async getDashboard() {
    // Hardcoded for now - will come from JWT/session later
    const artistId = 'uri-koltov';
    return this.dashboardService.getDashboard(artistId);
  }

  @Get('profile')
  async getProfile() {
    const artistId = 'uri-koltov';
    return this.dashboardService.getProfile(artistId);
  }

  @Get('works')
  async getWorks() {
    const artistId = 'uri-koltov';
    return this.dashboardService.getWorks(artistId);
  }

  @Get('recordings')
  async getRecordings() {
    const artistId = 'uri-koltov';
    return this.dashboardService.getRecordings(artistId);
  }
}
