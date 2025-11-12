import { Controller, Post, Body, Get, Param, ParseIntPipe } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto, GenerateReportDto } from './dto/create-report.dto';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  create(@Body() createReportDto: CreateReportDto) {
    return this.reportsService.create(createReportDto);
  }

  @Post('generate')
  generate(@Body() generateReportDto: GenerateReportDto) {
    return this.reportsService.generate(generateReportDto);
  }

  @Get(':id/execute')
  execute(@Param('id', ParseIntPipe) id: number) {
    return this.reportsService.execute(id);
  }
}