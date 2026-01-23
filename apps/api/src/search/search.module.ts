import { Module } from '@nestjs/common';
import { SearchController } from './search.controller';
import { SearchService } from './search.service';
import { AcumClient, IfpiClient } from '../clients';

@Module({
  controllers: [SearchController],
  providers: [SearchService, AcumClient, IfpiClient],
})
export class SearchModule {}
