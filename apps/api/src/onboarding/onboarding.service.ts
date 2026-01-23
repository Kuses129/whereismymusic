import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AcumClient } from '../clients/acum.client';
import { IfpiClient } from '../clients/ifpi.client';
import { CreateArtistProfileDto } from './dto';
import { User } from '@prisma/client';

@Injectable()
export class OnboardingService {
  constructor(
    private prisma: PrismaService,
    private acumClient: AcumClient,
    private ifpiClient: IfpiClient,
  ) {}

  async getStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      throw new BadRequestException('משתמש לא נמצא');
    }

    return {
      onboardingComplete: user.onboardingComplete,
      hasProfile: !!user.profile,
      hasAcumId: !!user.profile?.acumId,
      hasIfpiVariants: (user.profile?.ifpiNameVariants?.length ?? 0) > 0,
    };
  }

  async createProfile(userId: string, dto: CreateArtistProfileDto) {
    const existingProfile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      // Update existing profile
      return this.prisma.artistProfile.update({
        where: { userId },
        data: {
          firstNameHebrew: dto.firstNameHebrew,
          lastNameHebrew: dto.lastNameHebrew,
          stageNameHebrew: dto.stageNameHebrew,
          firstNameEnglish: dto.firstNameEnglish,
          lastNameEnglish: dto.lastNameEnglish,
          stageNameEnglish: dto.stageNameEnglish,
        },
      });
    }

    return this.prisma.artistProfile.create({
      data: {
        userId,
        firstNameHebrew: dto.firstNameHebrew,
        lastNameHebrew: dto.lastNameHebrew,
        stageNameHebrew: dto.stageNameHebrew,
        firstNameEnglish: dto.firstNameEnglish,
        lastNameEnglish: dto.lastNameEnglish,
        stageNameEnglish: dto.stageNameEnglish,
      },
    });
  }

  async searchAcum(name: string) {
    const result = await this.acumClient.searchCreators(name);
    return {
      creators: result.creators,
      query: result.query,
    };
  }

  async linkAcum(userId: string, acumId: string) {
    const profile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new BadRequestException('יש ליצור פרופיל אמן תחילה');
    }

    return this.prisma.artistProfile.update({
      where: { userId },
      data: { acumId },
    });
  }

  async searchIfpi(artist: string) {
    const result = await this.ifpiClient.search({ artist });
    return {
      recordings: result.works,
      query: result.query,
      totalResults: result.totalResults,
    };
  }

  async confirmIfpi(userId: string, nameVariants: string[]) {
    const profile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new BadRequestException('יש ליצור פרופיל אמן תחילה');
    }

    // Update profile with IFPI name variants
    await this.prisma.artistProfile.update({
      where: { userId },
      data: { ifpiNameVariants: nameVariants },
    });

    // Mark onboarding as complete
    await this.prisma.user.update({
      where: { id: userId },
      data: { onboardingComplete: true },
    });

    return { message: 'תהליך ההרשמה הושלם בהצלחה' };
  }

  async generateIfpiVariants(userId: string): Promise<string[]> {
    const profile = await this.prisma.artistProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      return [];
    }

    const variants: string[] = [];

    // Hebrew full name
    const hebrewFullName = `${profile.firstNameHebrew} ${profile.lastNameHebrew}`;
    variants.push(hebrewFullName);

    // Hebrew stage name if exists
    if (profile.stageNameHebrew) {
      variants.push(profile.stageNameHebrew);
    }

    // English full name if exists
    if (profile.firstNameEnglish && profile.lastNameEnglish) {
      variants.push(`${profile.firstNameEnglish} ${profile.lastNameEnglish}`);
    }

    // English stage name if exists
    if (profile.stageNameEnglish) {
      variants.push(profile.stageNameEnglish);
    }

    return [...new Set(variants)]; // Remove duplicates
  }
}
