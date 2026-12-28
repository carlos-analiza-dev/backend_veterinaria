import { Module } from '@nestjs/common';
import { DesteteAnimalService } from './destete-animal.service';
import { DesteteAnimalController } from './destete-animal.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DesteteAnimal } from './entities/destete-animal.entity';
import { AnimalFinca } from 'src/animal_finca/entities/animal_finca.entity';

@Module({
  controllers: [DesteteAnimalController],
  imports: [TypeOrmModule.forFeature([DesteteAnimal, AnimalFinca])],
  providers: [DesteteAnimalService],
})
export class DesteteAnimalModule {}
