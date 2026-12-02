import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { PrismaService } from './core/prisma/prisma.service';
import { AppModule } from './app.module';

type RequestHandler = (req: unknown, res: unknown) => unknown;

let cachedHandlerPromise: Promise<RequestHandler> | null = null;

async function createApp() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  app.setGlobalPrefix('api/v1');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cookieParser());

  const webOrigin = process.env.WEB_ORIGIN?.trim();
  app.enableCors({
    origin: webOrigin
      ? webOrigin
          .split(',')
          .map((s) => s.trim().replace(/\/+$/, ''))
          .filter(Boolean)
      : process.env.VERCEL
        ? true
        : 'http://localhost:4200',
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

export default async function handler(req: unknown, res: unknown) {
  const expressHandler = await getServerlessHandler();
  return expressHandler(req, res);
}

if (!process.env.VERCEL) {
  createApp().then(async (app) => {
    const prisma = app.get(PrismaService);
    await prisma.enableShutdownHooks(app);
    await app.listen(process.env.PORT ?? 3000);
  });
}
