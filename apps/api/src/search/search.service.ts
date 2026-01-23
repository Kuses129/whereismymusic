import { Injectable } from '@nestjs/common';
import { AcumClient, IfpiClient } from '../clients';
import {
  CreatorSearchResult,
  CreatorWorksResult,
  SearchResult,
} from '@whereismymusic/shared';

@Injectable()
export class SearchService {
  constructor(
    private readonly acumClient: AcumClient,
    private readonly ifpiClient: IfpiClient,
  ) {}

  async searchCreators(term: string): Promise<CreatorSearchResult> {
    return this.acumClient.searchCreators(term);
  }

  async getCreatorWorks(creatorId: string): Promise<CreatorWorksResult> {
    return this.acumClient.getCreatorWorks(creatorId);
  }

  async searchRecordings(params: {
    artist?: string;
    song?: string;
    album?: string;
  }): Promise<SearchResult> {
    return this.ifpiClient.search(params);
  }
}
