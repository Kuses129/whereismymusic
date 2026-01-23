import { Injectable } from '@nestjs/common';
import {
  ArtistProfile,
  DashboardData,
  DashboardStats,
  Work,
} from '@whereismymusic/shared';
import { AcumClient } from '../clients/acum.client';
import { IfpiClient } from '../clients/ifpi.client';
import { PrismaService } from '../prisma/prisma.service';
import { ArtistProfile as PrismaArtistProfile } from '@prisma/client';

/**
 * Repository interface for artist data.
 * Fetches artist info from DB and works from external APIs.
 */
export interface IArtistRepository {
  getArtistDashboard(userId: string): Promise<DashboardData>;
  getArtistProfile(userId: string): Promise<ArtistProfile>;
  getArtistWorks(userId: string): Promise<Work[]>;
  getArtistRecordings(userId: string): Promise<Work[]>;
}

@Injectable()
export class ArtistRepository implements IArtistRepository {
  constructor(
    private readonly acumClient: AcumClient,
    private readonly ifpiClient: IfpiClient,
    private readonly prisma: PrismaService,
  ) {}

  async getArtistDashboard(userId: string): Promise<DashboardData> {
    const dbProfile = await this.getDbProfile(userId);

    // Fetch data from both sources in parallel
    const [acumData, recordings] = await Promise.all([
      dbProfile.acumId
        ? this.acumClient.getCreatorWorks(dbProfile.acumId)
        : Promise.resolve({ works: [], creator: { nameHebrew: '', nameEnglish: '' } }),
      this.fetchRecordingsMultiLang(dbProfile.ifpiNameVariants),
    ]);

    const profile: ArtistProfile = {
      id: userId,
      acumId: dbProfile.acumId || undefined,
      ifpiArtistName: dbProfile.ifpiNameVariants[0] || dbProfile.firstNameHebrew,
      nameHebrew: `${dbProfile.firstNameHebrew} ${dbProfile.lastNameHebrew}`,
      nameEnglish: dbProfile.firstNameEnglish && dbProfile.lastNameEnglish
        ? `${dbProfile.firstNameEnglish} ${dbProfile.lastNameEnglish}`
        : undefined,
      stageNameHebrew: dbProfile.stageNameHebrew || undefined,
      stageNameEnglish: dbProfile.stageNameEnglish || undefined,
    };

    const works = acumData.works;
    const stats = this.calculateStats(works, recordings, dbProfile.acumId);

    return {
      profile,
      stats,
      works,
      recordings,
      fetchedAt: new Date(),
    };
  }

  async getArtistProfile(userId: string): Promise<ArtistProfile> {
    const dbProfile = await this.getDbProfile(userId);

    let acumProfile: { joinYear?: string; profession?: string } | undefined;
    if (dbProfile.acumId) {
      try {
        const acumData = await this.acumClient.getCreatorWorks(dbProfile.acumId);
        acumProfile = acumData.creator;
      } catch {
        // ACUM fetch failed, use DB data
      }
    }

    return {
      id: userId,
      acumId: dbProfile.acumId || undefined,
      ifpiArtistName: dbProfile.ifpiNameVariants[0] || dbProfile.firstNameHebrew,
      nameHebrew: `${dbProfile.firstNameHebrew} ${dbProfile.lastNameHebrew}`,
      nameEnglish: dbProfile.firstNameEnglish && dbProfile.lastNameEnglish
        ? `${dbProfile.firstNameEnglish} ${dbProfile.lastNameEnglish}`
        : undefined,
      stageNameHebrew: dbProfile.stageNameHebrew || undefined,
      stageNameEnglish: dbProfile.stageNameEnglish || undefined,
      joinYear: acumProfile?.joinYear,
      profession: acumProfile?.profession,
    };
  }

  async getArtistWorks(userId: string): Promise<Work[]> {
    const dbProfile = await this.getDbProfile(userId);

    if (!dbProfile.acumId) {
      return [];
    }

    const acumData = await this.acumClient.getCreatorWorks(dbProfile.acumId);
    return acumData.works;
  }

  async getArtistRecordings(userId: string): Promise<Work[]> {
    const dbProfile = await this.getDbProfile(userId);
    return this.fetchRecordingsMultiLang(dbProfile.ifpiNameVariants);
  }

  private async getDbProfile(userId: string): Promise<PrismaArtistProfile> {
    const profile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new Error('Artist profile not found. Please complete onboarding.');
    }

    return profile;
  }

  /**
   * Fetch recordings using all name variants (Hebrew, English, different spellings),
   * then merge and deduplicate results.
   */
  private async fetchRecordingsMultiLang(nameVariants: string[]): Promise<Work[]> {
    if (!nameVariants || nameVariants.length === 0) {
      return [];
    }

    // Search with all name variants in parallel
    const searchPromises = nameVariants.map((name) =>
      this.ifpiClient
        .search({ artist: name })
        .then((result) => result.works)
        .catch(() => []), // Gracefully handle errors
    );

    const results = await Promise.all(searchPromises);
    const allRecordings = results.flat();

    // Deduplicate by recording title + performer combination
    return this.deduplicateRecordings(allRecordings);
  }

  /**
   * Remove duplicate recordings based on title and performer.
   */
  private deduplicateRecordings(recordings: Work[]): Work[] {
    const seen = new Set<string>();
    const unique: Work[] = [];

    for (const recording of recordings) {
      // Create a key from title and first performer
      const performerName = recording.performers[0]?.nameHebrew || '';
      const key = `${recording.titleHebrew.toLowerCase()}|${performerName.toLowerCase()}`;

      if (!seen.has(key)) {
        seen.add(key);
        unique.push(recording);
      }
    }

    return unique;
  }

  private calculateStats(
    works: Work[],
    recordings: Work[],
    acumId: string | null,
  ): DashboardStats {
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
