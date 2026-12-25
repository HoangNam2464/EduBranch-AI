import { NestFactory, Reflector } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";
import { JwtAuthGuard } from "./modules/auth/jwt-auth.guard";
import { RolesGuard } from "./modules/auth/guards/roles.guard";
import { configureTrustProxy } from "./common/config/trusted-proxy";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureTrustProxy(app.getHttpAdapter().getInstance());

  app.setGlobalPrefix("api/v1");

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const reflector = app.get(Reflector);
  app.useGlobalGuards(new JwtAuthGuard(reflector), new RolesGuard(reflector));

  const corsOrigins = process.env.CORS_ALLOWED_ORIGINS
    ? process.env.CORS_ALLOWED_ORIGINS.split(",")
    : ["http://localhost:5173"];

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  // Documentation is opt-in and must never expose the internal service on the VPS.
  if (process.env.SWAGGER_ENABLED === "true" && process.env.NODE_ENV === "development") {
    const { SwaggerModule, DocumentBuilder } = await import("@nestjs/swagger");
    const config = new DocumentBuilder()
      .setTitle("EduBranch AI — Backend Gateway")
      .setDescription("Authentication, courses, cases and learning workflows. Access depends on the signed-in role.")
      .setVersion("1")
      .addBearerAuth()
      .build();
    SwaggerModule.setup("api/v1/docs", app, SwaggerModule.createDocument(app, config), {
      swaggerOptions: { supportedSubmitMethods: [] },
    });
  }

  const port = process.env.SERVER_PORT || 8080;
  await app.listen(port);
  console.log(`EduBranch AI Backend Gateway listening on port ${port} (prefix: /api/v1)`);
}

bootstrap().catch((err) => {
  console.error("FATAL: Application failed to start:", err.message);
  process.exit(1);
});
