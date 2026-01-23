import { Controller, Get, Param, Query } from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchCreatorsDto, SearchRecordingsDto } from './dto/search.dto';

@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Get('creators')
  async searchCreators(@Query() dto: SearchCreatorsDto) {
    return this.searchService.searchCreators(dto.q);
  }

  @Get('works/:creatorId')
  async getCreatorWorks(@Param('creatorId') creatorId: string) {
    return this.searchService.getCreatorWorks(creatorId);
  }

  @Get('recordings')
  async searchRecordings(@Query() dto: SearchRecordingsDto) {
    return this.searchService.searchRecordings({
      artist: dto.artist,
      song: dto.song,
      album: dto.album,
    });
  }
}
