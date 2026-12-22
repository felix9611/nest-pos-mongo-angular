import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'
import * as bodyParser from 'body-parser'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { ValidationPipe } from '@nestjs/common'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn', 'debug'] })
  app.enableCors({
    origin: (process.env.PROD === 'YES' ? process.env.PROD_PATH : process.env.LOCAL_PATH) || false, 
    methods: 'GET,POST,DELETE,PATCH',
    allowedHeaders: 'Content-Type,Authorization'
  })

  const config = new DocumentBuilder()
  .setTitle('Fixedasset in angular')
  .setDescription('The fixedasset by nestjs and angular')
  .setVersion('1.0')
  .addBearerAuth()
  .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config)
  if (process.env.PROD !== 'YES') {
    SwaggerModule.setup('api', app, documentFactory)
  }
  app.use(bodyParser.json({ limit: '30mb' }));
  app.use(bodyParser.urlencoded({ limit: '30mb', extended: true }))
  app.useGlobalPipes(new ValidationPipe({ transform: true }))
  await app.listen(process.env.PORT ?? 7550)
}
bootstrap();
