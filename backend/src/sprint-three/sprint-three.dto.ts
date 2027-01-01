import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class MilestoneInputDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class ProjectInputDto {
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(240)
  locationText!: string;

  @IsOptional()
  @IsNumberString()
  budget?: string;

  @IsOptional()
  @IsUUID()
  contractorId?: string;

  @IsArray()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => MilestoneInputDto)
  milestones!: MilestoneInputDto[];
}

export class ProgressInputDto {
  @IsString()
  @MinLength(5)
  @MaxLength(4000)
  note!: string;

  @IsOptional()
  @IsUUID()
  milestoneId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  mediaUrls?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(240)
  expenseDescription?: string;

  @IsOptional()
  @IsNumberString()
  expenseAmount?: string;

  @IsOptional()
  @IsDateString()
  spentAt?: string;
}

export class ProjectStatusDto {
  @IsEnum(['PLANNING', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED'])
  status!: 'PLANNING' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED';
}

export class MilestoneStatusDto {
  @IsEnum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DELAYED'])
  status!: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
}

export class ReportInputDto {
  @IsOptional()
  @IsUUID()
  propertyListingId?: string;

  @IsOptional()
  @IsUUID()
  hostelId?: string;

  @IsOptional()
  @IsUUID()
  contractorId?: string;

  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  reason!: string;
}

export class ReportReviewDto {
  @IsEnum(['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'])
  status!: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolutionNote?: string;
}

export class NaturalSearchDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  query!: string;
}

export class RecommendationDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @IsOptional()
  @IsNumberString()
  maxBudget?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  propertyType?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  amenities?: string[];
}

export class IdParamDto {
  @IsUUID()
  id!: string;
}

export class NotificationReadDto {
  @IsArray()
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  ids!: string[];
}

export class UserStatusDto {
  @IsEnum(['ACTIVE', 'SUSPENDED'])
  status!: 'ACTIVE' | 'SUSPENDED';
}

export class AdminUserQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page?: number;
}
