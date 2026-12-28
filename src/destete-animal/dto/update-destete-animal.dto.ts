import { PartialType } from '@nestjs/mapped-types';
import { CreateDesteteAnimalDto } from './create-destete-animal.dto';

export class UpdateDesteteAnimalDto extends PartialType(CreateDesteteAnimalDto) {}
