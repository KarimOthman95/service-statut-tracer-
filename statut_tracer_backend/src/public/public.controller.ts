import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import type { TicketPublicDto } from './dto/ticket-public.dto.js';
import { PublicService } from './public.service.js';

@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly publicService: PublicService) {}

  @Get('tickets/:code')
  getTicketByCode(@Param('code') code: string): Promise<TicketPublicDto> {
    return this.publicService.getTicketByCode(code);
  }
}
