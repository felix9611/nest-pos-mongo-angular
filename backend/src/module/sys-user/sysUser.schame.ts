
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument, SchemaTypes, Types } from 'mongoose'
import { BaseSchema } from '../base/baseSchema'
import { Department, DepartmentSchema } from '../department/department.schame'
import { SysRole, SysRoleSchema } from '../sys-role/role.schame'

export type SysUserDocument = HydratedDocument<SysUser>
@Schema()
export class SysUser extends BaseSchema {
    @Prop({ type: SchemaTypes.String, required: true, index: true })
    username!: string

    @Prop({ type: SchemaTypes.String, required: true })
    password!: string

    @Prop({ type: SchemaTypes.String })
    avatarBase64?: string

    @Prop({ type: SchemaTypes.Boolean, required: true })
    superAdmin?: boolean

    @Prop({ type: SchemaTypes.Boolean, required: true })
    manager?: boolean

    @Prop({ type: [Types.ObjectId], required: true, ref: 'Department' })
    deptIds!: Types.ObjectId[]

    @Prop({ type: [Types.ObjectId], required: true, ref: 'Department' })
    placeIds!: Types.ObjectId[]

    @Prop({ type: SchemaTypes.String })
    email?: string

    @Prop({ type: SchemaTypes.Date })
    lastLogin?: Date

    @Prop({ type: [Types.ObjectId], ref: 'SysRole' })
    roles?: Types.ObjectId[]

}

export const SysUserSchema = SchemaFactory.createForClass(SysUser)