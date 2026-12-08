import { Injectable } from '@nestjs/common'
import { Model } from 'mongoose'
import { BlackList } from './blacklist.schema'
import { InjectModel } from '@nestjs/mongoose'
import { BlackListCreateDto, ListBlacklistRequestDto } from './blacklist.dto'
import { ActionRecordService } from '../action-record/actionRecord.service'

@Injectable()
export class BlacklsitService {
    constructor(
        @InjectModel(BlackList.name) private blackListModel: Model<BlackList>,
        private actionRecordService: ActionRecordService,
    ) {}

    async actionRecordRecord(actionName: string, actionMethod: string, actionData: any, actionSuccess: string) {
        return await this.actionRecordService.saveRecord({
            actionName,
            actionMethod,
            actionFrom: 'Staff Member',
            actionData,
            actionSuccess,
            createdAt: new Date()
        })
    }

    async blacklistLength() {
        return Number(
            await this.blackListModel.find().countDocuments().exec()
        )
    }

    async isBlocked(ipAddress: string): Promise<boolean> {
        return Boolean(
            await this.blackListModel.exists({
                ipAddress,
                status: 1
            })
        )
    }

    async create(data: BlackListCreateDto) {
        const { ipAddress, asn, networkProvider, _id, ...__data } = data
        const get = await this.blackListModel.exists({
            ipAddress,
            asn,
            networkProvider,
            status: 1
        })

        if (get) {
            await this.actionRecordRecord('Create Blacklist Record', 'POST', data, 'FAILURE')

            return {
                error: 'This record already exist!'
            }
        } else {
            const finalData = {
                ...__data,
                ipAddress,
                asn,
                networkProvider,
                status: 1,
                createdAt: new Date(),
                updatadAt: new Date()
            }

            const created = new this.blackListModel(finalData)
            const res = await created.save()

            if (res) {
                await this.actionRecordRecord('Create Blacklist Record', 'POST', data, 'Sussess')
                return res
            } else {
                await this.actionRecordRecord('Create Blacklist Record', 'POST', data, 'FAILURE')
                return {
                    error: 'Oooops! Something wrong, please try again!'
                }
            }
        }
    }

    async update(data: BlackList) {
        const { _id, ipAddress, ..._data } = data

        const get = await this.blackListModel.exists({
            ipAddress,
            _id,
            status: 1
        })

        if (get) {
            const finalData = {
                ..._data,
                ipAddress,
                updatedAt: new Date()
            }

            const update = await this.blackListModel.updateOne({ _id }, finalData)

            if (update.acknowledged) {
                await this.actionRecordRecord('Update Blacklist Record', 'POST', finalData, 'Sussess')
                return update
            } else {
                await this.actionRecordRecord('Update Blacklist Record', 'POST', finalData, 'FAILURE')
                return {
                    error: 'Oooops! Something wrong, please try again!'
                }
            }
        } else {
            await this.actionRecordRecord('Update Blacklist Record', 'POST', data, 'FAILURE')
            return {
                error: 'This record not exist!'
            }
        }
    }

    async getOneById(_id: string) {
        const data = await this.blackListModel.findOne({
            _id
        })

        if (data) {
            return data
        } else {
            return {
                error: 'This record not exist!'
            }
        }
    }
 
    async voidOne(_id: string) {
        const check = await this.blackListModel.exists({ _id, status: 1 })

        if (check) {
            const finalData = {
                status: 0,
                updatedAt: new Date()
            }

            const update = await this.blackListModel.updateOne({ _id }, finalData)

            if (update.acknowledged) {
                await this.actionRecordRecord('Update Blacklist Record', 'POST', finalData, 'Sussess')
                return update
            } else {
                await this.actionRecordRecord('Update Blacklist Record', 'POST', finalData, 'FAILURE')
                return {
                    error: 'Oooops! Something wrong, please try again!'
                }
            }
        } else {
            await this.actionRecordRecord('Update Blacklist Record', 'POST', { _id }, 'FAILURE')
            return {
                error: 'This record not exist or already voided!'
            }
        }
    }

    async listPage(request: ListBlacklistRequestDto) {
        const { page, limit, ipAddress, asn, name } = request

        const skip = (page - 1) * limit

        const filters = {
            status: 1,
            ...ipAddress ? { ipAddress: { $regex: ipAddress, $options: 'i' }} : {},
            ...asn ? { asn: { $regex: asn, $options: 'i' }} : {},
            ...name ? {
                $or: [
                    { userAgent: { $regex: name, $options: 'i' }},
                    { networkProvider: { $regex: name, $options: 'i' }},
                    { location: { $regex: name, $options: 'i' }}
                ]
            } : {}
        }

        const lists = await this.blackListModel.find(filters).skip(skip)
            .limit(limit)
            .exec()
        const total = await this.blackListModel.find(filters).countDocuments().exec()
    
        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            lists,
        }
    }
}