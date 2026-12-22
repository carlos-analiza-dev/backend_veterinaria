import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, LessThan } from 'typeorm';

import { PotrerosRotacione } from './entities/potreros-rotacione.entity';
import { EstadoRotacion } from 'src/interfaces/rotaciones/rotaciones-potreros.enum';
import { MailService } from 'src/mail/mail.service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class AlertsRotacionesService {
  private readonly logger = new Logger(AlertsRotacionesService.name);

  private readonly DIAS_ANTICIPACION = 3;

  constructor(
    @InjectRepository(PotrerosRotacione)
    private readonly rotacionesRepository: Repository<PotrerosRotacione>,

    private readonly mailService: MailService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_7AM, {
    name: 'alertas-rotaciones-diarias',
    timeZone: 'America/Tegucigalpa',
  })
  async ejecutarAlertasDiarias() {
    this.logger.log('Iniciando ejecución automática de alertas de rotaciones');

    await this.procesarAlertasRotaciones();
  }

  async procesarAlertasRotaciones() {
    try {
      await Promise.all([
        this.notificarRotacionesProximas(),
        this.notificarRotacionesVencidas(),
      ]);

      this.logger.log('Alertas de rotaciones procesadas correctamente');
    } catch (error) {
      this.logger.error('Error procesando alertas de rotaciones');
    }
  }

  async notificarRotacionesProximas() {
    const hoy = this.obtenerFechaActual();
    const fechaLimite = this.agregarDias(hoy, this.DIAS_ANTICIPACION);

    const rotaciones = await this.rotacionesRepository.find({
      where: {
        fecha_inicio: Between(hoy, fechaLimite),
        estado: EstadoRotacion.PROGRAMADA,
      },
      relations: {
        potrero: {
          finca: {
            propietario: true,
          },
        },
      },
      order: {
        fecha_inicio: 'ASC',
      },
    });

    await this.enviarAlertasAgrupadas(rotaciones, 'proximas');
  }

  async notificarRotacionesVencidas() {
    const hoy = this.obtenerFechaActual();

    const rotaciones = await this.rotacionesRepository.find({
      where: {
        fecha_fin: LessThan(hoy),
        estado: In([EstadoRotacion.PROGRAMADA, EstadoRotacion.EN_CURSO]),
      },
      relations: {
        potrero: {
          finca: {
            propietario: true,
          },
        },
      },
      order: {
        fecha_fin: 'ASC',
      },
    });

    await this.enviarAlertasAgrupadas(rotaciones, 'vencidas');
  }

  private async enviarAlertasAgrupadas(
    rotaciones: PotrerosRotacione[],
    tipo: 'proximas' | 'vencidas',
  ) {
    if (!rotaciones.length) {
      return;
    }

    const rotacionesPorPropietario = new Map<
      string,
      {
        email: string;
        nombre: string;
        rotaciones: PotrerosRotacione[];
      }
    >();

    for (const rotacion of rotaciones) {
      const propietario = rotacion.potrero?.finca?.propietario;

      if (!propietario?.id || !propietario.email) {
        continue;
      }

      if (!rotacionesPorPropietario.has(propietario.id)) {
        rotacionesPorPropietario.set(propietario.id, {
          email: propietario.email,
          nombre: propietario.nombre,
          rotaciones: [],
        });
      }

      rotacionesPorPropietario.get(propietario.id)!.rotaciones.push(rotacion);
    }

    for (const propietario of rotacionesPorPropietario.values()) {
      try {
        const rotacionesFormateadas = propietario.rotaciones.map((rotacion) =>
          this.formatearRotacion(rotacion),
        );

        if (tipo === 'proximas') {
          await this.mailService.sendRotacionesProximas(
            propietario.email,
            propietario.nombre,
            rotacionesFormateadas,
          );
        } else {
          await this.mailService.sendRotacionesVencidas(
            propietario.email,
            propietario.nombre,
            rotacionesFormateadas,
          );
        }
      } catch (error) {
        this.logger.error(
          `Error enviando alerta ${tipo} a ${propietario.email}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  private formatearRotacion(rotacion: PotrerosRotacione) {
    return {
      nombre_potrero: rotacion.potrero?.nombre || 'Sin nombre',
      nombre_finca: rotacion.potrero?.finca?.nombre_finca || 'Sin nombre',
      fecha_inicio: this.formatearFecha(rotacion.fecha_inicio),
      fecha_fin: this.formatearFecha(rotacion.fecha_fin),
      cantidad_animales: rotacion.cantidad_animales,
      dias_descanso: rotacion.dias_descanso,
      estado: rotacion.estado,
      observaciones: rotacion.observaciones || '',
    };
  }

  private obtenerFechaActual(): string {
    const fecha = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Tegucigalpa',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());

    return fecha;
  }

  private agregarDias(fecha: string, dias: number): string {
    const [year, month, day] = fecha.split('-').map(Number);

    const nuevaFecha = new Date(Date.UTC(year, month - 1, day + dias));

    return nuevaFecha.toISOString().slice(0, 10);
  }

  private formatearFecha(fecha: string): string {
    const [year, month, day] = fecha.split('-');

    return `${day}/${month}/${year}`;
  }
}
