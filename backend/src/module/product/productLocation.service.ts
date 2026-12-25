import { Injectable } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { ProductLocation } from './productLocation.schame'
import { Model } from 'mongoose'
import { ActionRecordService } from '../action-record/actionRecord.service'
import {  CheckProductAndLocationDto, ListProductLocationtRequestDto, StockInOutProductLocationDto, StockMoveProductLocationDto } from './product.dto'
import { Product } from './product.schame'
import { Location } from '../location/location.schame'
import { InvRecordService } from '../InvRecord/InvRecord.service'

@Injectable()
export class ProductLocationService {
    constructor(
        @InjectModel(ProductLocation.name) private productLocationModel: Model<ProductLocation>,
        @InjectModel(Product.name) private productModel: Model<Product>, 
        @InjectModel(Location.name) private locationModel: Model<Location>,
        private invRecordService: InvRecordService,
        private actionRecordService: ActionRecordService
    ) {}

    async dataSync() {
        return await this.productLocationModel.find().exec()
    }

    async stockMove(data: StockMoveProductLocationDto) {
        const { 
            productCode, 
            productId, 
            qty, 
            fromPlaceCode, 
            fromLocationId,
            toPlaceCode, 
            toLocationId,
            totalCost, 
            totalPrice 
        } = data

        const numQty = Number(qty)
        const numCost = Number(totalCost) || 0
        const numPrice = Number(totalPrice) || 0

        if ((!fromLocationId && !fromPlaceCode) || (!toLocationId && !toPlaceCode)) {
            return { error: 'From and To location are required!' }
        }
        if (fromLocationId === toLocationId && fromPlaceCode === toPlaceCode) {
            return { error: 'Cannot move stock in the same location!' }
        }

        if (!productId && !productCode) {
            return { error: 'Cannot without product data!' }
        }

        if (!Number.isFinite(numQty) || numQty <= 0) {
            return { error: 'Quantity must be greater than 0!' }
        }

        if (!Number.isFinite(numCost) || numCost < 0) {
            return { error: 'Total costs must be greater than 0!' }
        }

        if (!Number.isFinite(numPrice) || numPrice <= 0) {
            return { error: 'Total price must be greater than 0!' }
        }

        const checkProduct = await this.productModel.findOne({
            ...productId ? { _id: productId } : {},
            ...productCode ? { productCode } : {},
            status: 1
        })

        const checkFormLocation = await this.locationModel.findOne({
            ...fromLocationId ? { _id: fromLocationId } : {},
            ...fromPlaceCode ? { placeCode: fromPlaceCode } : {},
            status: 1
        })

        const checkToLocation = await this.locationModel.findOne({
            ...toLocationId ? { _id: toLocationId } : {},
            ...toPlaceCode ? { placeCode: toPlaceCode } : {},
            status: 1
        })

        if (!checkProduct) {
            return {
                error: 'No any product data record!'
            }
        }

        if (!checkFormLocation) {
            return {
                error: 'No any this location record!'
            }
        }

        if (!checkToLocation) {
            return {
                error: 'No any this location record!'
            }
        }

        const fromData: any = await this.productLocationModel.findOne({
            productId: checkProduct._id,
            locationId: checkFormLocation._id
        })

        if (!fromData?._id || Number(fromData?.qty) <= 0) {
            return { error: 'The original location qty data is zero!' }
        }
        if (Number(fromData.qty) < Number(qty)) {
            return { error: 'Insufficient stock in the original location!' }
        }

        const toData: any = await this.productLocationModel.findOne({
            productId: checkProduct._id,
            locationId: checkToLocation._id
        })

        const deductRes = await this.productLocationModel.updateOne(
            { _id: fromData._id, qty: { $gte: numQty } },
            { $inc: { qty: -numQty, totalCost: -numCost, totalPrice: -numPrice } }
        )
        if (deductRes.modifiedCount === 0) {
            return { error: 'Insufficient stock in the original location!' }
        }

        await this.invRecordService.insertRecord({
            productId: checkProduct._id.toString(), 
            locFrom: checkFormLocation._id.toString(),
            locTo: checkToLocation._id.toString(),
            qty: numQty,
            cost: numCost,
        })

        if (toData?._id) {
            const updateData = {
                qty: Number(toData.qty) + numQty,
                totalCost: Number(toData.totalCost) + numCost,
                totalPrice: Number(toData.totalPrice) + numPrice
            }

            await this.actionRecordService.saveRecord({
                actionName: 'Product Stock Move (Update)',
                actionMethod: 'POST',
                actionFrom: 'Stock Move',
                actionData: {
                    ...updateData,
                    productId: checkProduct._id.toString(), 
                    locationId: checkToLocation._id.toString(),
                    },
                    actionSuccess: 'Success',
                    createdAt: new Date()
                })

                const addRes = await this.productLocationModel.updateOne(
                    { _id: toData._id },
                    { $inc: { qty: numQty, totalCost: numCost, totalPrice: numPrice } }
                )
                if (addRes.modifiedCount === 0) {
                    return { error: 'Same error on this location, please try again!' }
                }

                return addRes
        } else {
            const createData = {
                productId: checkProduct._id,
                locationId: checkToLocation._id,
                qty: qty,
                totalCost: totalCost,
                totalPrice: totalPrice
            }

            await this.actionRecordService.saveRecord({
                actionName: 'Product Stock Move (Create)',
                actionMethod: 'POST',
                actionFrom: 'Stock In',
                actionData: createData,
                actionSuccess: 'Success',
                createdAt: new Date()
            })

            const createRecord = new this.productLocationModel(createData)
            return await createRecord.save()
        }
    }
    

    async stockOut(data: StockInOutProductLocationDto) {
        const { productCode, productId, placeCode, locationId, qty, totalCost, totalPrice } = data

        if (!locationId) {
            return { error: 'The location id are required!' }
        }

        const numQty = Number(qty)
        const numCost = Number(totalCost) || 0
        const numPrice = Number(totalPrice) || 0

        if (!Number.isFinite(numQty) || numQty <= 0) {
            return { error: 'Quantity must be greater than 0!' }
        }

        if (!Number.isFinite(numCost) || numCost < 0) {
            return { error: 'Total costs must be greater than 0!' }
        }

        if (!Number.isFinite(numPrice) || numPrice <= 0) {
            return { error: 'Total price must be greater than 0!' }
        }

        if (!productId && !productCode) {
            return { error: 'Cannot without product data!' }
        }

        const checkProduct = await this.productModel.findOne({
            ...productId ? { _id: productId } : {},
            ...productCode ? { productCode } : {},
            status: 1
        })

        const checLocation = await this.locationModel.findOne({
            ...locationId ? { _id: locationId } : {},
            ...placeCode ? { placeCode, } : {},
            status: 1
        })

        if (!checkProduct) {
            return { error: 'No any product data record!' }
        }
        if (!checLocation) {
            return { error: 'No any this location record!' }
        }

        const findOldData: any = await this.productLocationModel.findOne({ 
            productId: checkProduct._id, 
            locationId: checLocation?._id 
        }) 

        if (findOldData?._id) {
            const finalData = {
                qty: Number(findOldData.qty) - numQty,
                totalCost: Number(findOldData.totalCost) - totalCost,
                totalPrice: Number(findOldData.totalPrice) - totalPrice
            }

            await this.actionRecordService.saveRecord({
                actionName: 'Product Stock Out',
                actionMethod: 'POST',
                actionFrom: 'Stock Out',
                actionData: {
                    ...finalData,
                    productId: checkProduct._id, 
                    locationId: checLocation?._id 
                },
                actionSuccess: 'Success',
                createdAt: new Date()
            })

            await this.invRecordService.insertRecord({
                productId: checkProduct._id.toString(), 
                locFrom: checLocation._id.toString(),
                locTo: '',
                qty: -numQty,
                cost: -numCost,
            })
            
            const deductRes = await this.productLocationModel.updateOne(
                { _id: findOldData._id, qty: { $gte: numQty } },
                { $inc: { qty: -numQty, totalCost: -numCost, totalPrice: -numPrice } }
            )
            if (deductRes.modifiedCount === 0) {
                return { error: 'Insufficient stock in the original location!' }
            }

            return deductRes
        } else {
            return {
                error: 'No any product data record!'
            }
        }
    }

    async stockIn(data: StockInOutProductLocationDto) {
        const { productCode, productId, placeCode, locationId, qty, totalCost, totalPrice } = data

        if (!productId && !productCode) {
            return { error: 'Cannot without product data!' }
        }

        if (!locationId) {
            return { error: 'The location id are required!' }
        }

        const numQty = Number(qty)
        const numCost = Number(totalCost) || 0
        const numPrice = Number(totalPrice) || 0

        if (!Number.isFinite(numQty) || numQty <= 0) {
            return { error: 'Quantity must be greater than 0!' }
        }

        if (!Number.isFinite(numCost) || numCost < 0) {
            return { error: 'Total costs must be greater than 0!' }
        }

        if (!Number.isFinite(numPrice) || numPrice <= 0) {
            return { error: 'Total price must be greater than 0!' }
        }

        const checkProduct = await this.productModel.findOne({
            ...productId ? { _id: productId } : {},
            ...productCode ? { productCode } : {},
            status: 1
        })

        const checLocation = await this.locationModel.findOne({
            ...locationId ? { _id: locationId } : {},
            ...placeCode ? { placeCode, } : {},
            status: 1
        })

        if (!checkProduct) {
            return {
                error: 'No any product data record!'
            }
        }

        if (!checLocation) {
            return {
                error: 'No any this location record!'
            }
        }

        const findOldData: any = await this.productLocationModel.findOne({ 
            productId: checkProduct._id, 
            locationId: checLocation?._id 
        })

        if (findOldData?._id) {
            const finalData = {
                qty: Number(findOldData.qty) + numQty,
                totalCost: Number(findOldData.totalCost) + numCost,
                totalPrice: Number(findOldData.totalPrice) + numPrice
            }

            await this.actionRecordService.saveRecord({
                actionName: 'Product Stock In (Update)',
                actionMethod: 'POST',
                actionFrom: 'Stock In',
                actionData: {
                    ...finalData,
                    productId: checkProduct._id, 
                    locationId: checLocation?._id 
                },
                actionSuccess: 'Success',
                createdAt: new Date()
            })

            await this.invRecordService.insertRecord({
                productId: checkProduct._id.toString(), 
                locFrom: '',
                locTo: checLocation._id.toString(),
                qty: numQty,
                cost: numCost,
            })

            const addRes = await this.productLocationModel.updateOne(
                { _id: findOldData._id },
                { $inc: { qty: numQty, totalCost: numCost, totalPrice: numPrice } }
            )
            if (addRes.modifiedCount === 0) {
                return { error: 'Insufficient stock in the original location!' }
            }
            
            return addRes
        } else {
            const finalData = {
                productId: checkProduct._id, 
                locationId: checLocation._id,
                qty: numQty,
                totalCost: numCost,
                totalPrice: numPrice
            }

            await this.invRecordService.insertRecord({
                productId: checkProduct._id.toString(), 
                locFrom: '',
                locTo: checLocation._id.toString(),
                qty: numQty,
                cost: numCost,
            })


            await this.actionRecordService.saveRecord({
                actionName: 'Product Stock In (Create)',
                actionMethod: 'POST',
                actionFrom: 'Stock In',
                actionData: finalData,
                actionSuccess: 'Success',
                createdAt: new Date()
            })

            const create = new this.productLocationModel(finalData)
            return await create.save()
        }
    }

    async listWithFilter(req: ListProductLocationtRequestDto) {
        const { locationIds, productCode } = req

        let filters: any = {
            ...locationIds && locationIds.length > 0 ? { locationId: { $in: locationIds} } : {},
        }

        if (productCode) {
            const productData = await this.productModel.findOne({ productCode, status: 1 })
            if (!productData?._id) {
                return []
            }
            
            filters.productId = productData._id.toString()
        }

        const lists = await this.productLocationModel.aggregate([
            {
                $match: filters
            },
            {
                $lookup: {
                    from: 'products', // Ensure correct collection name
                    let: { productIdStr: { $toObjectId: '$productId' } }, // Convert deptId to ObjectId
                    pipeline: [
                        { $match: { $expr: { $eq: ['$_id', '$$productIdStr'] } } },
                    ],
                    as: 'product'
                }
            },
            {
                $lookup: {
                    from: 'locations', // Ensure correct collection name
                    let: { locationIdStr: { $toObjectId: '$locationId' } }, // Convert deptId to ObjectId
                    pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$locationIdStr'] } } }],
                    as: 'location'
                }
            },
            { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
            { $unwind: { path: '$location', preserveNullAndEmptyArrays: true } },
        ]).exec()

        if (!lists?.length) {
            return []
        } 

        return lists.map((item: any) => {
            return {
                ...item,
                productCode: item.product?.productCode,
                productName: item.product?.productName,
                itemCode: item.product?.itemCode,
                brandCode: item.product?.brandCode,
                brandName: item.product?.brandName,
                costPrice: item.product?.costPrice,
                retailPrice: item.product?.retailPrice,
                unit: item.product?.unit,
                placeCode: item.location?.placeCode,
                placeName: item.location?.placeName,
            }
        })
    }

    async listPage(req: ListProductLocationtRequestDto) {
        const { page, limit, locationIds, productCode } = req

        const skip = (page - 1) * limit

        let filters: any = {
            ...locationIds && locationIds.length > 0 ? { locationId: { $in: locationIds} } : {},
        }

        if (productCode) {
            const productData = await this.productModel.findOne({ productCode, status: 1 })
            if (!productData?._id) {
                return { total: 0, page, limit, totalPages: 0, lists: [] }
            }
            
            filters.productId = productData._id.toString()
        }

        const lists = await this.productLocationModel.aggregate([
            {
                $match: filters
            },
            {
                $lookup: {
                    from: 'products', // Ensure correct collection name
                    let: { productIdStr: { $toObjectId: '$productId' } }, // Convert deptId to ObjectId
                    pipeline: [
                        { $match: { $expr: { $eq: ['$_id', '$$productIdStr'] } } },
                        ...productCode ? [{ $match: { productCode }}] : []
                    ],
                    as: 'product'
                }
            },
            {
                $lookup: {
                    from: 'locations', // Ensure correct collection name
                    let: { locationIdStr: { $toObjectId: '$locationId' } }, // Convert deptId to ObjectId
                    pipeline: [{ $match: { $expr: { $eq: ['$_id', '$$locationIdStr'] } } }],
                    as: 'location'
                }
            },
            { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
            { $unwind: { path: '$location', preserveNullAndEmptyArrays: true } },
            { $skip: skip },
            { $limit: limit }
        ]).exec()
        const total = await this.productLocationModel.countDocuments(filters).exec()
    
        return {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            lists,
        }
    }
    
    async checkProductAndLocationDto(req: CheckProductAndLocationDto) {
        const { productId, locationId } = req

        const checkProduct = await this.productLocationModel.findOne({
            productId,
            locationId
        })

        if (checkProduct?._id) {
            return {
                status: true,
                data: checkProduct
            }
        } else {
            return {
                status: false
            }
        }
    }
}