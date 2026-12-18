import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { EstadoRotacion } from 'src/interfaces/rotaciones/rotaciones-potreros.enum';

export class CreatePotrerosRotacioneDto {
  @IsUUID('4', {
    message: 'El identificador del potrero debe ser un UUID válido.',
  })
  @IsNotEmpty({
    message: 'Debe seleccionar un potrero para registrar la rotación.',
  })
  potreroId: string;

  @IsDateString(
    {},
    {
      message:
        'La fecha de inicio debe ser una fecha válida con formato YYYY-MM-DD.',
    },
  )
  @IsNotEmpty({
    message: 'La fecha de inicio de la rotación es obligatoria.',
  })
  fecha_inicio: string;

  @IsDateString(
    {},
    {
      message:
        'La fecha de finalización debe ser una fecha válida con formato YYYY-MM-DD.',
    },
  )
  @IsNotEmpty({
    message: 'La fecha de finalización de la rotación es obligatoria.',
  })
  fecha_fin: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({
    message: 'Los días de descanso deben ser un número entero.',
  })
  @Min(0, {
    message: 'Los días de descanso no pueden ser negativos.',
  })
  dias_descanso?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({
    message: 'La cantidad de animales debe ser un número entero.',
  })
  @Min(0, {
    message: 'La cantidad de animales no puede ser negativa.',
  })
  cantidad_animales?: number;

  @IsOptional()
  @IsEnum(EstadoRotacion, {
    message: `El estado de la rotación debe ser uno de los siguientes: ${Object.values(EstadoRotacion).join(', ')}.`,
  })
  estado?: EstadoRotacion;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({
    message: 'Las observaciones deben ser un texto válido.',
  })
  @MaxLength(2000, {
    message: 'Las observaciones no pueden superar los 2000 caracteres.',
  })
  observaciones?: string;
}
