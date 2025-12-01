import { Controller, Get, Post, Body, Patch, Param, Delete, Put } from '@nestjs/common';
import { WidgetsService } from './widgets.service';
import { CreateWidgetDto } from './dto/create-widget.dto';
import { UpdateWidgetDto } from './dto/update-widget.dto';
import { Widget } from './schemas/widgets.schema';

@Controller('widgets')
export class WidgetsController {
  constructor(private readonly widgetsService: WidgetsService) {}

  @Post()
  create(@Body() body: { data: Partial<Widget>; userId: string }) {
    console.log("body:", body);
    return this.widgetsService.create(body.data, body.userId);
  }

  @Get()
  findAll() {
    return this.widgetsService.findAll();
  }

  @Get('user/:userId')
  findByUserId(@Param('userId') userId: string) {
    return this.widgetsService.findByUserId(userId);
  }


  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.widgetsService.findOne(id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() data: Partial<Widget>) {
    return this.widgetsService.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.widgetsService.delete(id);
  }
}