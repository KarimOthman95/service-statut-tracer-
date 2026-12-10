import { Controller, Get } from '@nestjs/common';
import { AppService, type HealthStatusDto } from './app.service.js';
import { Public } from './common/decorators/public.decorator.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHello(): HealthStatusDto {
    return this.appService.getHello();
  }
}
