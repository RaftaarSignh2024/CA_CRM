import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ExpenseStatus } from '@prisma/client';
import { Permissions } from '../../common/decorators/permissions.decorator';
import { CreateExpenseCategoryDto } from './dto/create-expense-category.dto';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { TransitionExpenseDto } from './dto/transition-expense.dto';
import { ExpensesService } from './expenses.service';

@UseGuards(AuthGuard('jwt'))
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get('categories')
  listCategories() {
    return this.expenses.listCategories();
  }

  @Permissions('setup.admin')
  @Post('categories')
  createCategory(@Body() dto: CreateExpenseCategoryDto) {
    return this.expenses.createCategory(dto);
  }

  @Get('my')
  listMy(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('status') status?: ExpenseStatus,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    const p = Math.max(1, Number(page ?? 1) || 1);
    const ps = Math.min(200, Math.max(1, Number(pageSize ?? 25) || 25));
    return this.expenses.listMy({ from, to, status, page: p, pageSize: ps });
  }

  @Post()
  create(@Body() dto: CreateExpenseDto) {
    return this.expenses.create(dto);
  }

  @Post(':id/transition')
  transition(@Param('id') id: string, @Body() dto: TransitionExpenseDto) {
    return this.expenses.transition(id, dto.status);
  }
}

