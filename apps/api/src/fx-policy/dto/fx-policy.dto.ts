import { IsEnum, IsInt, IsString, Length, Min } from "class-validator";

export enum FxFallbackBehaviorDto {
  block = "block",
  last_known_with_alert = "last_known_with_alert",
}

export class PutFxPolicyDto {
  @IsString()
  @Length(1, 100)
  provider!: string;

  @IsInt()
  @Min(1)
  stalenessHours!: number;

  @IsEnum(FxFallbackBehaviorDto)
  fallbackBehavior!: FxFallbackBehaviorDto;
}
