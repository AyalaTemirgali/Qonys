
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Query,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';

import { MessagesService } from './messages.service';
import { AuthGuard } from '../auth/auth.guard';

import { SendMessageDto } from './dto/send-message.dto';
import { MessageHistoryDto } from './dto/message-history.dto';
import { ReadMessagesDto } from './dto/read-messages.dto';

@Controller('api/messages')
@UseGuards(AuthGuard)
@UsePipes(
  new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  }),
)
export class MessagesController {
  constructor(
    private readonly messagesService: MessagesService,
  ) {}

  // Отправка сообщения
  @Post()
  send(
    @Req() request: any,
    @Body() dto: SendMessageDto,
  ) {
    return this.messagesService.send(
      request.user.sub,
      dto,
    );
  }

  // Список диалогов
  @Get('dialogs')
  getDialogs(@Req() request: any) {
    return this.messagesService.getDialogs(
      request.user.sub,
    );
  }

  // Непрочитанные сообщения
  @Get('unread')
  getUnread(@Req() request: any) {
    return this.messagesService.getUnreadCount(
      request.user.sub,
    );
  }

  // История переписки
  @Get('history')
  getHistory(
    @Req() request: any,
    @Query() query: MessageHistoryDto,
  ) {
    return this.messagesService.getHistory(
      request.user.sub,
      query.partnerId,
      query.propertyId,
      query.page,
      query.limit,
    );
  }

  // Отметить прочитанными
  @Patch('read')
  markAsRead(
    @Req() request: any,
    @Body() dto: ReadMessagesDto,
  ) {
    return this.messagesService.markAsRead(
      request.user.sub,
      dto.partnerId,
      dto.propertyId,
    );
  }
}
