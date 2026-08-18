import { Controller, Get } from '@nestjs/common';
import { OverviewService } from './overview.service';
import { Roles } from '../common/decorators/roles.decorator';
import { ROLES } from '../common/domain.constants';

@Roles(ROLES.SUPER_ADMIN, ROLES.STAFF)
@Controller('admin/overview')
export class OverviewController {
  constructor(private readonly overview: OverviewService) {}

  @Get()
  today() {
    return this.overview.todayOverview();
  }
}