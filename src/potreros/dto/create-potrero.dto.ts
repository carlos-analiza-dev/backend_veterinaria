import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  IsNumber,
  IsEnum,
  IsBoolean,
  IsArray,
  IsObject,
  IsPositive,
  IsInt,
  IsLatitude,
  IsLongitude,
  MaxLength,
  Min,
  ValidateNested,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';

import { EstadoPotrero } from 'src/interfaces/potreros/estado-potrero.enum';

class GeometriaPotreroDto {
  @IsString({ message: 'El tipo de geometría debe ser una cadena de texto.' })
  @IsIn(['Polygon'], {
    message: 'El tipo de geometría debe ser Polygon.',
  })
  type: 'Polygon';

  @IsArray({ message: 'Las coordenadas deben ser un arreglo.' })
  coordinates: number[][][];
}

class MarcadorPotreroDto {
  @IsString({ message: 'El nombre del marcador debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre del marcador es obligatorio.' })
  @MaxLength(150, {
    message: 'El nombre del marcador no puede superar los 150 caracteres.',
  })
  nombre: string;

  @Type(() => Number)
  @IsLatitude({ message: 'La latitud debe ser válida.' })
  latitud: number;

  @Type(() => Number)
  @IsLongitude({ message: 'La longitud debe ser válida.' })
  longitud: number;

  @IsOptional()
  @IsString({ message: 'El tipo de marcador debe ser un texto.' })
  tipo?: string;
}

export class CreatePotreroDto {
  @IsString({ message: 'El nombre debe ser un texto.' })
  @IsNotEmpty({ message: 'El nombre del potrero es obligatorio.' })
  @MaxLength(150, {
    message: 'El nombre no puede superar los 150 caracteres.',
  })
  nombre: string;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser un texto.' })
  descripcion?: string;

  @IsUUID('4', { message: 'La finca seleccionada no es válida.' })
  @IsNotEmpty({ message: 'La finca es obligatoria.' })
  fincaId: string;

  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'El área debe ser un número con máximo 2 decimales.' },
  )
  @IsPositive({ message: 'El área debe ser mayor que cero.' })
  area_hectareas: number;

  @IsOptional()
  @IsString({ message: 'El tipo de pastura debe ser un texto.' })
  @MaxLength(150, {
    message: 'El tipo de pastura no puede superar los 150 caracteres.',
  })
  tipo_pastura?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'La capacidad de carga debe ser un número válido.' },
  )
  @Min(0, {
    message: 'La capacidad de carga no puede ser negativa.',
  })
  capacidad_carga?: number;

  @IsOptional()
  @IsString({ message: 'La unidad de capacidad debe ser un texto.' })
  @MaxLength(30, {
    message: 'La unidad de capacidad no puede superar los 30 caracteres.',
  })
  unidad_capacidad?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Los días de descanso deben ser un número entero.' })
  @Min(0, {
    message: 'Los días de descanso no pueden ser negativos.',
  })
  dias_descanso_recomendado?: number;

  @IsOptional()
  @IsEnum(EstadoPotrero, {
    message: 'El estado del potrero no es válido.',
  })
  estado?: EstadoPotrero;

  @IsOptional()
  @IsObject({ message: 'La geometría debe ser un objeto válido.' })
  @ValidateNested()
  @Type(() => GeometriaPotreroDto)
  geometria?: GeometriaPotreroDto;

  @IsOptional()
  @IsArray({ message: 'Los marcadores deben ser un arreglo.' })
  @ValidateNested({ each: true })
  @Type(() => MarcadorPotreroDto)
  marcadores?: MarcadorPotreroDto[];

  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser un texto.' })
  observaciones?: string;

  @IsOptional()
  @IsBoolean({ message: 'El campo activo debe ser verdadero o falso.' })
  activo?: boolean;
}
