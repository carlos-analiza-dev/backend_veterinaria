import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { CreatePotrerosAsignacionDto } from './dto/create-potreros-asignacion.dto';
import { UpdatePotrerosAsignacionDto } from './dto/update-potreros-asignacion.dto';
import { Potrero } from 'src/potreros/entities/potrero.entity';
import { PotrerosAsignacion } from './entities/potreros-asignacion.entity';
import { AnimalFinca } from 'src/animal_finca/entities/animal_finca.entity';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';
import { getPropietarioId } from 'src/utils/get-propietario-id';

@Injectable()
export class PotrerosAsignacionService {
  constructor(
    @InjectRepository(Potrero)
    private readonly potreroRepo: Repository<Potrero>,

    @InjectRepository(PotrerosAsignacion)
    private readonly potreroAsignacionRepo: Repository<PotrerosAsignacion>,

    @InjectRepository(AnimalFinca)
    private readonly animalRepo: Repository<AnimalFinca>,
  ) {}

  async create(dto: CreatePotrerosAsignacionDto) {
    const {
      potreroId,
      animalesIds,
      fecha_entrada,
      fecha_salida,
      observaciones,
    } = dto;

    this.validarFechas(fecha_entrada, fecha_salida);

    return this.potreroAsignacionRepo.manager.transaction(async (manager) => {
      const asignacionRepo = manager.getRepository(PotrerosAsignacion);
      const potreroRepo = manager.getRepository(Potrero);
      const animalRepo = manager.getRepository(AnimalFinca);

      const potrero = await potreroRepo.findOne({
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

      const animales = await animalRepo
        .createQueryBuilder('animal')
        .where('animal.id IN (:...animalesIds)', { animalesIds })
        .getMany();

      if (animales.length !== animalesIds.length) {
        const encontrados = new Set(animales.map((animal) => animal.id));

        const animalesNoEncontrados = animalesIds.filter(
          (id) => !encontrados.has(id),
        );

        throw new NotFoundException(
          `No se encontraron los siguientes animales: ${animalesNoEncontrados.join(', ')}.`,
        );
      }

      const asignacionesActivas = await asignacionRepo
        .createQueryBuilder('asignacion')
        .where('asignacion.animalId IN (:...animalesIds)', {
          animalesIds,
        })
        .andWhere('asignacion.activo = :activo', {
          activo: true,
        })
        .getMany();

      if (asignacionesActivas.length > 0) {
        const animalesAsignados = animales
          .filter((animal) =>
            asignacionesActivas.some(
              (asignacion) => asignacion.animalId === animal.id,
            ),
          )
          .map((animal) => animal.identificador || animal.nombre_animal);

        throw new ConflictException(
          `No se puede completar la asignación. Los siguientes animales ya tienen un potrero asignado: ${animalesAsignados.join(', ')}.`,
        );
      }

      const nuevasAsignaciones = animales.map((animal) =>
        asignacionRepo.create({
          potreroId,
          animalId: animal.id,
          fecha_entrada,
          fecha_salida: fecha_salida ?? null,
          observaciones,
          activo: !fecha_salida,
        }),
      );

      const resultado = await asignacionRepo.save(nuevasAsignaciones);

      return {
        message:
          resultado.length === 1
            ? 'El animal fue asignado correctamente al potrero.'
            : 'Los animales fueron asignados correctamente al potrero.',
        totalAsignados: resultado.length,
        asignaciones: await asignacionRepo.find({
          where: resultado.map((item) => ({ id: item.id })),
          relations: {
            potrero: true,
            animal: true,
          },
        }),
      };
    });
  }

  async findAll(cliente: Cliente, paginationDto: PaginationDto) {
    const propietarioId = getPropietarioId(cliente);

    const {
      offset = 1,
      limit = 10,
      animalId,
      activo,
      potreroId,
    } = paginationDto;

    const query = this.potreroAsignacionRepo
      .createQueryBuilder('asignacion')
      .innerJoinAndSelect('asignacion.potrero', 'potrero')
      .innerJoin('potrero.finca', 'finca')
      .innerJoin('finca.propietario', 'propietario')
      .leftJoinAndSelect('asignacion.animal', 'animal')
      .where('propietario.id = :propietarioId', {
        propietarioId,
      })
      .andWhere('finca.isActive = :fincaActiva', {
        fincaActiva: true,
      });

    if (potreroId) {
      query.andWhere('asignacion.potreroId = :potreroId', {
        potreroId,
      });
    }

    if (animalId) {
      query.andWhere('asignacion.animalId = :animalId', {
        animalId,
      });
    }

    if (activo !== undefined) {
      query.andWhere('asignacion.activo = :activo', {
        activo,
      });
    }

    query.orderBy('asignacion.createdAt', 'DESC');

    const [data, total] = await query
      .skip((offset - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: data.map((asignacion) => this.mapAsignacion(asignacion)),
      meta: {
        total,
        offset,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string) {
    const asignacion = await this.potreroAsignacionRepo.findOne({
      where: { id },
      relations: {
        potrero: true,
        animal: true,
      },
    });

    if (!asignacion) {
      throw new NotFoundException(
        'La asignación de potrero solicitada no existe.',
      );
    }

    return asignacion;
  }

  async findByPotrero(potreroId: string) {
    const potrero = await this.potreroRepo.findOne({
      where: { id: potreroId },
    });

    if (!potrero) {
      throw new NotFoundException('El potrero solicitado no existe.');
    }

    return this.potreroAsignacionRepo.find({
      where: { potreroId },
      relations: {
        potrero: true,
        animal: true,
      },
      order: {
        fecha_entrada: 'DESC',
      },
    });
  }

  async findByAnimal(animalId: string) {
    const animal = await this.animalRepo.findOne({
      where: { id: animalId },
    });

    if (!animal) {
      throw new NotFoundException('El animal solicitado no existe.');
    }

    return this.potreroAsignacionRepo.find({
      where: { animalId },
      relations: {
        potrero: true,
        animal: true,
      },
      order: {
        fecha_entrada: 'DESC',
      },
    });
  }

  async findActiveByAnimal(animalId: string) {
    const asignacion = await this.potreroAsignacionRepo.findOne({
      where: {
        animalId,
        activo: true,
      },
      relations: {
        potrero: true,
        animal: true,
      },
    });

    return asignacion;
  }

  async update(id: string, dto: UpdatePotrerosAsignacionDto) {
    const asignacion = await this.findOne(id);
    const animalId = asignacion.animalId;

    const fechaEntrada = dto.fecha_entrada ?? asignacion.fecha_entrada;
    this.validarFechaEntrada(fechaEntrada);

    const cambiaPotrero =
      !!dto.potreroId && dto.potreroId !== asignacion.potreroId;

    if (cambiaPotrero) {
      const potrero = await this.potreroRepo.findOne({
        where: { id: dto.potreroId, activo: true },
      });

      if (!potrero) {
        throw new NotFoundException(
          'El potrero seleccionado no existe o se encuentra inactivo.',
        );
      }

      if (potrero.fincaId !== asignacion.animal.fincaId) {
        throw new BadRequestException(
          'El potrero debe pertenecer a la misma finca del animal.',
        );
      }
    }

    if (cambiaPotrero && asignacion.activo) {
      const fechaMovimiento = dto.fecha_salida || this.obtenerFechaActual();

      this.validarFechas(fechaEntrada, fechaMovimiento);

      const nuevaId = await this.potreroAsignacionRepo.manager.transaction(
        async (manager) => {
          await manager.update(PotrerosAsignacion, id, {
            fecha_entrada: fechaEntrada,
            fecha_salida: fechaMovimiento,
            observaciones: dto.observaciones ?? asignacion.observaciones,
            activo: false,
          });

          const nueva = await manager.save(
            manager.create(PotrerosAsignacion, {
              potreroId: dto.potreroId,
              animalId,
              fecha_entrada: fechaMovimiento,
              fecha_salida: null,
              observaciones: dto.observaciones ?? asignacion.observaciones,
              activo: true,
            }),
          );

          return nueva.id;
        },
      );

      return this.findOne(nuevaId);
    }

    const fechaSalida =
      dto.fecha_salida !== undefined
        ? dto.fecha_salida || null
        : asignacion.fecha_salida;

    this.validarFechas(fechaEntrada, fechaSalida);

    const debeEstarActiva =
      dto.activo !== undefined
        ? dto.activo
        : dto.fecha_salida !== undefined
          ? !dto.fecha_salida
          : asignacion.activo;

    if (debeEstarActiva && fechaSalida) {
      throw new BadRequestException(
        'No se puede activar una asignación que tiene una fecha de salida registrada. Elimine la fecha de salida para reactivarla.',
      );
    }

    if (debeEstarActiva) {
      const existente = await this.potreroAsignacionRepo.findOne({
        where: { animalId, activo: true, id: Not(id) },
      });

      if (existente) {
        throw new ConflictException(
          'El animal ya tiene otra asignación activa. Finalice su asignación actual antes de continuar.',
        );
      }
    }

    await this.potreroAsignacionRepo.update(id, {
      potreroId: dto.potreroId ?? asignacion.potreroId,
      fecha_entrada: fechaEntrada,
      fecha_salida: fechaSalida,
      observaciones: dto.observaciones ?? asignacion.observaciones,
      activo: debeEstarActiva,
    });

    return this.findOne(id);
  }

  async finalizar(id: string, fechaSalida?: string) {
    const asignacion = await this.findOne(id);

    if (!asignacion.activo) {
      throw new ConflictException(
        'Esta asignación ya se encuentra finalizada.',
      );
    }

    const fecha = fechaSalida ?? new Date().toISOString().split('T')[0];

    this.validarFechas(asignacion.fecha_entrada, fecha);

    asignacion.fecha_salida = fecha as any;
    asignacion.activo = false;

    await this.potreroAsignacionRepo.save(asignacion);

    return this.findOne(id);
  }

  async remove(id: string) {
    const asignacion = await this.findOne(id);

    await this.potreroAsignacionRepo.remove(asignacion);

    return {
      message:
        'La asignación del animal al potrero fue eliminada correctamente.',
    };
  }

  private validarFechas(
    fechaEntrada: string | Date,
    fechaSalida?: string | Date | null,
  ) {
    if (!fechaSalida) return;

    const entrada = new Date(fechaEntrada);
    const salida = new Date(fechaSalida);

    if (Number.isNaN(entrada.getTime()) || Number.isNaN(salida.getTime())) {
      throw new BadRequestException(
        'Las fechas de entrada y salida deben ser válidas.',
      );
    }

    if (salida < entrada) {
      throw new BadRequestException(
        'La fecha de salida no puede ser anterior a la fecha de entrada.',
      );
    }
  }

  private mapAsignacion(asignacion: PotrerosAsignacion) {
    return {
      id: asignacion.id,
      potreroId: asignacion.potreroId,
      animalId: asignacion.animalId,
      fecha_entrada: asignacion.fecha_entrada,
      fecha_salida: asignacion.fecha_salida,
      activo: asignacion.activo,
      observaciones: asignacion.observaciones,
      createdAt: asignacion.createdAt,

      potrero: asignacion.potrero
        ? {
            id: asignacion.potrero.id,
            nombre: asignacion.potrero.nombre,
            area_hectareas: asignacion.potrero.area_hectareas,
            tipo_pastura: asignacion.potrero.tipo_pastura,
            capacidad_carga: asignacion.potrero.capacidad_carga,
            unidad_capacidad: asignacion.potrero.unidad_capacidad,
            estado: asignacion.potrero.estado,
            fincaId: asignacion.potrero.fincaId,
          }
        : null,

      animal: asignacion.animal
        ? {
            id: asignacion.animal.id,
            nombre_animal: asignacion.animal.nombre_animal,
            identificador: asignacion.animal.identificador,
            sexo: asignacion.animal.sexo,
            color: asignacion.animal.color,
            fecha_nacimiento: asignacion.animal.fecha_nacimiento,
            edad_promedio: asignacion.animal.edad_promedio,
            peso_actual: asignacion.animal.peso_actual,
            condicion_corporal: asignacion.animal.condicion_corporal,
            fincaId: asignacion.animal.fincaId,
          }
        : null,
    };
  }

  private obtenerFechaActual(): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Tegucigalpa',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  private validarFechaEntrada(fechaEntrada: string): void {
    const fechaActual = this.obtenerFechaActual();

    if (fechaEntrada > fechaActual) {
      throw new BadRequestException(
        `La fecha de entrada no puede ser posterior a la fecha actual (${fechaActual}).`,
      );
    }
  }
}
