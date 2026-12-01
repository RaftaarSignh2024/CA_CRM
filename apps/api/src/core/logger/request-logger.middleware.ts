import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';

type RequestWithId = Request & { id?: string };

@Injectable()
export class RequestLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: RequestWithId, res: Response, next: (error?: unknown) => void) {
    const id = randomUUID();
    req.id = id;
    res.setHeader('x-request-id', id);

    const start = Date.now();
    res.on('finish', () => {
      const ms = Date.now() - start;
      this.logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`,
      );
    });

    next();
  }
}
