import { Injectable } from '@nestjs/common';
import {
  ArtistProfile,
  DashboardData,
  DashboardStats,
  Work,
} from '@whereismymusic/shared';
import { AcumClient } from '../clients/acum.client';
import { IfpiClient } from '../clients/ifpi.client';

/**
 * Repository interface for artist data.
 * Currently fetches from external APIs, but can be swapped for DB access later.
 */
export interface IArtistRepository {
  getArtistDashboard(artistId: string): Promise<DashboardData>;
  getArtistProfile(artistId: string): Promise<ArtistProfile>;
  getArtistWorks(artistId: string): Promise<Work[]>;
  getArtistRecordings(artistId: string): Promise<Work[]>;
}

@Injectable()
export class ArtistRepository implements IArtistRepository {
  // Hardcoded artist mapping - will come from DB later
  private readonly artistMappings: Record<
    string,
    { acumId: string; ifpiArtistName: string }
  > = {
    // אורי כל טוב - our demo user
    'uri-koltov': {
      acumId: 'I-006432888-5',
      ifpiArtistName: 'אורי כל טוב',
    },
  };

  constructor(
    private readonly acumClient: AcumClient,
    private readonly ifpiClient: IfpiClient,
  ) {}

  async getArtistDashboard(artistId: string): Promise<DashboardData> {
    const mapping = this.artistMappings[artistId];
    if (!mapping) {
      throw new Error(`Artist not found: ${artistId}`);
    }

    // Fetch data from both sources in parallel
    const [acumData, ifpiData] = await Promise.all([
      this.acumClient.getCreatorWorks(mapping.acumId),
      this.ifpiClient.search({ artist: mapping.ifpiArtistName }),
    ]);

    const profile: ArtistProfile = {
      id: artistId,
      acumId: mapping.acumId,
      ifpiArtistName: mapping.ifpiArtistName,
      nameHebrew: acumData.creator.nameHebrew,
      nameEnglish: acumData.creator.nameEnglish,
      joinYear: acumData.creator.joinYear,
      profession: acumData.creator.profession,
    };

    const works = acumData.works;
    const recordings = ifpiData.works;

    const stats = this.calculateStats(works, recordings, artistId);

    return {
      profile,
      stats,
      works,
      recordings,
      fetchedAt: new Date(),
    };
  }

  async getArtistProfile(artistId: string): Promise<ArtistProfile> {
    const mapping = this.artistMappings[artistId];
    if (!mapping) {
      throw new Error(`Artist not found: ${artistId}`);
    }

    const acumData = await this.acumClient.getCreatorWorks(mapping.acumId);

    return {
      id: artistId,
      acumId: mapping.acumId,
      ifpiArtistName: mapping.ifpiArtistName,
      nameHebrew: acumData.creator.nameHebrew,
      nameEnglish: acumData.creator.nameEnglish,
      joinYear: acumData.creator.joinYear,
      profession: acumData.creator.profession,
    };
  }

  async getArtistWorks(artistId: string): Promise<Work[]> {
    const mapping = this.artistMappings[artistId];
    if (!mapping) {
      throw new Error(`Artist not found: ${artistId}`);
    }

    const acumData = await this.acumClient.getCreatorWorks(mapping.acumId);
    return acumData.works;
  }

  async getArtistRecordings(artistId: string): Promise<Work[]> {
    const mapping = this.artistMappings[artistId];
    if (!mapping) {
      throw new Error(`Artist not found: ${artistId}`);
    }

    const ifpiData = await this.ifpiClient.search({
      artist: mapping.ifpiArtistName,
    });
    return ifpiData.works;
  }

  private calculateStats(
    works: Work[],
    recordings: Work[],
    artistId: string,
  ): DashboardStats {
    const mapping = this.artistMappings[artistId];
    const acumId = mapping?.acumId;

    // Count works by role (where this artist is the creator)
    const worksByRole = { author: 0, composer: 0, arranger: 0 };
    for (const work of works) {
      for (const creator of work.creators) {
        if (creator.id === acumId || !acumId) {
          if (creator.role === 'author') worksByRole.author++;
          if (creator.role === 'composer') worksByRole.composer++;
          if (creator.role === 'arranger') worksByRole.arranger++;
        }
      }
    }

    // Count works by pool
    const worksByPool: Record<string, number> = {};
    for (const work of works) {
      const pool = work.pool || 'Unknown';
      worksByPool[pool] = (worksByPool[pool] || 0) + 1;
    }

    // Count works by year
    const worksByYear: Record<string, number> = {};
    for (const work of works) {
      const date = work.publicationDate || work.registrationDate;
      if (date) {
        // Extract year from date string (format: DD/MM/YYYY or similar)
        const yearMatch = date.match(/(\d{4})/);
        if (yearMatch) {
          const year = yearMatch[1];
          worksByYear[year] = (worksByYear[year] || 0) + 1;
        }
      }
    }

    // Get recent works (last 5 by registration date)
    const recentWorks = [...works]
      .sort((a, b) => {
        const dateA = a.registrationDate || '';
        const dateB = b.registrationDate || '';
        return dateB.localeCompare(dateA);
      })
      .slice(0, 5);

    return {
      totalWorks: works.length,
      totalRecordings: recordings.length,
      worksByRole,
      worksByPool,
      worksByYear,
      recentWorks,
    };
  }
}
