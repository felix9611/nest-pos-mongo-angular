import { Body, Controller, Get, HttpException, HttpStatus, Param, Post, Req } from '@nestjs/common'
import { SysMenuService } from './sys-menu.service'
import { ListTreeMenuBody, MainMenuBody, MenuQueryBody, SysMenuBody, SysMenuDto, SysMenuList, TreeMenuBody, UpdateSysMenuDto } from './sys-menu.dto'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { ReturnMsg } from 'src/tool/open-api-body'
import { UpdateSysRole } from '../sys-role/role.dto'
import { JwtPayload } from '../auth/auth.dto'

@Controller('sys/menu')
export class SysMenuController {
    constructor(private menuService: SysMenuService){}

    @ApiOperation({ summary: 'Create Menu' })
    @ApiBody({ type: UpdateSysRole })
    @ApiResponse({ description: 'If save successful', status: 201, type: SysMenuBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('create')
    async create(@Body() createData: UpdateSysMenuDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.menuService.create(createData)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Update Menu' })
    @ApiBody({ type: UpdateSysRole })
    @ApiResponse({ description: 'If save successful', status: 201, type: ReturnMsg })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('update')
    async update(@Body() updateDto: UpdateSysMenuDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.menuService.update(updateDto)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Get Menu by id' })
    @ApiResponse({ description: 'If save successful', status: 201, type: SysMenuBody })
    @ApiResponse({ description: 'If no data', status: 200, type: ReturnMsg })
    @Get('one/:id')
    async getOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.menuService.getOneById(id)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Void One by Id' })
    @ApiResponse({  description: 'Return message only', status: 200, type: ReturnMsg })
    @Get('remove/:id')
    async removeById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.menuService.invalidate(id)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'List menu' })
    @ApiBody({ type: MenuQueryBody })
    @ApiResponse({ description: 'If successful', status: 201, type: TreeMenuBody, isArray: true })
    @Post('list')
    async list(@Body() req: SysMenuList, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return this.menuService.listAllMenu(req)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'All menu items' })
    @ApiResponse({ description: 'If successful', status: 201, type: SysMenuBody, isArray: true })
    @Get('all-menu')
    async getTreeMenu(@Req() { user }: { user: JwtPayload }) {
        if (user?.superAdmin) {
            return this.menuService.getAllMenu()
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'List tree menu' })
    @ApiBody({ type: ListTreeMenuBody })
    @ApiResponse({ description: 'If successful', status: 201, type: TreeMenuBody, isArray: true })
    @Post('user/tree-menu')
    async getTreeMenuById(@Body() data: { ids: string[] }) {
        return await this.menuService.getTreeAllMenuById(data.ids)
    }

    @ApiOperation({ summary: 'List main menus' })
    @ApiResponse({  description: 'Return', status: 200, type: MainMenuBody, isArray: true })
    @Get('main-item')
    async listAllMainIdMenu(@Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return this.menuService.listAllMainIdMenu()
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }
}