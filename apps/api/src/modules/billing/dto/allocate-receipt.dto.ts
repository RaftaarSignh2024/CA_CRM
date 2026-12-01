import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsString, ValidateNested } from 'class-validator';

export class AllocateReceiptLineDto {
  @IsString()
  @IsNotEmpty()
  invoiceId!: string;

  @IsString()
  @IsNotEmpty()
  amount!: string;
}

export class AllocateReceiptDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AllocateReceiptLineDto)
  allocations!: AllocateReceiptLineDto[];
}
