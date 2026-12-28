import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  EstadoDestete,
  TipoDestete,
} from 'src/interfaces/destete/destetes.enums';

export class CreateDesteteAnimalDto {
  @IsUUID('4', {
    message: 'El identificador del animal debe ser un UUID válido.',
  })
  animalId: string;

  @IsDateString(
    {},
    {
      message:
        'La fecha de destete programada debe tener un formato de fecha válido (YYYY-MM-DD).',
    },
  )
  fecha_destete_programada: string;

  @IsOptional()
  @IsDateString(
    {},
    {
      message:
        'La fecha de destete debe tener un formato de fecha válido (YYYY-MM-DD).',
    },
  )
  fecha_destete?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        'El peso al destete debe ser un número válido con máximo 2 decimales.',
    },
  )
  @IsPositive({
    message: 'El peso al destete debe ser mayor que cero.',
  })
  peso_destete?: number;

  @IsOptional()
  @IsEnum(TipoDestete, {
    message: `El tipo de destete debe ser uno de los siguientes valores: ${Object.values(TipoDestete).join(', ')}.`,
  })
  tipo_destete?: TipoDestete;

  @IsOptional()
  @IsEnum(EstadoDestete, {
    message: `El estado del destete debe ser uno de los siguientes valores: ${Object.values(EstadoDestete).join(', ')}.`,
  })
  estado?: EstadoDestete;

  @IsOptional()
  @IsString({
    message: 'Las observaciones deben ser un texto válido.',
  })
  @MaxLength(5000, {
    message: 'Las observaciones no pueden superar los 5000 caracteres.',
  })
  observaciones?: string;

  @IsOptional()
  @IsString({
    message: 'El nombre del responsable debe ser un texto válido.',
  })
  @MinLength(2, {
    message: 'El nombre del responsable debe tener al menos 2 caracteres.',
  })
  @MaxLength(150, {
    message: 'El nombre del responsable no puede superar los 150 caracteres.',
  })
  responsable?: string;
}
