import { Injectable, NestMiddleware, Logger } from '@nestjs/common'
import { Request, Response, NextFunction } from 'express'
import * as mongoose from 'mongoose'
@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  constructor() {
    if (process.env.PROD !== 'YES') {
      mongoose.set('debug', (collectionName, method, query, rawResponse) => {
        this.logger.log(`📦 [MongoDB] ${collectionName}.${method} - Query: ${JSON.stringify(query)}`);
      })
    }
  }

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl } = req
    const start = Date.now()
    this.logger.log(`📥 [Request] ${method} ${originalUrl}`)
    res.on('finish', () => {
      const duration = Date.now() - start
      this.logger.log(`📤 [Response] ${method} ${originalUrl} - Status: ${res.statusCode} - Duration: ${duration}ms`)
    })
    next()
  }
}
