import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ArtistRepository } from './artist.repository';
import { AcumClient } from '../clients/acum.client';
import { IfpiClient } from '../clients/ifpi.client';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, ArtistRepository, AcumClient, IfpiClient],
})
export class DashboardModule {}
