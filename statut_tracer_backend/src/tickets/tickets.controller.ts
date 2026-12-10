import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator.js';
import { CreateTicketNoteDto } from './dto/create-ticket-note.dto.js';
import { CreateTicketDto } from './dto/create-ticket.dto.js';
import { ListTicketsQueryDto } from './dto/list-tickets-query.dto.js';
import type {
  TicketDetailDto,
  TicketListResponseDto,
  TicketNoteDto,
} from './dto/ticket-response.dto.js';
import { UpdateTicketStatusDto } from './dto/update-ticket-status.dto.js';
import { TicketsService } from './tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Post()
  create(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateTicketDto,
  ): Promise<TicketDetailDto> {
    return this.ticketsService.create(tenantId, dto);
  }

  @Get()
  findAll(
    @CurrentTenant() tenantId: string,
    @Query() query: ListTicketsQueryDto,
  ): Promise<TicketListResponseDto> {
    return this.ticketsService.findAll(tenantId, query);
  }

  @Get(':id')
  findOne(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
  ): Promise<TicketDetailDto> {
    return this.ticketsService.findOne(tenantId, id);
  }

  @Patch(':id/status')
  updateStatus(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: UpdateTicketStatusDto,
  ): Promise<TicketDetailDto> {
    return this.ticketsService.updateStatus(tenantId, id, dto);
  }

  @Post(':id/notes')
  addNote(
    @CurrentTenant() tenantId: string,
    @Param('id') id: string,
    @Body() dto: CreateTicketNoteDto,
  ): Promise<TicketNoteDto> {
    return this.ticketsService.addNote(tenantId, id, dto);
  }
}
