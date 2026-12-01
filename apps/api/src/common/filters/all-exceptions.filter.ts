import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const responseBody =
      exception instanceof HttpException ? exception.getResponse() : undefined;

    const message =
      typeof responseBody === 'string'
        ? responseBody
        : typeof responseBody === 'object' &&
            responseBody !== null &&
            'message' in responseBody
          ? (responseBody as { message?: unknown }).message
          : 'Internal server error';

    if (status >= 500) {
      this.logger.error(
        `${req.method} ${req.originalUrl} ${status}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    res.status(status).json({
      statusCode: status,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      message: message,
      debug_error: exception instanceof Error ? exception.message : String(exception),
      debug_stack: exception instanceof Error ? exception.stack : undefined,
    });
  }
}
