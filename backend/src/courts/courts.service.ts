import { Injectable } from '@nestjs/common';
import { Court } from '../database/models/court.model';

@Injectable()
export class CourtsService {
  async listAll(): Promise<Court[]> {
    return Court.findAll({ order: [['sortOrder', 'ASC']] });
  }
}