import {
  Controller,
  Get,
  Patch,
  Param,
  Query,
  Body,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
  ParseUUIDPipe,
} from '@nestjs/common';

import { AuthGuard } from '../auth/auth.guard';
import { ModerationService } from './moderation.service';
import { ReviewPropertyDto } from './dto/review-property.dto';

@Controller('api/moderation')
@UseGuards(AuthGuard)
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class ModerationController {
  constructor(
    private readonly moderationService: ModerationService,
  ) {}

  @Get('stats')
  getStats(
    @Req() request: any,
  ) {
    return this.moderationService.getStats(
      request.user.sub,
    );
  }

  @Get('properties')
  findAll(
    @Req() request: any,

    @Query('status') status?: string,
  ) {
    return this.moderationService.findAll(
      request.user.sub,
      status,
    );
  }

  @Patch('properties/:id/review')
  review(
    @Req() request: any,

    @Param('id', ParseUUIDPipe)
    propertyId: string,

    @Body() dto: ReviewPropertyDto,
  ) {
    return this.moderationService.review(
      request.user.sub,
      propertyId,
      dto,
    );
  }
}