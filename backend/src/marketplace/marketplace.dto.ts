import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { EnquiryStatus, PaymentMethod, PropertyType } from '@prisma/client';

export class PlaceDto {
  @IsString()
  @Length(2, 100)
  city!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  addressLine?: string;
}

export class PropertyInputDto {
  @IsString()
  @Length(4, 160)
  title!: string;

  @IsString()
  @Length(20, 10000)
  description!: string;

  @IsEnum(PropertyType)
  propertyType!: PropertyType;

  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  monthlyRent!: string;

  @ValidateNested()
  @Type(() => PlaceDto)
  location!: PlaceDto;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  amenities!: string[];

  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  images!: string[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  bedrooms?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  bathrooms?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100000)
  areaSquareFeet?: number;
}

export class PropertySearchDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  area?: string;

  @IsOptional()
  @IsEnum(PropertyType)
  propertyType?: PropertyType;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  minRent?: string;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  maxRent?: string;

  @IsOptional()
  @IsString()
  amenities?: string;
}

export class EnquiryDto {
  @IsString()
  @Length(10, 4000)
  message!: string;
}

export class EnquiryStatusDto {
  @IsEnum(EnquiryStatus)
  status!: EnquiryStatus;
}

export class ActiveStateDto {
  @IsBoolean()
  active!: boolean;
}

export class AvailabilityDto {
  @IsBoolean()
  available!: boolean;
}

export class HostelRoomInputDto {
  @IsOptional()
  @IsUUID()
  id?: string;

  @IsString()
  @Length(2, 80)
  name!: string;

  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  monthlyPrice!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  capacity!: number;

  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  amenities!: string[];

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsString({ each: true })
  beds!: string[];
}

export class HostelInputDto {
  @IsString()
  @Length(3, 160)
  name!: string;

  @IsString()
  @Length(20, 10000)
  description!: string;

  @ValidateNested()
  @Type(() => PlaceDto)
  location!: PlaceDto;

  @IsString()
  @Length(2, 40)
  genderPolicy!: string;

  @IsString()
  @Length(10, 5000)
  rules!: string;

  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(2048, { each: true })
  images!: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => HostelRoomInputDto)
  rooms?: HostelRoomInputDto[];
}

export class HostelSearchDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  minPrice?: string;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  maxPrice?: string;

  @IsOptional()
  @IsString()
  amenities?: string;

  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : value === 'true'))
  @IsBoolean()
  availableOnly?: boolean;
}

export class AgreementInputDto {
  @IsEmail()
  tenantEmail!: string;

  @IsOptional()
  @IsUUID()
  propertyListingId?: string;

  @IsOptional()
  @IsUUID()
  bedId?: string;

  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  monthlyRent!: string;

  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  depositAmount!: string;

  @IsDateString()
  startDate!: string;

  @IsInt()
  @Min(1)
  @Max(28)
  rentDueDay!: number;
}

export class ChargeInputDto {
  @IsUUID()
  agreementId!: string;

  @IsDateString()
  periodStart!: string;

  @IsDateString()
  periodEnd!: string;

  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  amountDue!: string;

  @IsDateString()
  dueDate!: string;
}

export class PaymentInputDto {
  @IsUUID()
  chargeId!: string;

  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  amount!: string;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @IsDateString()
  receivedAt!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ContractorServiceInputDto {
  @IsString()
  @Length(2, 100)
  categoryName!: string;

  @IsString()
  @Length(10, 1500)
  description!: string;

  @IsOptional()
  @Matches(/^\d{1,12}(\.\d{1,2})?$/)
  minimumPrice?: string;
}

export class ContractorPortfolioInputDto {
  @IsString()
  @Length(3, 160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;

  @IsString()
  @MaxLength(2048)
  imageUrl!: string;
}

export class ContractorInputDto {
  @IsString()
  @Length(3, 140)
  displayName!: string;

  @IsString()
  @Length(20, 3000)
  bio!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(80)
  yearsActive?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ContractorServiceInputDto)
  services!: ContractorServiceInputDto[];

  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => ContractorPortfolioInputDto)
  portfolio!: ContractorPortfolioInputDto[];
}

export class ContractorSearchDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;
}
