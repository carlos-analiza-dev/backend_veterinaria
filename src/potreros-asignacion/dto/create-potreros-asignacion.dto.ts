import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreatePotrerosAsignacionDto {
  @IsNotEmpty({
    message: 'Debe seleccionar un potrero para realizar la asignación.',
  })
  @IsUUID('4', {
    message: 'El identificador del potrero debe ser un UUID válido.',
  })
  potreroId: string;

  @IsNotEmpty({
    message: 'Debe seleccionar al menos un animal para realizar la asignación.',
  })
  @IsArray({
    message: 'Los animales seleccionados deben enviarse en una lista.',
  })
  @ArrayMinSize(1, {
    message: 'Debe seleccionar al menos un animal para realizar la asignación.',
  })
  @ArrayUnique({
    message: 'No se permite seleccionar el mismo animal más de una vez.',
  })
  @IsUUID('4', {
    each: true,
    message: 'Todos los identificadores de animales deben ser UUID válidos.',
  })
  animalesIds: string[];

  @IsNotEmpty({
    message: 'La fecha de entrada es obligatoria.',
  })
  @IsDateString(
    {},
    {
      message: 'La fecha de entrada debe tener un formato válido (YYYY-MM-DD).',
    },
  )
  fecha_entrada: string;

  @IsOptional()
  @IsDateString(
    {},
    {
      message: 'La fecha de salida debe tener un formato válido (YYYY-MM-DD).',
    },
  )
  fecha_salida?: string;

  @IsOptional()
  @IsString({
    message: 'Las observaciones deben ser un texto válido.',
  })
  @MaxLength(1000, {
    message: 'Las observaciones no pueden superar los 1000 caracteres.',
  })
  observaciones?: string;

  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value === 'true' || value === '1';
    }

    if (typeof value === 'number') {
      return value === 1;
    }

    if (typeof value === 'boolean') {
      return value;
    }

    return true;
  })
  @IsOptional()
  @IsBoolean({ message: 'El valor activo debe ser verdadero o falso' })
  activo?: boolean;
}
