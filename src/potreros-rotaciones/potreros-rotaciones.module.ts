import { Module } from '@nestjs/common';
import { PotrerosRotacionesService } from './potreros-rotaciones.service';
import { PotrerosRotacionesController } from './potreros-rotaciones.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PotrerosRotacione } from './entities/potreros-rotacione.entity';
import { Potrero } from 'src/potreros/entities/potrero.entity';
import { AlertsRotacionesService } from './rotaciones-alerts.service';
import { MailService } from 'src/mail/mail.service';

@Module({
  controllers: [PotrerosRotacionesController],
  imports: [TypeOrmModule.forFeature([PotrerosRotacione, Potrero])],
  providers: [PotrerosRotacionesService, AlertsRotacionesService, MailService],
})
export class PotrerosRotacionesModule {}
