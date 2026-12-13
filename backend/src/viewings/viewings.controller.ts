
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ViewingsService } from './viewings.service';
import { AuthGuard } from '../auth/auth.guard';

import { CreateViewingDto } from './dto/create-viewing.dto';
import { UpdateViewingDto } from './dto/update-viewing.dto';

@Controller('api/viewings')
@UseGuards(AuthGuard)
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class ViewingsController {
  constructor(
    private readonly viewingsService: ViewingsService,
  ) {}

  // Создание заявки

  @Post()
  create(
    @Req() request: any,
    @Body() dto: CreateViewingDto,
  ) {
    return this.viewingsService.create(
      request.user.sub,
      dto,
    );
  }

  // Заявки покупателя

  @Get('my')
  findMy(@Req() request: any) {
    return this.viewingsService.findMy(
      request.user.sub,
    );
  }

  // Заявки собственника

  @Get('owner')
  findOwner(@Req() request: any) {
    return this.viewingsService.findOwner(
      request.user.sub,
    );
  }

  // Изменение статуса

  @Patch(':id/status')
  updateStatus(
    @Req() request: any,

    @Param('id', ParseUUIDPipe)
    id: string,

    @Body()
    dto: UpdateViewingDto,
  ) {
    return this.viewingsService.updateStatus(
      request.user.sub,
      id,
      dto,
    );
  }
}
