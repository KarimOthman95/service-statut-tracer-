import { Injectable } from '@nestjs/common';

export interface HealthStatusDto {
  status: 'ok';
  service: string;
}

@Injectable()
export class AppService {
  getHello(): HealthStatusDto {
    return {
      status: 'ok',
      service: 'service-status-tracker-backend',
    };
  }
}
