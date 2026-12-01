import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AdjustmentType } from '@prisma/client';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { AllocateReceiptDto } from './dto/allocate-receipt.dto';
import { CreateInvoiceAdjustmentDto } from './dto/create-invoice-adjustment.dto';
import { CreateInvoiceDto } from './dto/create-invoice.dto';
import { CreateReceiptDto } from './dto/create-receipt.dto';
import { BillingService } from './billing.service';

@UseGuards(AuthGuard('jwt'))
@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService) {}

  @Permissions('billing.read')
  @Get('companies')
  companies() {
    return this.billing.listCompanies();
  }

  @Permissions('billing.read')
  @Get('invoices')
  listInvoices(
    @Query('clientId') clientId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.billing.listInvoices({ clientId, page: p, pageSize: ps });
  }

  @Permissions('billing.read')
  @Get('invoices/:id')
  getInvoice(@Param('id') id: string) {
    return this.billing.getInvoice(id);
  }

  @Permissions('billing.write')
  @Post('invoices')
  createInvoice(@Body() dto: CreateInvoiceDto) {
    return this.billing.createInvoice(dto);
  }

  @Permissions('billing.read')
  @Get('receipts')
  listReceipts(
    @Query('clientId') clientId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.billing.listReceipts({ clientId, page: p, pageSize: ps });
  }

  @Permissions('billing.read')
  @Get('receipts/:id')
  getReceipt(@Param('id') id: string) {
    return this.billing.getReceipt(id);
  }

  @Permissions('billing.write')
  @Post('receipts')
  createReceipt(@Body() dto: CreateReceiptDto) {
    return this.billing.createReceipt(dto);
  }

  @Permissions('billing.write')
  @Post('receipts/:id/allocate')
  allocate(@Param('id') id: string, @Body() dto: AllocateReceiptDto) {
    return this.billing.allocateReceipt(id, dto);
  }

  @Permissions('billing.read')
  @Get('adjustments')
  listAdjustments(
    @Query('type') type?: AdjustmentType,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.billing.listAdjustments({ type, page: p, pageSize: ps });
  }

  @Permissions('billing.write')
  @Post('invoices/:id/adjustments')
  createAdjustment(@Param('id') id: string, @Body() dto: CreateInvoiceAdjustmentDto) {
    return this.billing.createInvoiceAdjustment(id, dto);
  }

  @Permissions('billing.read')
  @Get('outstanding')
  outstanding(
    @Query('clientId') clientId?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 50) || 50));
    return this.billing.outstanding({ clientId, page: p, pageSize: ps });
  }

  @Permissions('billing.read')
  @Get('reminder-logs')
  reminderLogs() {
    return this.billing.listReminderLogs();
  }
}
