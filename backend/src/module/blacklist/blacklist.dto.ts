export interface BlackListCreateDto {
    _id: string
    ipAddress: string
    userAgent: string
    reason: string
    asn: string
    networkProvider: string
    evidenceRef: string
    location: string
    remark?: string
}

export interface ListBlacklistRequestDto {
    page: number
    limit: number
    ipAddress?: string
    asn?: string
    name?: string
}