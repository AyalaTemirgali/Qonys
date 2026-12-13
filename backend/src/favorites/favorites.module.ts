import { Module } from '@nestjs/common';

import { FavoritesService } from './favorites.service';
import { FavoritesController } from './favorites.controller';

import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    AuthModule,
    StorageModule,
  ],

  controllers: [
    FavoritesController,
  ],

  providers: [
    FavoritesService,
  ],

  exports: [
    FavoritesService,
  ],
})
export class FavoritesModule {}