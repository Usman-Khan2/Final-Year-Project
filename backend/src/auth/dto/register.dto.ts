import { IsEmail, IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  displayName!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(128)
  password!: string;

  @IsIn(['TENANT', 'LANDLORD', 'HOSTEL_MANAGER', 'CONTRACTOR'])
  role!: string;

  @IsString()
  @MaxLength(30)
  phone!: string;
}
