import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Query,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { PropertiesService } from './properties.service';
import { AuthGuard } from '../auth/auth.guard';

import { CreatePropertyDto } from './dto/create-property.dto';
import { FilterPropertiesDto } from './dto/filter-properties.dto';

interface AuthenticatedRequest {
  user: {
    sub: string;
    role?: string;
  };
}

@Controller('api/properties')
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class PropertiesController {
  constructor(
    private readonly propertiesService: PropertiesService,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreatePropertyDto,
  ) {
    return this.propertiesService.create(
      request.user.sub,
      dto,
    );
  }

  @Get()
  findAll(
    @Query() filters: FilterPropertiesDto,
  ) {
    return this.propertiesService.findAll(filters);
  }

  @Get('my')
  @UseGuards(AuthGuard)
  findMy(
    @Req() request: AuthenticatedRequest,
  ) {
    return this.propertiesService.findMy(
      request.user.sub,
    );
  }

  @Get(':id')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.propertiesService.findOne(id);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.propertiesService.remove(
      request.user.sub,
      id,
    );
  }
}