import { Module } from '@nestjs/common';
import { PotrerosAsignacionService } from './potreros-asignacion.service';
import { PotrerosAsignacionController } from './potreros-asignacion.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PotrerosAsignacion } from './entities/potreros-asignacion.entity';
import { Potrero } from 'src/potreros/entities/potrero.entity';
import { AnimalFinca } from 'src/animal_finca/entities/animal_finca.entity';

@Module({
  controllers: [PotrerosAsignacionController],
  imports: [
    TypeOrmModule.forFeature([PotrerosAsignacion, Potrero, AnimalFinca]),
  ],
  providers: [PotrerosAsignacionService],
})
export class PotrerosAsignacionModule {}
