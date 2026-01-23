import {
  Controller,
  Get,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import {
  CreateArtistProfileDto,
  LinkAcumDto,
  SearchAcumDto,
  SearchIfpiDto,
  ConfirmIfpiDto,
} from './dto';
import { JwtAuthGuard } from '../auth/guards';
import { CurrentUser } from '../auth/decorators';
import { User } from '@prisma/client';

@Controller('onboarding')
@UseGuards(JwtAuthGuard)
export class OnboardingController {
  constructor(private onboardingService: OnboardingService) {}

  @Get('status')
  async getStatus(@CurrentUser() user: User) {
    return this.onboardingService.getStatus(user.id);
  }

  @Post('profile')
  async createProfile(
    @CurrentUser() user: User,
    @Body() dto: CreateArtistProfileDto,
  ) {
    return this.onboardingService.createProfile(user.id, dto);
  }

  @Post('search-acum')
  @HttpCode(HttpStatus.OK)
  async searchAcum(@Body() dto: SearchAcumDto) {
    return this.onboardingService.searchAcum(dto.name);
  }

  @Post('link-acum')
  @HttpCode(HttpStatus.OK)
  async linkAcum(@CurrentUser() user: User, @Body() dto: LinkAcumDto) {
    return this.onboardingService.linkAcum(user.id, dto.acumId);
  }

  @Post('search-ifpi')
  @HttpCode(HttpStatus.OK)
  async searchIfpi(@Body() dto: SearchIfpiDto) {
    return this.onboardingService.searchIfpi(dto.artist || '');
  }

  @Post('confirm-ifpi')
  @HttpCode(HttpStatus.OK)
  async confirmIfpi(@CurrentUser() user: User, @Body() dto: ConfirmIfpiDto) {
    return this.onboardingService.confirmIfpi(user.id, dto.nameVariants);
  }

  @Get('ifpi-variants')
  async getIfpiVariants(@CurrentUser() user: User) {
    const variants = await this.onboardingService.generateIfpiVariants(user.id);
    return { variants };
  }
}
