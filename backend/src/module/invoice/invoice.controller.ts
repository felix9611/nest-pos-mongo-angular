import { Body, Controller, Get, HttpException, HttpStatus, Param, Post, Req } from '@nestjs/common'
import { InvoiceService } from './invoice.service'
import { CreateInvoiceBody, CreateInvoiceDto, CreateInvoiceFromApiDto, DashboardReqDto, DetailInvoiceBody, InvoiceBody, InvoiceListRequestDto, InvoiceQueryReq, InvoiceQueryRes, ListInvoiceQueryReq, ListInvoiceQueryRes } from './invoice.dto'
import { InvoiceQueryService } from './invoice-query.service'
import { ReturnMsg } from 'src/tool/open-api-body'
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger'
import { JwtPayload } from '../auth/auth.dto'

@Controller('invoice')
export class InvoiceController {
    constructor(
        private invoiceService: InvoiceService,
        private invoiceQueryService: InvoiceQueryService
    ) {}

  /*  @ApiOperation({ summary: 'Create Invoice By Other Api' })
    @ApiBody({ type: CreateInvoiceBody })
    @ApiResponse({ description: 'If save successful', status: 201, type: InvoiceBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('api/:source/create')
    async createFromOther(@Param('source') source: string, @Body() createData: CreateInvoiceFromApiDto) {
        return await this.invoiceService.createFromApi(createData, source)
    }*/

    @ApiOperation({ summary: 'Create Invoice' })
    @ApiBody({ type: CreateInvoiceBody })
    @ApiResponse({ description: 'If save successful', status: 201, type: InvoiceBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Post('create')
    async create(@Body() createData: CreateInvoiceDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === false) {
            if (!user.placeIds.includes(createData.locationId)) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            } else {
                return await this.invoiceService.create(createData, 'POS')
            }
        } else {
            return await this.invoiceService.create(createData, 'POS')
        }
    }

    @ApiOperation({ summary: 'Get Invoice by Id' })
    @ApiResponse({ description: 'If save successful', status: 201, type: DetailInvoiceBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Get('one/:id')
    async getOneById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        const data = await this.invoiceService.getOneById(id)
        if (!data) {
            throw new HttpException({ message: 'The data have issue or not found, please contact admin!' }, HttpStatus.BAD_REQUEST)
        }
        if (user.superAdmin === true) {
            return data
        } else {
            if (!user.placeIds.includes(String(data.locationId))) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            } else {
                return data
            }
        }
    }
    

    @ApiOperation({ summary: 'Get Invoice by No.' })
    @ApiResponse({ description: 'If save successful', status: 201, type: DetailInvoiceBody })
    @ApiResponse({ description: 'If not save successful', status: 200, type: ReturnMsg })
    @Get('number/:number')
    async getOneByNumber(@Param('number') number: string, @Req() { user }: { user: JwtPayload }) {
        return await this.invoiceService.getOneByNumber(number)
    }

    @ApiOperation({ summary: 'List Invoice with filter' })
    @ApiBody({ type: ListInvoiceQueryReq })
    @ApiResponse({ description: 'Result', status: 201, type: ListInvoiceQueryRes })
    @Post('filter/list')
    async listWithFilter(@Body() req: InvoiceListRequestDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return this.invoiceService.listWithFilter(req)
        } else {
            if (!user.placeIds?.length) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            if (!req.locationIds?.length) {
                req.locationIds = user.placeIds
            }
            if (req.locationIds.some(locationId => !user.placeIds.includes(locationId))) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            return this.invoiceService.listWithFilter(req)
        }
    }

    @ApiOperation({ summary: 'List Invoice' })
    @ApiBody({ type: ListInvoiceQueryReq })
    @ApiResponse({ description: 'Result', status: 201, type: ListInvoiceQueryRes })
    @Post('list')
    async listAndPage(@Body() req: InvoiceListRequestDto, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return this.invoiceService.listPage(req)
        } else {
            if (!user.placeIds?.length) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            if (!req.locationIds?.length) {
                req.locationIds = user.placeIds
            }
            if (req.locationIds.some(locationId => !user.placeIds.includes(locationId))) {
                throw new HttpException({ message: 'Location access denied' }, HttpStatus.FORBIDDEN)
            }
            return this.invoiceService.listPage(req)
        }
    }

    @ApiOperation({ summary: 'Void One by Id' })
    @ApiResponse({  description: 'Return message only', status: 200, type: ReturnMsg })
    @Get('void/:id')
    async voidById(@Param('id') id: string, @Req() { user }: { user: JwtPayload }) {
        if (user.superAdmin === true) {
            return await this.invoiceService.invalidate(id)
        } else {
            throw new HttpException({ message: 'Access denied' }, HttpStatus.FORBIDDEN)
        }
    }

    @ApiOperation({ summary: 'Invoice Chart Query' })
    @ApiBody({ type: InvoiceQueryReq })
    @ApiResponse({ description: 'Result', status: 201, type: InvoiceQueryRes, isArray: true })
    @Post('query/data-group-by')
    async getByDeptAndQty(@Body() query: DashboardReqDto) {
        return await this.invoiceQueryService.getByDataType(query)
    }
}