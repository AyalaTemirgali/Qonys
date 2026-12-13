import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { PropertiesModule } from './properties/properties.module';
import { StorageModule } from './storage/storage.module';
import { PropertyPhotosModule } from './property-photos/property-photos.module';
import { ModerationModule } from './moderation/moderation.module';
import { FavoritesModule } from './favorites/favorites.module';
import { ViewingsModule } from './viewings/viewings.module';
import { MessagesModule } from './messages/messages.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    DatabaseModule,
    AuthModule,
    PropertiesModule,
    StorageModule,
    PropertyPhotosModule,
    ModerationModule,
    FavoritesModule,
    ViewingsModule,
    MessagesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}