import { IsEnum, IsOptional, IsString, Length } from "class-validator";

export enum NotificationChannelDto {
  email = "email",
  sms = "sms",
  push = "push",
  in_app = "in_app",
}

export class SendNotificationDto {
  @IsEnum(NotificationChannelDto)
  channel!: NotificationChannelDto;

  @IsString()
  @Length(1, 300)
  recipient!: string;

  @IsString()
  @Length(1, 200)
  template!: string;

  @IsOptional()
  @IsString()
  @Length(0, 300)
  subject?: string;

  @IsOptional()
  @IsString()
  body?: string;
}
