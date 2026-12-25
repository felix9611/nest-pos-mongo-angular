import { Body, Controller, Delete, Get, HttpException, HttpStatus, Param, Post, Req } from '@nestjs/common'
import { SysRoleService } from './role.service'
import { CreateSysRole, ListPermissionBody, ListRoleRequestDto, ListSysRoleQuery, SysRoleBody, SysRoleBodyWithMenu, SysRoleQueryRes, UpdateRoleMenuPermissionBody, UpdateSysRole, UpdateSysRoleDto } from './role.dto'
import { ReturnMsg } from 'src/tool/open-api-body'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { JwtPayload } from '../auth/auth.dto'
import { error } from 'node:console'

@Controller('sys/role')
export class SysRoleController {
    constructor(private sysRoleService: SysRoleService){}

    @ApiOperation({ summary: 'Create System Role' })
    @ApiBody({ type: CreateSysRole })
    @ApiResponse({ description: 'If save successful', status: 201, type: SysRoleBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('create')
    async create(@Body() createData: UpdateSysRoleDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.sysRoleService.create(createData)
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }

    @ApiOperation({ summary: 'Update System Role' })
    @ApiBody({ type: UpdateSysRole })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('update')
    async update(@Body() updateDto: UpdateSysRoleDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.sysRoleService.update(updateDto)
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }

    @ApiOperation({ summary: 'Update System Role' })
    @ApiBody({ type: UpdateRoleMenuPermissionBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('update-permission')
    async updateRoleMenuPermission(@Body() updateDto: { id: string, menuIds: any }, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.sysRoleService.updateRoleMenuPermission(updateDto.id, updateDto.menuIds)
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }

    @ApiOperation({ summary: 'Get One by Id' })
    @ApiResponse({ status: 201, type: SysRoleBody })
    @ApiResponse({ description: 'If no data', status: 200, type: ReturnMsg })
    @Get('one/:id')
    async getOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.sysRoleService.getOneById(id)
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }

    @ApiOperation({ summary: 'Void One by Id' })
    @ApiResponse({  description: 'Return message only', status: 200, type: ReturnMsg })
    @Get('remove/:id')
    async removeById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.sysRoleService.invalidateRole(id)
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }

    @ApiOperation({ summary: 'Get all data' })
    @ApiResponse({ status: 201, type: [SysRoleBody] })
    @Get('getAll')
    async getAll(@Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return this.sysRoleService.findAll()
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }
    
    @ApiOperation({ summary: 'Lsit and page' })
    @ApiBody({ type: ListSysRoleQuery })
    @ApiResponse({ status: 200,  type: SysRoleQueryRes })
    @Post('list')
    async listAndPage(@Body() req: ListRoleRequestDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return this.sysRoleService.listPageRole(req)
        } else {
            throw new HttpException(
                {
                    message: 'Access denied'
                },
                HttpStatus.FORBIDDEN,
            )
        }
    }
    
    @ApiOperation({ summary: 'List permission menu list' })
    @ApiBody({ type: ListPermissionBody })
    @ApiResponse({ status: 200,  type: SysRoleBodyWithMenu })
    @Post('list-permission')
    async listPermission(@Body() req: { roleIds: string[] }, @Req() { user }: { user: JwtPayload }) {
        if (!Array.isArray(req?.roleIds)) {
            throw new HttpException({ error: 'This is not true role ids array data!'}, HttpStatus.BAD_REQUEST)
        }
        if (!Array.isArray(user?.roles)) {
            throw new HttpException({ error: 'This is not true user role  array data!'}, HttpStatus.BAD_REQUEST)
        }
        if (user?.superAdmin === true) {
            return this.sysRoleService.loadRoleWithMenu(req.roleIds)
        } else {
            if (req?.roleIds.every(roleId => user?.roles?.includes(roleId))) {
                return this.sysRoleService.loadRoleWithMenu(req.roleIds)
            } else {
                throw new HttpException({ error: 'Access denied' }, HttpStatus.FORBIDDEN)
            }
        }
    }
}