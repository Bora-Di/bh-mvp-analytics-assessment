import { Controller, Post, Body, Get, Query, ParseIntPipe } from '@nestjs/common';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { EventQueryDto } from './dto/event-query.dto';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  create(@Body() createEventDto: CreateEventDto) {
    if (!this.eventsService.validateEventData(createEventDto.eventType, createEventDto.eventData)) {
      throw new BadRequestException('Invalid event data');
    }
    return this.eventsService.create(createEventDto);
  }

  @Get()
  findByTypeAndUser(@Query() query: EventQueryDto) {
    if (query.type && query.userId) {
      return this.eventsService.findByTypeAndUser(query.type, query.userId);
    }
    throw new BadRequestException('Type and userId are required');
  }

  @Get('top')
  getTopEvents(@Query('limit', ParseIntPipe) limit: number = 10) {
    return this.eventsService.getTopEvents(limit);
  }

  @Post('process')
  async processEvent(@Body() body: any) {
    const processedData = await this.eventsService.processEventData(body.rawData, body.userId);
    const createEventDto: CreateEventDto = {
      userId: body.userId,
      eventType: body.eventType,
      eventData: processedData,
      sessionId: body.sessionId,
    };
    return this.eventsService.create(createEventDto);
  }
}