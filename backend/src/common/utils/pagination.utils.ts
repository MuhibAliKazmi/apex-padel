import { BadRequestException } from '@nestjs/common';

export interface PaginationResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginationParams {
  page: number;
  pageSize: number;
  offset: number;
}

export function parsePagination(pageRaw?: string | number, pageSizeRaw?: string | number): PaginationParams {
  const page = Number(pageRaw) || 1;
  const pageSizeRawNum = pageSizeRaw ?? 20;
  const pageSize = Math.min(Math.max(Number(pageSizeRawNum) || 20, 1), 100);
  if (page < 1) {
    throw new BadRequestException('Page must be a positive integer.');
  }
  return { page, pageSize, offset: (page - 1) * pageSize };
}