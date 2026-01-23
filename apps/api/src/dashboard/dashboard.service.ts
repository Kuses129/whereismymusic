import { Injectable } from '@nestjs/common';
import {
  ArtistProfile,
  DashboardData,
  Work,
} from '@whereismymusic/shared';
import { ArtistRepository } from './artist.repository';

@Injectable()
export class DashboardService {
  constructor(private readonly artistRepository: ArtistRepository) {}

  async getDashboard(artistId: string): Promise<DashboardData> {
    return this.artistRepository.getArtistDashboard(artistId);
  }

  async getProfile(artistId: string): Promise<ArtistProfile> {
    return this.artistRepository.getArtistProfile(artistId);
  }

  async getWorks(artistId: string): Promise<Work[]> {
    return this.artistRepository.getArtistWorks(artistId);
  }

  async getRecordings(artistId: string): Promise<Work[]> {
    return this.artistRepository.getArtistRecordings(artistId);
  }
}
