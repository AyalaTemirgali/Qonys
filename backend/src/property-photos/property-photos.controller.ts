import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  ParseUUIDPipe,
} from '@nestjs/common';

import { FilesInterceptor } from '@nestjs/platform-express';

import { AuthGuard } from '../auth/auth.guard';
import { PropertyPhotosService } from './property-photos.service';
import type {} from 'multer';
@Controller('api/properties/:propertyId/photos')
export class PropertyPhotosController {
  constructor(
    private readonly photosService: PropertyPhotosService,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FilesInterceptor('photos', 10, {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 10,
      },
    }),
  )
  upload(
    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,

    @UploadedFiles()
    files: Express.Multer.File[],

    @Req() request: any,
  ) {
    return this.photosService.upload(
      propertyId,
      request.user.sub,
      files,
    );
  }

  @Get()
  findAll(
    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,
  ) {
    return this.photosService.findAll(propertyId);
  }

  @Get('my')
  @UseGuards(AuthGuard)
  findMy(
    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,

    @Req() request: any,
  ) {
    return this.photosService.findAll(
      propertyId,
      request.user.sub,
    );
  }

  @Delete(':photoId')
  @UseGuards(AuthGuard)
  remove(
    @Param('propertyId', ParseUUIDPipe)
    propertyId: string,

    @Param('photoId', ParseUUIDPipe)
    photoId: string,

    @Req() request: any,
  ) {
    return this.photosService.remove(
      propertyId,
      photoId,
      request.user.sub,
    );
  }
}