import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import type { IncomingMessage, ServerResponse } from 'node:http';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { PrismaService } from './core/prisma/prisma.service';
import { AppModule } from './app.module';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => unknown;

let cachedHandlerPromise: Promise<RequestHandler> | null = null;

function resolveCorsOrigins(): boolean | string[] {
  const webOrigin = process.env.WEB_ORIGIN?.trim();
  if (webOrigin) {
    return webOrigin
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean);
  }
  return process.env.VERCEL ? true : ['http://localhost:4200'];
}

function applyCorsHeaders(req: IncomingMessage, res: ServerResponse) {
  const origin = req.headers.origin;
  if (!origin) return;
  const allowed = resolveCorsOrigins();
  if (
    allowed === true ||
    (Array.isArray(allowed) && allowed.includes(origin.replace(/\/+$/, '')))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    );
    const reqHeaders = req.headers['access-control-request-headers'];
    if (typeof reqHeaders === 'string' && reqHeaders.length > 0) {
      res.setHeader('Access-Control-Allow-Headers', reqHeaders);
    }
  }
}

async function createApp() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.setGlobalPrefix('api/v1');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookieParser());

  app.enableCors({
    origin: resolveCorsOrigins(),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  return app;
}

async function getServerlessHandler(): Promise<RequestHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = (async () => {
      const app = await createApp();
      await app.init();
      return app.getHttpAdapter().getInstance() as RequestHandler;
    })().catch((err) => {
      cachedHandlerPromise = null;
      throw err;
    });
  }
  return cachedHandlerPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  try {
    const expressHandler = await getServerlessHandler();
    return expressHandler(req, res);
  } catch (err) {
    console.error('[Vercel NestJS handler error]', err);
    applyCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      return res.end();
    }
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    return res.end(
      JSON.stringify({
        ok: false,
        message:
          err instanceof Error ? err.message : 'Server initialization failed',
      }),
    );
  }
}

if (!process.env.VERCEL) {
  createApp().then(async (app) => {
    const prisma = app.get(PrismaService);
    await prisma.enableShutdownHooks(app);
    await app.listen(process.env.PORT ?? 3000);
  });
}
