import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsPositive, Min } from 'class-validator';
export class PaginationDto{

    @IsOptional()
    @IsPositive()
    @IsInt()
    @Type(()=> Number)
    limit?: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    @Type(()=> Number)
    offset?: number;


}