import { Module } from '@nestjs/common';

import { ViewingsService } from './viewings.service';
import { ViewingsController } from './viewings.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    AuthModule,
  ],

  controllers: [
    ViewingsController,
  ],

  providers: [
    ViewingsService,
  ],

  exports: [
    ViewingsService,
  ],
})
export class ViewingsModule {}