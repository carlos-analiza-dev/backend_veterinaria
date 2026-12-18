import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { PotrerosRotacione } from './entities/potreros-rotacione.entity';
import { Potrero } from 'src/potreros/entities/potrero.entity';
import { CreatePotrerosRotacioneDto } from './dto/create-potreros-rotacione.dto';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { UpdatePotrerosRotacioneDto } from './dto/update-potreros-rotacione.dto';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';
import { getPropietarioId } from 'src/utils/get-propietario-id';
import { EstadoRotacion } from 'src/interfaces/rotaciones/rotaciones-potreros.enum';

@Injectable()
export class PotrerosRotacionesService {
  constructor(
    @InjectRepository(PotrerosRotacione)
    private readonly rotacionRepo: Repository<PotrerosRotacione>,

    @InjectRepository(Potrero)
    private readonly potreroRepo: Repository<Potrero>,
  ) {}

  async create(dto: CreatePotrerosRotacioneDto) {
    const {
      potreroId,
      fecha_inicio,
      fecha_fin,
      dias_descanso,
      cantidad_animales,
      estado,
      observaciones,
    } = dto;

    this.validarFechas(fecha_inicio, fecha_fin);

    const potrero = await this.potreroRepo.findOne({
      where: {
        id: potreroId,
        activo: true,
      },
    });

    if (!potrero) {
      throw new NotFoundException(
        'El potrero seleccionado no existe o se encuentra inactivo.',
      );
    }

    const diasDescansoRecomendado = potrero.dias_descanso_recomendado ?? 30;

    await this.validarDisponibilidadRotacion(
      potreroId,
      fecha_inicio,
      fecha_fin,
      diasDescansoRecomendado,
    );

    const rotacion = this.rotacionRepo.create({
      potreroId,
      potrero,
      fecha_inicio,
      fecha_fin,
      dias_descanso: dias_descanso ?? diasDescansoRecomendado,
      cantidad_animales: cantidad_animales ?? 0,
      estado: estado ?? EstadoRotacion.PROGRAMADA,
      observaciones,
    });

    const resultado = await this.rotacionRepo.save(rotacion);

    return {
      message: 'La rotación del potrero fue registrada correctamente.',
      data: await this.findOne(resultado.id),
    };
  }

  async findAll(cliente: Cliente, paginationDto: PaginationDto) {
    const propietarioId = getPropietarioId(cliente);
    const { offset = 1, limit = 10, potreroId } = paginationDto;

    const query = this.rotacionRepo
      .createQueryBuilder('rotacion')
      .innerJoinAndSelect('rotacion.potrero', 'potrero')
      .innerJoin('potrero.finca', 'finca')
      .innerJoin('finca.propietario', 'propietario')
      .where('propietario.id = :propietarioId', { propietarioId })
      .andWhere('finca.isActive = :fincaActiva', {
        fincaActiva: true,
      })
      .orderBy('rotacion.createdAt', 'DESC');

    if (potreroId) {
      query.andWhere('rotacion.potreroId = :potreroId', {
        potreroId,
      });
    }

    const [data, total] = await query
      .skip((offset - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      meta: {
        total,
        offset,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const rotacion = await this.rotacionRepo.findOne({
      where: { id },
      relations: {
        potrero: true,
      },
    });

    if (!rotacion) {
      throw new NotFoundException(
        'La rotación solicitada no existe o no se encuentra registrada.',
      );
    }

    return rotacion;
  }

  async update(id: string, dto: UpdatePotrerosRotacioneDto) {
    const rotacion = await this.findOne(id);

    const potreroId = dto.potreroId ?? rotacion.potreroId;

    const fechaInicio = dto.fecha_inicio ?? rotacion.fecha_inicio;
    const fechaFin = dto.fecha_fin ?? rotacion.fecha_fin;

    this.validarFechas(fechaInicio, fechaFin);

    let potrero = rotacion.potrero;

    if (potreroId !== rotacion.potreroId) {
      potrero = await this.potreroRepo.findOne({
        where: {
          id: potreroId,
          activo: true,
        },
      });

      if (!potrero) {
        throw new NotFoundException(
          'El potrero seleccionado no existe o se encuentra inactivo.',
        );
      }
    }

    const diasDescansoRecomendado = potrero.dias_descanso_recomendado ?? 30;

    await this.validarDisponibilidadRotacion(
      potreroId,
      fechaInicio,
      fechaFin,
      diasDescansoRecomendado,
      id,
    );

    rotacion.potrero = potrero;
    rotacion.potreroId = potrero.id;

    rotacion.fecha_inicio = fechaInicio;
    rotacion.fecha_fin = fechaFin;

    rotacion.dias_descanso =
      dto.dias_descanso ??
      (dto.fecha_inicio !== undefined || dto.fecha_fin !== undefined
        ? diasDescansoRecomendado
        : rotacion.dias_descanso);

    if (dto.cantidad_animales !== undefined) {
      rotacion.cantidad_animales = dto.cantidad_animales;
    }

    if (dto.estado !== undefined) {
      rotacion.estado = dto.estado;
    }

    if (dto.observaciones !== undefined) {
      rotacion.observaciones = dto.observaciones;
    }

    await this.rotacionRepo.save(rotacion);

    return {
      message: 'La rotación del potrero fue actualizada correctamente.',
      data: await this.findOne(id),
    };
  }
  async remove(id: string) {
    const rotacion = await this.findOne(id);

    await this.rotacionRepo.remove(rotacion);

    return {
      message: 'La rotación del potrero fue eliminada correctamente.',
    };
  }

  private validarFechas(fechaInicio: string, fechaFin: string): void {
    const formatoFecha = /^\d{4}-\d{2}-\d{2}$/;

    const esFechaValida = (fecha: string) => {
      if (!formatoFecha.test(fecha)) return false;

      const [year, month, day] = fecha.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));

      return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
      );
    };

    if (!esFechaValida(fechaInicio) || !esFechaValida(fechaFin)) {
      throw new BadRequestException(
        'Las fechas deben tener un formato válido YYYY-MM-DD.',
      );
    }

    if (fechaInicio > fechaFin) {
      throw new BadRequestException(
        'La fecha de inicio no puede ser posterior a la fecha de finalización.',
      );
    }
  }

  private calcularDiasEntreFechas(
    fechaInicio: string,
    fechaFin: string,
  ): number {
    const inicio = new Date(`${fechaInicio}T00:00:00.000Z`).getTime();
    const fin = new Date(`${fechaFin}T00:00:00.000Z`).getTime();

    return Math.round((fin - inicio) / (1000 * 60 * 60 * 24));
  }

  private calcularDiasDescansoReal(
    fechaFinAnterior: string,
    fechaInicioSiguiente: string,
  ): number {
    return Math.max(
      0,
      this.calcularDiasEntreFechas(fechaFinAnterior, fechaInicioSiguiente) - 1,
    );
  }

  private async validarDisponibilidadRotacion(
    potreroId: string,
    fechaInicio: string,
    fechaFin: string,
    diasDescansoRecomendado: number,
    excluirRotacionId?: string,
  ): Promise<void> {
    const query = this.rotacionRepo
      .createQueryBuilder('rotacion')
      .where('rotacion.potreroId = :potreroId', { potreroId })
      .andWhere('rotacion.estado != :cancelada', {
        cancelada: EstadoRotacion.CANCELADA,
      });

    if (excluirRotacionId) {
      query.andWhere('rotacion.id != :excluirRotacionId', {
        excluirRotacionId,
      });
    }

    const rotaciones = await query
      .orderBy('rotacion.fecha_inicio', 'ASC')
      .getMany();

    const rotacionSolapada = rotaciones.find(
      (rotacion) =>
        rotacion.fecha_inicio <= fechaFin && rotacion.fecha_fin >= fechaInicio,
    );

    if (rotacionSolapada) {
      throw new ConflictException(
        `El potrero ya tiene una rotación programada entre ${rotacionSolapada.fecha_inicio} y ${rotacionSolapada.fecha_fin}. No se permiten rotaciones que coincidan en fechas.`,
      );
    }

    const rotacionAnterior = rotaciones
      .filter((rotacion) => rotacion.fecha_fin < fechaInicio)
      .sort((a, b) => b.fecha_fin.localeCompare(a.fecha_fin))[0];

    if (rotacionAnterior) {
      const diasDescanso = this.calcularDiasDescansoReal(
        rotacionAnterior.fecha_fin,
        fechaInicio,
      );

      if (diasDescanso < diasDescansoRecomendado) {
        throw new ConflictException(
          `El potrero necesita ${diasDescansoRecomendado} días completos de descanso. La rotación anterior finalizó el ${rotacionAnterior.fecha_fin} y solamente tendría ${diasDescanso} días de descanso antes de la nueva rotación.`,
        );
      }
    }

    const rotacionSiguiente = rotaciones
      .filter((rotacion) => rotacion.fecha_inicio > fechaFin)
      .sort((a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio))[0];

    if (rotacionSiguiente) {
      const diasDescanso = this.calcularDiasDescansoReal(
        fechaFin,
        rotacionSiguiente.fecha_inicio,
      );

      if (diasDescanso < diasDescansoRecomendado) {
        throw new ConflictException(
          `La nueva rotación dejaría solamente ${diasDescanso} días de descanso antes de la siguiente rotación, pero el potrero necesita al menos ${diasDescansoRecomendado} días.`,
        );
      }
    }
  }
}
