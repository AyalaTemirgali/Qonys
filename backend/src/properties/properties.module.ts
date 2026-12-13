import { Module } from '@nestjs/common';

import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    AuthModule,
    StorageModule,
  ],

  controllers: [
    PropertiesController,
  ],

  providers: [
    PropertiesService,
  ],

  exports: [
    PropertiesService,
  ],
})
export class PropertiesModule {}