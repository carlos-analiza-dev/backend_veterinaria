import { PartialType } from '@nestjs/mapped-types';
import { CreatePotrerosRotacioneDto } from './create-potreros-rotacione.dto';

export class UpdatePotrerosRotacioneDto extends PartialType(CreatePotrerosRotacioneDto) {}
