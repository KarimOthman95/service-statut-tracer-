import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentTenant } from '../common/decorators/current-tenant.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../common/types/authenticated-user.type.js';
import type {
  TenantOverviewDto,
  TenantSettingsResponseDto,
} from './dto/tenant-response.dto.js';
import { UpdateTenantSettingsDto } from './dto/update-tenant-settings.dto.js';
import { UpgradePlanDto } from './dto/upgrade-plan.dto.js';
import {
  MAX_LOGO_SIZE_BYTES,
  TenantsService,
  type UploadedLogoFile,
} from './tenants.service.js';

@Controller('tenant')
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('me')
  getMe(@CurrentTenant() tenantId: string): Promise<TenantOverviewDto> {
    return this.tenantsService.getMe(tenantId);
  }

  @Post('upgrade')
  @HttpCode(HttpStatus.OK)
  upgradeToPro(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpgradePlanDto,
  ): Promise<TenantOverviewDto> {
    return this.tenantsService.upgradeToPro(user, dto);
  }

  @Patch('settings')
  @UseInterceptors(
    FileInterceptor('logo', {
      limits: { fileSize: MAX_LOGO_SIZE_BYTES },
    }),
  )
  updateSettings(
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateTenantSettingsDto,
    @UploadedFile() logoFile?: UploadedLogoFile,
  ): Promise<TenantSettingsResponseDto> {
    return this.tenantsService.updateSettings(tenantId, dto, logoFile);
  }
}
