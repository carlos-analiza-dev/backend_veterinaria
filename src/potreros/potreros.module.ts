import { Module } from '@nestjs/common';
import { PotrerosService } from './potreros.service';
import { PotrerosController } from './potreros.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Potrero } from './entities/potrero.entity';
import { FincasGanadero } from 'src/fincas_ganadero/entities/fincas_ganadero.entity';
import { AuthClientesModule } from 'src/auth-clientes/auth-clientes.module';

@Module({
  imports: [TypeOrmModule.forFeature([Potrero, FincasGanadero])],
  controllers: [PotrerosController],
  providers: [PotrerosService, AuthClientesModule],
})
export class PotrerosModule {}
