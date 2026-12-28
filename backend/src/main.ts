import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/all-exception.filter';
import 'dotenv/config';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Needed to read the refresh token cookie (/auth/refresh and /auth/logout)
  app.use(cookieParser());

  // Allows the Next.js frontend to call the API and send cookies
  app.enableCors({
    origin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });

  // Validates every input against its DTO and strips/rejects unknown properties
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const config = new DocumentBuilder()
    .setTitle('CloudOps API')
    .setVersion('1.0')
    .addBearerAuth()
    .addCookieAuth('refresh_token')
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, config));

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  console.log(`API running: http://localhost:${port}`);
  console.log(`Swagger:     http://localhost:${port}/api/docs`);
}

void bootstrap();