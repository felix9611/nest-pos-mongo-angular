import { Body, Controller, Delete, Get, HttpException, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common'
import { BlacklsitService } from './blacklist.service';
import { BlackListCreateDto, ListBlacklistRequestDto } from './blacklist.dto';
import { JwtPayload } from '../auth/auth.dto';
import { AuthGuard } from '../auth/AuthGuard';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BlackList } from './blacklist.schema';
import { ReturnMsg } from 'src/tool/open-api-body';

@Controller('base/blacklist')
export class BlacklistController {
  constructor(private readonly blacklsitService: BlacklsitService) {}
    
    @ApiOperation({ summary: 'Create Blacklist' })
    @Post('create')
    @UseGuards(AuthGuard)
    async create(@Body() createData: BlackListCreateDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
          return this.blacklsitService.create(createData)
        } else {
          throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Update Blacklist' })
    @Post('update')
    @UseGuards(AuthGuard)
    async update(@Body() create: BlackList, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
          return this.blacklsitService.update(create)
        } else {
          throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Get one data by id'})
    @Get('one/:id')
    async getOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
          return await this.blacklsitService.getOneById(id)
        } else {
          throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Void data by Id'})
    @ApiResponse({ description: 'Return message only', status: 200, type: ReturnMsg })
    @Delete('remove/:id')
    @UseGuards(AuthGuard)
    async remove(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
      if (user.superAdmin) {
        return this.blacklsitService.voidOne(id)
      } else {
        throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
      }
   }

  @ApiOperation({ summary: 'Page and list'})
  @Post('list')
  @UseGuards(AuthGuard)
  async listAndPage(@Body() req: ListBlacklistRequestDto, @Req() { user }: { user: JwtPayload }) {
    if (user.superAdmin === true) {
      return this.blacklsitService.listPage(req)
    } else {
       throw new HttpException({message: 'Access denied'}, HttpStatus.FORBIDDEN)
    }
  }
}