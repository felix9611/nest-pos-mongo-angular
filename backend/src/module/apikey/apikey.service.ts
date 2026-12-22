import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { ApiKey, ApiKeySchema } from './apikey.schame'
import { Model } from 'mongoose'
import { hashPassword } from 'src/tool/password-tools'

@Injectable()
export class ApiKeyService {
    constructor(
      @InjectModel(ApiKey.name) private apiKeyModel: Model<ApiKey>,
    ) {}

    async getKeyData(source: string) {
        const answer = await this.apiKeyModel.findOne({ source, status: 1 }).exec()
        return {
            source: answer?.source,
            key: answer?.key
        }
    }

  async updatePassword(source: string, key: string) {
    const checkData = await this.apiKeyModel.findOne({ source, status: 1 }).exec()
    if (!checkData) {
      return {
        renew: false,
        error: 'This API key has been invalidated or does not exist! Please contact admin!'
      }
    }
    const hashed = await hashPassword(key)
    const res = await this.apiKeyModel.updateOne(
      { source, status: 1 },
      { $set: { key: hashed, updatedAt: new Date() } }
    ).exec()
    if (res.modifiedCount === 1) {
      return { renew: true, message: 'Renew API key successfully!' }
    }
    return { renew: false, error: 'Ooops! Something went wrong! Please try again!' }
  }
}