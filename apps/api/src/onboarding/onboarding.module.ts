import { Module } from '@nestjs/common';
import { OnboardingController } from './onboarding.controller';
import { OnboardingService } from './onboarding.service';
import { AcumClient, IfpiClient } from '../clients';

@Module({
  controllers: [OnboardingController],
  providers: [OnboardingService, AcumClient, IfpiClient],
})
export class OnboardingModule {}
