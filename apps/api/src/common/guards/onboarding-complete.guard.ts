import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { User } from '@prisma/client';

@Injectable()
export class OnboardingCompleteGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as User;

    if (!user) {
      return false;
    }

    if (!user.onboardingComplete) {
      throw new ForbiddenException('יש להשלים את תהליך ההרשמה תחילה');
    }

    return true;
  }
}
