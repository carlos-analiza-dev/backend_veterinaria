import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';

import { AnimalFinca } from 'src/animal_finca/entities/animal_finca.entity';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';

import { CreateDesteteAnimalDto } from './dto/create-destete-animal.dto';
import { UpdateDesteteAnimalDto } from './dto/update-destete-animal.dto';

import {
  EstadoDestete,
  TipoDestete,
} from 'src/interfaces/destete/destetes.enums';

import { getPropietarioId } from 'src/utils/get-propietario-id';
import { DesteteAnimal } from './entities/destete-animal.entity';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { POLITICA_DESTETE } from 'src/interfaces/destete/edades-destete.config';

@Injectable()
export class DesteteAnimalService {
  constructor(
    @InjectRepository(DesteteAnimal)
    private readonly desteteRepo: Repository<DesteteAnimal>,

    @InjectRepository(AnimalFinca)
    private readonly animalRepo: Repository<AnimalFinca>,
  ) {}

  private obtenerFecha(fecha: Date | string): string {
    if (typeof fecha === 'string') {
      return fecha.slice(0, 10);
    }

    return fecha.toISOString().slice(0, 10);
  }

  private validarFechas(
    fechaNacimiento: Date | string,
    fechaProgramada: string,
    fechaDestete?: string,
  ) {
    const nacimiento = this.obtenerFecha(fechaNacimiento);
    const hoy = this.obtenerFecha(new Date());

    if (fechaProgramada < nacimiento) {
      throw new BadRequestException(
        'La fecha programada del destete no puede ser anterior al nacimiento del animal.',
      );
    }

    if (fechaProgramada < hoy) {
      throw new BadRequestException(
        'La fecha programada del destete no puede ser anterior a la fecha actual.',
      );
    }

    if (fechaDestete) {
      if (fechaDestete < nacimiento) {
        throw new BadRequestException(
          'La fecha del destete no puede ser anterior al nacimiento del animal.',
        );
      }

      if (fechaDestete < hoy) {
        throw new BadRequestException(
          'La fecha del destete no puede ser anterior a la fecha actual.',
        );
      }
    }
  }

  private validarEstado(estado: EstadoDestete, fechaDestete?: string) {
    if (estado === EstadoDestete.REALIZADO && !fechaDestete) {
      throw new BadRequestException(
        'Debe indicar la fecha en que se realizó el destete.',
      );
    }

    if (estado !== EstadoDestete.REALIZADO && fechaDestete) {
      throw new BadRequestException(
        'Solo puede registrar una fecha de destete cuando el estado sea REALIZADO.',
      );
    }
  }

  async create(cliente: Cliente, dto: CreateDesteteAnimalDto) {
    const propietarioId = getPropietarioId(cliente);

    const animal = await this.animalRepo.findOne({
      where: {
        id: dto.animalId,
        propietarioId,
      },
    });

    if (!animal) {
      throw new NotFoundException(
        'No se encontró el animal o no pertenece a este propietario.',
      );
    }

    if (!animal.fecha_nacimiento) {
      throw new BadRequestException(
        'El animal no tiene registrada su fecha de nacimiento.',
      );
    }

    const existeDestete = await this.desteteRepo.findOne({
      where: {
        animalId: animal.id,
        propietarioId,
        estado: Not(EstadoDestete.CANCELADO),
      },
    });

    if (existeDestete) {
      throw new ConflictException(
        `El animal ${animal.identificador} ya tiene un registro de destete.`,
      );
    }

    this.validarEdadMaximaDestete(
      animal.especie.nombre,
      animal.fecha_nacimiento,
      dto.fecha_destete_programada,
    );

    const estado = dto.estado ?? EstadoDestete.PROGRAMADO;

    const fechaDestete = dto.fecha_destete;

    this.validarFechas(
      animal.fecha_nacimiento,
      dto.fecha_destete_programada,
      fechaDestete,
    );

    this.validarEstado(estado, fechaDestete);

    const destete = this.desteteRepo.create({
      animalId: animal.id,
      fecha_destete_programada: dto.fecha_destete_programada as any,
      fecha_destete: fechaDestete as any,
      peso_destete: dto.peso_destete,
      tipo_destete: dto.tipo_destete ?? TipoDestete.GRADUAL,
      estado,
      observaciones: dto.observaciones,
      responsable: dto.responsable,
      propietarioId,
      creadoPorId: cliente.id,
    });

    return this.desteteRepo.save(destete);
  }

  async findAll(cliente: Cliente, dto: PaginationDto) {
    const propietarioId = getPropietarioId(cliente);

    const page = dto.offset ?? 1;
    const limit = dto.limit ?? 10;
    const skip = (page - 1) * limit;

    const query = this.desteteRepo
      .createQueryBuilder('destete')
      .leftJoinAndSelect('destete.animal', 'animal')
      .leftJoinAndSelect('animal.finca', 'finca')
      .leftJoinAndSelect('animal.especie', 'especie')
      .where('destete.propietarioId = :propietarioId', {
        propietarioId,
      });

    if (dto.animalId) {
      query.andWhere('destete.animalId = :animalId', {
        animalId: dto.animalId,
      });
    }

    if (dto.fincaId) {
      query.andWhere('animal.fincaId = :fincaId', {
        fincaId: dto.fincaId,
      });
    }

    if (dto.estadoDestete) {
      query.andWhere('destete.estado = :estado', {
        estado: dto.estadoDestete,
      });
    }

    if (dto.fechaInicio) {
      query.andWhere('destete.fecha_destete_programada >= :fechaInicio', {
        fechaInicio: dto.fechaInicio,
      });
    }

    if (dto.fechaFin) {
      query.andWhere('destete.fecha_destete_programada <= :fechaFin', {
        fechaFin: dto.fechaFin,
      });
    }

    if (dto.search) {
      query.andWhere(
        `(
        animal.identificador ILIKE :search
        OR animal.nombre_animal ILIKE :search
      )`,
        { search: `%${dto.search.trim()}%` },
      );
    }

    query
      .orderBy('destete.fecha_destete_programada', 'ASC')
      .skip(skip)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data: data.map((destete) => ({
        ...destete,
        animal: this.mapearAnimalDestete(destete.animal),
      })),
      meta: {
        total,
        offset: page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async analisis(cliente: Cliente, dto: PaginationDto) {
    const query = this.desteteRepo
      .createQueryBuilder('destete')
      .leftJoin('destete.animal', 'animal')
      .where('destete.propietarioId = :propietarioId', {
        propietarioId: cliente.id,
      });

    if (dto.fincaId) {
      query.andWhere('animal.fincaId = :fincaId', {
        fincaId: dto.fincaId,
      });
    }

    if (dto.fechaInicio) {
      query.andWhere(
        'COALESCE(destete.fecha_destete, destete.fecha_destete_programada) >= :fechaInicio',
        { fechaInicio: dto.fechaInicio },
      );
    }

    if (dto.fechaFin) {
      query.andWhere(
        'COALESCE(destete.fecha_destete, destete.fecha_destete_programada) <= :fechaFin',
        { fechaFin: dto.fechaFin },
      );
    }

    const resumen = await query
      .clone()
      .select('COUNT(destete.id)', 'total')
      .addSelect(
        `COUNT(destete.id) FILTER (WHERE destete.estado = :programado)`,
        'programados',
      )
      .addSelect(
        `COUNT(destete.id) FILTER (WHERE destete.estado = :realizado)`,
        'realizados',
      )
      .addSelect(
        `COUNT(destete.id) FILTER (WHERE destete.estado = :cancelado)`,
        'cancelados',
      )
      .addSelect(
        `COUNT(destete.id) FILTER (
        WHERE destete.estado = :programado
        AND destete.fecha_destete_programada < CURRENT_DATE
      )`,
        'vencidos',
      )
      .addSelect(
        `ROUND(
        AVG(destete.peso_destete) FILTER (
          WHERE destete.estado = :realizado
          AND destete.peso_destete IS NOT NULL
        ),
        2
      )`,
        'pesoPromedio',
      )
      .setParameters({
        programado: EstadoDestete.PROGRAMADO,
        realizado: EstadoDestete.REALIZADO,
        cancelado: EstadoDestete.CANCELADO,
      })
      .getRawOne();

    const total = Number(resumen.total) || 0;
    const realizados = Number(resumen.realizados) || 0;

    const porTipo = await query
      .clone()
      .select('destete.tipo_destete', 'tipo')
      .addSelect('COUNT(destete.id)', 'cantidad')
      .groupBy('destete.tipo_destete')
      .orderBy('cantidad', 'DESC')
      .getRawMany();

    const porEstado = await query
      .clone()
      .select('destete.estado', 'estado')
      .addSelect('COUNT(destete.id)', 'cantidad')
      .groupBy('destete.estado')
      .orderBy('cantidad', 'DESC')
      .getRawMany();

    const tendenciaMensual = await query
      .clone()
      .select(
        `TO_CHAR(
        DATE_TRUNC(
          'month',
          COALESCE(destete.fecha_destete, destete.fecha_destete_programada)
        ),
        'YYYY-MM'
      )`,
        'mes',
      )
      .addSelect('COUNT(destete.id)', 'total')
      .addSelect(
        `COUNT(destete.id) FILTER (
        WHERE destete.estado = :realizado
      )`,
        'realizados',
      )
      .addSelect(
        `COUNT(destete.id) FILTER (
        WHERE destete.estado = :programado
      )`,
        'programados',
      )
      .setParameter('realizado', EstadoDestete.REALIZADO)
      .setParameter('programado', EstadoDestete.PROGRAMADO)
      .groupBy(
        `DATE_TRUNC(
        'month',
        COALESCE(destete.fecha_destete, destete.fecha_destete_programada)
      )`,
      )
      .orderBy(
        `DATE_TRUNC(
        'month',
        COALESCE(destete.fecha_destete, destete.fecha_destete_programada)
      )`,
        'ASC',
      )
      .getRawMany();

    return {
      resumen: {
        total,
        programados: Number(resumen.programados) || 0,
        realizados,
        cancelados: Number(resumen.cancelados) || 0,
        vencidos: Number(resumen.vencidos) || 0,
        pesoPromedio: Number(resumen.pesoPromedio) || 0,
        porcentajeCumplimiento:
          total > 0 ? Number(((realizados / total) * 100).toFixed(2)) : 0,
      },
      distribucion: {
        porTipo: porTipo.map((item) => ({
          tipo: item.tipo,
          cantidad: Number(item.cantidad),
        })),
        porEstado: porEstado.map((item) => ({
          estado: item.estado,
          cantidad: Number(item.cantidad),
        })),
      },
      tendenciaMensual: tendenciaMensual.map((item) => ({
        mes: item.mes,
        total: Number(item.total),
        realizados: Number(item.realizados),
        programados: Number(item.programados),
      })),
    };
  }

  async obtenerPesoPromedioPorEspecie(cliente: Cliente) {
    const resultados = await this.desteteRepo
      .createQueryBuilder('destete')
      .innerJoin('destete.animal', 'animal')
      .innerJoin('animal.especie', 'especie')
      .select('especie.nombre', 'especie')
      .addSelect('COUNT(destete.id)', 'totalDestetes')
      .addSelect('AVG(destete.peso_destete)', 'pesoPromedio')
      .where('destete.propietarioId = :propietarioId', {
        propietarioId: cliente.id,
      })
      .andWhere('destete.estado = :estado', {
        estado: EstadoDestete.REALIZADO,
      })
      .andWhere('destete.peso_destete IS NOT NULL')
      .groupBy('especie.nombre')
      .orderBy('"pesoPromedio"', 'DESC')
      .getRawMany();

    return resultados.map((item) => ({
      especie: item.especie,
      totalDestetes: Number(item.totalDestetes),
      pesoPromedio: Number(Number(item.pesoPromedio).toFixed(2)),
    }));
  }

  async findOne(id: string, cliente: Cliente) {
    const propietarioId = getPropietarioId(cliente);

    const destete = await this.desteteRepo
      .createQueryBuilder('destete')
      .leftJoinAndSelect('destete.animal', 'animal')
      .leftJoinAndSelect('animal.finca', 'finca')
      .leftJoinAndSelect('animal.especie', 'especie')
      .where('destete.id = :id', { id })
      .andWhere('destete.propietarioId = :propietarioId', {
        propietarioId,
      })
      .getOne();

    if (!destete) {
      throw new NotFoundException('No se encontró el registro de destete.');
    }

    return destete;
  }

  async update(id: string, cliente: Cliente, dto: UpdateDesteteAnimalDto) {
    const propietarioId = getPropietarioId(cliente);

    const destete = await this.desteteRepo.findOne({
      where: {
        id,
        propietarioId,
      },
      relations: {
        animal: {
          especie: true,
        },
      },
    });

    if (!destete) {
      throw new NotFoundException('No se encontró el registro de destete.');
    }

    const animal = destete.animal;

    if (!animal) {
      throw new NotFoundException(
        'No se encontró el animal asociado al registro de destete.',
      );
    }

    if (!animal.fecha_nacimiento) {
      throw new BadRequestException(
        `El animal ${animal.identificador} no tiene registrada su fecha de nacimiento.`,
      );
    }

    if (!animal.especie?.nombre) {
      throw new BadRequestException(
        'No se pudo determinar la especie del animal. Verifica que tenga una especie registrada.',
      );
    }

    const fechaProgramada =
      dto.fecha_destete_programada ??
      this.obtenerFecha(destete.fecha_destete_programada);

    const fechaDestete =
      dto.fecha_destete !== undefined
        ? dto.fecha_destete
        : destete.fecha_destete
          ? this.obtenerFecha(destete.fecha_destete)
          : undefined;

    const estado = dto.estado ?? destete.estado;

    // Validar edad máxima según la especie.
    this.validarEdadMaximaDestete(
      animal.especie.nombre,
      animal.fecha_nacimiento,
      fechaProgramada,
    );

    // Validaciones generales de fechas y estado.
    this.validarFechas(animal.fecha_nacimiento, fechaProgramada, fechaDestete);

    this.validarEstado(estado, fechaDestete);

    Object.assign(destete, {
      ...dto,
      fecha_destete_programada: fechaProgramada as any,
      fecha_destete: fechaDestete as any,
      estado,
      actualizadoPorId: cliente.id,
    });

    return this.desteteRepo.save(destete);
  }

  //FUMCIONES

  private calcularEdadEnDias(
    fechaNacimiento: Date | string,
    fechaReferencia: Date | string,
  ): number {
    const nacimiento = new Date(fechaNacimiento);
    const referencia = new Date(fechaReferencia);

    const nacimientoUTC = Date.UTC(
      nacimiento.getUTCFullYear(),
      nacimiento.getUTCMonth(),
      nacimiento.getUTCDate(),
    );

    const referenciaUTC = Date.UTC(
      referencia.getUTCFullYear(),
      referencia.getUTCMonth(),
      referencia.getUTCDate(),
    );

    return Math.floor((referenciaUTC - nacimientoUTC) / (1000 * 60 * 60 * 24));
  }

  private validarEdadMaximaDestete(
    especie: string,
    fechaNacimiento: Date | string,
    fechaDesteteProgramada: Date | string,
  ): void {
    const especieNormalizada = especie.trim().toLowerCase();

    const politica = POLITICA_DESTETE[especieNormalizada];

    if (!politica) {
      throw new BadRequestException(
        `No existe una política de destete configurada para la especie ${especie}.`,
      );
    }

    if (!politica.aplicaDestete) {
      throw new BadRequestException(
        `El destete tradicional no aplica para animales de la especie ${especie}.`,
      );
    }

    const edadDias = this.calcularEdadEnDias(
      fechaNacimiento,
      fechaDesteteProgramada,
    );

    if (edadDias < 0) {
      throw new BadRequestException(
        'La fecha de destete programada no puede ser anterior al nacimiento del animal.',
      );
    }

    if (
      politica.edadMaximaDias !== null &&
      edadDias > politica.edadMaximaDias
    ) {
      throw new BadRequestException(
        `El animal ${especie} tiene ${edadDias} días de edad en la fecha de destete programada. La edad máxima permitida es de ${politica.edadMaximaDias} días (${politica.descripcion}).`,
      );
    }
  }

  private mapearAnimalDestete(animal: AnimalFinca) {
    if (!animal) return null;

    return {
      id: animal.id,
      identificador: animal.identificador,
      nombre_animal: animal.nombre_animal,
      sexo: animal.sexo,
      fecha_nacimiento: animal.fecha_nacimiento,
      color: animal.color,
      peso: animal.peso,
      peso_actual: animal.peso_actual,
      peso_nacimiento: animal.peso_nacimiento,
      animal_muerte: animal.animal_muerte,
      animal_vendido: animal.animal_vendido,
      descartado: animal.descartado,

      especie: animal.especie
        ? {
            id: animal.especie.id,
            nombre: animal.especie.nombre,
          }
        : null,

      finca: animal.finca
        ? {
            id: animal.finca.id,
            nombre_finca: animal.finca.nombre_finca,
            ubicacion: animal.finca.ubicacion,
          }
        : null,
    };
  }
}
