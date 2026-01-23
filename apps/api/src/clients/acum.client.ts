import { Injectable } from '@nestjs/common';
import fetch from 'node-fetch';
import {
  AcumApi,
  Work,
  Creator,
  CreatorInfo,
  CreatorSearchResult,
  CreatorWorksResult,
} from '@whereismymusic/shared';

const BASE_URL = 'https://nocs.acum.org.il/acumsitesearchdb';

interface ArtistBean {
  type: string;
  number: string;
  artistHebName: string;
  artistEngName: string;
  searchTitle?: string;
  artistIsZky: boolean;
  artistZkyNumber?: string;
  artistWorkCount: string;
  artistVersionCount: string;
  artistParticiptionCount: string;
  artistType: string;
  artistSex?: string;
  artistProfession?: string;
  artistMemberType?: string;
  artistJoinYear?: string;
}

@Injectable()
export class AcumClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = BASE_URL;
  }

  async searchCreators(term: string): Promise<CreatorSearchResult> {
    const url = `${this.baseUrl}/searchdb?term=${encodeURIComponent(term)}`;

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(
        `ACUM API error: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as AcumApi.ApiResponse;

    if (data.errorCode !== 0) {
      throw new Error(`ACUM API error: ${data.errorDescription}`);
    }

    const creators: CreatorInfo[] = [];

    for (const resultType of data.data.resultTypeInfos) {
      if (resultType.resultTypeKey === 'artist' && resultType.pageResults) {
        for (const item of resultType.pageResults) {
          const artistBean = item as unknown as ArtistBean;
          creators.push({
            id: artistBean.number,
            nameHebrew: artistBean.artistHebName,
            nameEnglish: artistBean.artistEngName,
            workCount: parseInt(artistBean.artistWorkCount, 10) || 0,
            versionCount: parseInt(artistBean.artistVersionCount, 10) || 0,
            participationCount:
              parseInt(artistBean.artistParticiptionCount, 10) || 0,
            profession: artistBean.artistProfession,
            memberType: artistBean.artistMemberType,
            joinYear: artistBean.artistJoinYear,
            rawData: artistBean,
          });
        }
      }
    }

    return {
      source: 'acum',
      query: term,
      creators,
      fetchedAt: new Date(),
    };
  }

  async getCreatorWorks(creatorId: string): Promise<CreatorWorksResult> {
    const PAGE_SIZE = 10;

    const firstPageData = await this.fetchCreatorWorksPage(creatorId, 1);

    let totalCount = 0;
    const resultTypeCounts: Record<string, number> = {};

    for (const resultType of firstPageData.resultTypeInfos) {
      if (
        ['musical', 'medley', 'literal', 'translated', 'album'].includes(
          resultType.resultTypeKey,
        )
      ) {
        resultTypeCounts[resultType.resultTypeKey] = resultType.count;
        totalCount += resultType.count;
      }
    }

    let allWorks = this.extractWorks(firstPageData);

    const additionalFetches: Promise<Work[]>[] = [];

    for (const [resultTypeKey, count] of Object.entries(resultTypeCounts)) {
      const totalPages = Math.ceil(count / PAGE_SIZE);

      for (let page = 2; page <= totalPages; page++) {
        additionalFetches.push(
          this.fetchCreatorWorksPage(creatorId, page, resultTypeKey).then(
            (data) => this.extractWorks(data),
          ),
        );
      }
    }

    if (additionalFetches.length > 0) {
      const additionalResults = await Promise.all(additionalFetches);
      for (const works of additionalResults) {
        allWorks = allWorks.concat(works);
      }
    }

    const creatorInfo: CreatorInfo = {
      id: creatorId,
      nameHebrew: firstPageData.personHebName || '',
      nameEnglish: firstPageData.personEngName || '',
      workCount: totalCount,
      versionCount: 0,
      participationCount: 0,
      rawData: {
        artistIpBaseNumber: firstPageData.artistIpBaseNumber,
        artistIpnNumber: firstPageData.artistIpnNumber,
      },
    };

    return {
      source: 'acum',
      query: `creatorId:${creatorId}`,
      totalResults: totalCount,
      works: allWorks,
      creator: creatorInfo,
      fetchedAt: new Date(),
    };
  }

  private async fetchCreatorWorksPage(
    creatorId: string,
    pageNumber: number,
    resultTypeKey?: string,
  ): Promise<AcumApi.SearchDBResponse> {
    let url = `${this.baseUrl}/searchdb?creatorId=${encodeURIComponent(creatorId)}&pageNumber=${pageNumber}`;

    if (resultTypeKey) {
      url += `&resultTypeKey=${resultTypeKey}`;
    }

    const response = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'Accept-Language': 'he-IL,he;q=0.9,en;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(
        `ACUM API error: ${response.status} ${response.statusText}`,
      );
    }

    const data = (await response.json()) as AcumApi.ApiResponse;

    if (data.errorCode !== 0) {
      throw new Error(`ACUM API error: ${data.errorDescription}`);
    }

    return data.data;
  }

  private extractWorks(data: AcumApi.SearchDBResponse): Work[] {
    const works: Work[] = [];

    for (const resultType of data.resultTypeInfos) {
      if (!resultType.pageResults) continue;

      if (
        ['musical', 'medley', 'literal', 'translated', 'album'].includes(
          resultType.resultTypeKey,
        )
      ) {
        for (const workBean of resultType.pageResults) {
          works.push(this.transformWork(workBean, resultType.resultTypeKey));
        }
      }
    }

    return works;
  }

  private transformWork(workBean: AcumApi.WorkBean, resultType?: string): Work {
    const creators: Creator[] = [];
    const performers: Creator[] = [];

    if (workBean.authors) {
      for (const author of workBean.authors) {
        creators.push({
          nameHebrew: author.creatorHebName,
          nameEnglish: author.creatorEngName,
          id: author.creatorIpBaseNumber,
          role: 'author',
        });
      }
    }

    if (workBean.composers) {
      for (const composer of workBean.composers) {
        const existingCreator = creators.find(
          (c) => c.id === composer.creatorIpBaseNumber,
        );
        if (!existingCreator) {
          creators.push({
            nameHebrew: composer.creatorHebName,
            nameEnglish: composer.creatorEngName,
            id: composer.creatorIpBaseNumber,
            role: 'composer',
          });
        }
      }
    }

    if (workBean.arrangers) {
      for (const arranger of workBean.arrangers) {
        const existingCreator = creators.find(
          (c) => c.id === arranger.creatorIpBaseNumber,
        );
        if (!existingCreator) {
          creators.push({
            nameHebrew: arranger.creatorHebName,
            nameEnglish: arranger.creatorEngName,
            id: arranger.creatorIpBaseNumber,
            role: 'arranger',
          });
        }
      }
    }

    if (workBean.performer) {
      performers.push({
        nameHebrew: workBean.performer.performerHebName,
        nameEnglish: workBean.performer.performerEngName,
        id: workBean.performer.number,
        role: 'performer',
      });
    }

    return {
      id:
        workBean.fullWorkId ||
        workBean.work_id ||
        workBean.workNumber ||
        'unknown',
      source: 'acum',
      titleHebrew: workBean.workHebName || workBean.searchTitle || '',
      titleEnglish: workBean.workEngName || undefined,
      alternativeTitle: workBean.searchTitle,
      registrationDate: workBean.registration_date || undefined,
      publicationDate: workBean.publication_date || undefined,
      duration: workBean.time || undefined,
      creators,
      performers,
      versionCount: workBean.workVersions
        ? parseInt(workBean.workVersions.total, 10)
        : undefined,
      albumCount: workBean.workAlbums
        ? parseInt(workBean.workAlbums.total, 10)
        : undefined,
      pool: workBean.pool ? this.getPoolName(workBean.pool) : undefined,
      rawData: { ...workBean, resultType },
    };
  }

  private getPoolName(pool: string): string {
    switch (pool) {
      case '1':
        return 'ACUM Local';
      case '2':
        return 'ACUM Foreign';
      default:
        return `Unknown (${pool})`;
    }
  }
}
