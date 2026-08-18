import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { UniqueConstraintError, ValidationError } from 'sequelize';

export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string | string[];
  requestId?: string;
  path?: string;
  timestamp: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'Something went wrong. Please try again.';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        message = body;
        error = exception.message;
      } else if (typeof body === 'object' && body !== null) {
        const b = body as Record<string, unknown>;
        message = (b.message as string | string[]) ?? exception.message;
        error = (b.error as string) ?? exception.message;
      }
    } else if (exception instanceof UniqueConstraintError) {
      status = HttpStatus.CONFLICT;
      error = 'Conflict';
      const field = exception.fields ? Object.keys(exception.fields).join(', ') : 'record';
      message = `A ${field.replace(/_/g, ' ')} value is already in use.`;
    } else if (exception instanceof ValidationError) {
      status = HttpStatus.BAD_REQUEST;
      error = 'Validation Error';
      message = exception.errors.map((e) => e.message);
    } else if (exception instanceof Error) {
      this.logger.error(
        `${request.method} ${request.url} -> ${exception.message}`,
        exception.stack,
      );
      message = 'Something went wrong. Please try again.';
    }

    const body: ApiErrorBody = {
      statusCode: status,
      error,
      message,
      requestId: (request as unknown as { requestId?: string }).requestId,
      path: request.url,
      timestamp: new Date().toISOString(),
    };

    if (status >= 500 && !(exception instanceof HttpException)) {
      this.logger.error(`Unhandled error on ${request.method} ${request.url}`, exception);
    }

    response.status(status).json(body);
  }
}