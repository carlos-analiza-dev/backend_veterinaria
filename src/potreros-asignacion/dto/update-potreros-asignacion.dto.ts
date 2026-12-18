import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreatePotrerosAsignacionDto } from './create-potreros-asignacion.dto';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class UpdatePotrerosAsignacionDto extends PartialType(
  OmitType(CreatePotrerosAsignacionDto, ['animalesIds'] as const),
) {
  @IsOptional()
  @IsUUID('4', {
    message: 'El identificador del animal debe ser un UUID válido.',
  })
  animalId?: string;

  @IsOptional()
  @IsBoolean({
    message: 'El estado debe ser verdadero o falso.',
  })
  activo?: boolean;
}
