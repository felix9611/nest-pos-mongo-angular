import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument, SchemaType, SchemaTypes, Types } from 'mongoose'
import { BaseSchema } from '../base/baseSchema'
import { isIP } from 'net'

export type BudgetDocument = HydratedDocument<BlackList>

@Schema()
export class BlackList extends BaseSchema {
    @Prop({ 
        type: SchemaTypes.String, 
        required: true,
        unique: true,
        trim: true,
        validate: {
            validator: (value: string) => isIP(value) === 4,
            message: 'Invalid IPv4 address'
        }
    })
    ipAddress!: string

    @Prop({ type: SchemaTypes.String, required: false })
    userAgent!: string

    @Prop({ type: SchemaTypes.String, required: true })
    reason!: string

    @Prop({ type: SchemaTypes.String, required: false })
    asn!: string

    @Prop({ type: SchemaTypes.String, required: false })
    networkProvider!: string

    @Prop({ type: SchemaTypes.String, required: false })
    evidenceRef!: string

    @Prop({ type: SchemaTypes.String, required: false })
    location!: string

    @Prop({ type: SchemaTypes.String, required: false })
    remark!: string
}

export const BlackListSchema = SchemaFactory.createForClass(BlackList)