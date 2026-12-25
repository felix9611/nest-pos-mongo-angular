import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument, SchemaTypes, Types } from 'mongoose'

export type InvRecordDocument = HydratedDocument<InvRecord>
@Schema()
export class InvRecord {
    _id!: Types.ObjectId

    @Prop({ type: SchemaTypes.String, required: true, ref: 'Product', index: true })
    productId!: string

    @Prop({ type: SchemaTypes.String, ref: 'Location' })
    locFrom!: string
    
    @Prop({ type: SchemaTypes.String, ref: 'Location' })
    locTo!: string

    @Prop({ type: SchemaTypes.Number })
    qty?: number

    @Prop({ type: SchemaTypes.Double })
    cost?: number

    @Prop({ type: Types.ObjectId })
    staffId?: Types.ObjectId

    @Prop({ type: SchemaTypes.Date, default: Date.now })
    createdAt!: string
}

export const InvRecordSchema = SchemaFactory.createForClass(InvRecord)