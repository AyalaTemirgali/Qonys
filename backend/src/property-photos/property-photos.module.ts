import { Module } from '@nestjs/common';

import { PropertyPhotosController } from './property-photos.controller';
import { PropertyPhotosService } from './property-photos.service';

import { StorageModule } from '../storage/storage.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    StorageModule,
    AuthModule,
  ],
  controllers: [
    PropertyPhotosController,
  ],
  providers: [
    PropertyPhotosService,
  ],
})
export class PropertyPhotosModule {}