import { Controller, Get } from '@nestjs/common';
import { CourtsService } from './courts.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('courts')
export class CourtsController {
  constructor(private readonly courtsService: CourtsService) {}

  @Public()
  @Get()
  list() {
    return this.courtsService.listAll().then((courts) => courts.map((c) => c.toJson()));
  }
}