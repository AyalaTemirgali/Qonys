
import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';

import { FavoritesService } from './favorites.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('api/favorites')
@UseGuards(AuthGuard)
export class FavoritesController {
  constructor(
    private readonly favoritesService: FavoritesService,
  ) {}

  // GET /api/favorites

  @Get()
  findAll(@Req() request: any) {
    return this.favoritesService.findAll(
      request.user.sub,
    );
  }

  // GET /api/favorites/ids

  @Get('ids')
  findIds(@Req() request: any) {
    return this.favoritesService.findIds(
      request.user.sub,
    );
  }

  // GET /api/favorites/:propertyId

  @Get(':propertyId')
  check(
    @Req() request: any,

    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,
  ) {
    return this.favoritesService.check(
      request.user.sub,
      propertyId,
    );
  }

  // POST /api/favorites/:propertyId

  @Post(':propertyId')
  add(
    @Req() request: any,

    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,
  ) {
    return this.favoritesService.add(
      request.user.sub,
      propertyId,
    );
  }

  // DELETE /api/favorites/:propertyId

  @Delete(':propertyId')
  remove(
    @Req() request: any,

    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,
  ) {
    return this.favoritesService.remove(
      request.user.sub,
      propertyId,
    );
  }
}
