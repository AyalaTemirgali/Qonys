import {
  IsString,
  IsNotEmpty,
  IsIn,
  IsNumber,
  IsInt,
  IsOptional,
  Min,
  Max,
  MaxLength,
} from 'class-validator';

export class CreatePropertyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(10000)
  description: string;

  @IsIn(['rent', 'sale'])
  dealType: 'rent' | 'sale';

  @IsIn(['apartment', 'house', 'commercial', 'land'])
  propertyType: 'apartment' | 'house' | 'commercial' | 'land';

  @IsNumber()
  @Min(1)
  @Max(9999999999999)
  price: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  city: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  district?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  address: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  rooms?: number;

  @IsNumber()
  @Min(0.01)
  @Max(99999999)
  area: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  floor?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  totalFloors?: number;

  @IsOptional()
  @IsInt()
  @Min(1800)
  @Max(2100)
  yearBuilt?: number;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;
}