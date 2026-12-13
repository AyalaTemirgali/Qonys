import { Module } from '@nestjs/common';

import { ModerationController } from './moderation.controller';
import { ModerationService } from './moderation.service';

import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    AuthModule,
    StorageModule,
  ],

  controllers: [
    ModerationController,
  ],

  providers: [
    ModerationService,
  ],
})
export class ModerationModule {}