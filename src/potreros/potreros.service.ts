import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';

import { Potrero } from './entities/potrero.entity';
import { FincasGanadero } from 'src/fincas_ganadero/entities/fincas_ganadero.entity';

import { CreatePotreroDto } from './dto/create-potrero.dto';
import { UpdatePotreroDto } from './dto/update-potrero.dto';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';
import { getPropietarioId } from 'src/utils/get-propietario-id';
import { EstadoPotrero } from 'src/interfaces/potreros/estado-potrero.enum';

@Injectable()
export class PotrerosService {
  constructor(
    @InjectRepository(Potrero)
    private readonly potreroRepository: Repository<Potrero>,

    @InjectRepository(FincasGanadero)
    private readonly fincaRepository: Repository<FincasGanadero>,
  ) {}

  async create(createPotreroDto: CreatePotreroDto) {
    try {
      const { fincaId, nombre, area_hectareas } = createPotreroDto;

      const finca = await this.fincaRepository.findOne({
        where: { id: fincaId },
      });

      if (!finca) {
        throw new NotFoundException('La finca seleccionada no existe.');
      }

      const areaTotalFinca = Number(finca.tamaño_total);

      if (!Number.isFinite(areaTotalFinca) || areaTotalFinca <= 0) {
        throw new BadRequestException(
          'La finca no tiene una superficie total válida registrada.',
        );
      }

      const resultado = await this.potreroRepository
        .createQueryBuilder('potrero')
        .select('COALESCE(SUM(potrero.area_hectareas), 0)', 'total')
        .where('potrero.fincaId = :fincaId', { fincaId })
        .andWhere('potrero.activo = :activo', { activo: true })
        .getRawOne();

      const areaOcupada = Number(resultado.total) || 0;

      const areaDisponible = areaTotalFinca - areaOcupada;

      if (Number(area_hectareas) > areaDisponible) {
        throw new BadRequestException(
          `No hay suficiente superficie disponible en la finca. 
        Área total: ${areaTotalFinca.toFixed(2)} ha.
        Área ocupada: ${areaOcupada.toFixed(2)} ha.
        Área disponible: ${Math.max(0, areaDisponible).toFixed(2)} ha.`,
        );
      }

      const potreroExiste = await this.potreroRepository.findOne({
        where: {
          nombre: nombre.trim(),
          fincaId,
        },
      });

      if (potreroExiste) {
        throw new BadRequestException(
          'Ya existe un potrero con este nombre en la finca.',
        );
      }

      const potrero = this.potreroRepository.create({
        ...createPotreroDto,
        nombre: nombre.trim(),
        finca,
      });

      const nuevoPotrero = await this.potreroRepository.save(potrero);

      return this.mapPotrero(nuevoPotrero);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new BadRequestException('No fue posible crear el potrero.');
    }
  }

  async findAll(cliente: Cliente, paginationDto: PaginationDto) {
    const propietarioId = getPropietarioId(cliente);

    const {
      offset = 1,
      limit = 10,
      fincaId,
      estadoPotrero,
      activo,
    } = paginationDto;

    const query = this.potreroRepository
      .createQueryBuilder('potrero')
      .innerJoinAndSelect('potrero.finca', 'finca')
      .where('finca.propietarioId = :propietarioId', { propietarioId });

    if (fincaId) {
      query.andWhere('potrero.fincaId = :fincaId', { fincaId });
    }

    if (estadoPotrero) {
      query.andWhere('potrero.estado = :estadoPotrero', {
        estadoPotrero,
      });
    }

    if (activo !== undefined) {
      query.andWhere('potrero.activo = :activo', { activo });
    }

    const [potreros, total] = await query
      .orderBy('potrero.createdAt', 'DESC')
      .skip((offset - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: potreros.map((potrero) => this.mapPotrero(potrero)),
      total,
      offset,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAllDisponibles(cliente: Cliente) {
    const propietarioId = getPropietarioId(cliente);
    try {
      const potreros = await this.potreroRepository.find({
        where: {
          estado: EstadoPotrero.DISPONIBLE,
          activo: true,

          finca: {
            propietario: { id: propietarioId },
          },
        },
      });

      if (!potreros) {
        throw new NotFoundException(
          'No se encontraron potreros disponibles o activos en este momento',
        );
      }

      return potreros;
    } catch (error) {
      throw error;
    }
  }

  async getEstadisticasEstados(cliente: Cliente) {
    const propietarioId = getPropietarioId(cliente);

    const resultados = await this.potreroRepository
      .createQueryBuilder('potrero')
      .innerJoin('potrero.finca', 'finca')
      .innerJoin('finca.propietario', 'propietario')
      .select('potrero.estado', 'estado')
      .addSelect('COUNT(potrero.id)', 'cantidad')
      .where('propietario.id = :propietarioId', { propietarioId })
      .andWhere('potrero.activo = :activo', { activo: true })
      .groupBy('potrero.estado')
      .getRawMany();

    const nombres: Record<EstadoPotrero, string> = {
      [EstadoPotrero.OCUPADO]: 'En ocupación',
      [EstadoPotrero.DESCANSO]: 'En descanso',
      [EstadoPotrero.DISPONIBLE]: 'Disponibles',
      [EstadoPotrero.MANTENIMIENTO]: 'En mantenimiento',
    };

    const cantidades = new Map(
      resultados.map((item) => [
        item.estado as EstadoPotrero,
        Number(item.cantidad),
      ]),
    );

    const total = Array.from(cantidades.values()).reduce(
      (acumulado, cantidad) => acumulado + cantidad,
      0,
    );

    const ordenEstados = [
      EstadoPotrero.OCUPADO,
      EstadoPotrero.DESCANSO,
      EstadoPotrero.DISPONIBLE,
      EstadoPotrero.MANTENIMIENTO,
    ];

    const estados = ordenEstados.map((estado) => {
      const cantidad = cantidades.get(estado) ?? 0;

      return {
        estado,
        nombre: nombres[estado],
        cantidad,
        porcentaje: total > 0 ? Math.round((cantidad / total) * 100) : 0,
      };
    });

    return {
      total,
      estados,
    };
  }

  async findByFinca(cliente: Cliente, fincaId: string) {
    const propietarioId = getPropietarioId(cliente);

    try {
      const potreros = await this.potreroRepository
        .createQueryBuilder('potrero')
        .innerJoinAndSelect('potrero.finca', 'finca')
        .where('potrero.fincaId = :fincaId', { fincaId })
        .andWhere('finca.propietarioId = :propietarioId', {
          propietarioId,
        })
        .andWhere('potrero.activo = :activo', { activo: true })
        .orderBy('potrero.nombre', 'ASC')
        .getMany();

      return {
        total: potreros.length,
        data: potreros.map((potrero) => this.mapPotrero(potrero)),
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Error al obtener los potreros de la finca.',
      );
    }
  }

  async findOne(id: string) {
    const potrero = await this.potreroRepository.findOne({
      where: { id },
      relations: {
        finca: true,
      },
    });

    if (!potrero) {
      throw new NotFoundException(`No se encontró el potrero con ID ${id}.`);
    }

    return potrero;
  }

  async update(id: string, updatePotreroDto: UpdatePotreroDto) {
    const potrero = await this.findOne(id);

    if (updatePotreroDto.fincaId) {
      const finca = await this.fincaRepository.findOne({
        where: { id: updatePotreroDto.fincaId },
      });

      if (!finca) {
        throw new NotFoundException('La finca seleccionada no existe.');
      }

      potrero.finca = finca;
      potrero.fincaId = finca.id;
    }

    const { fincaId, ...data } = updatePotreroDto;

    Object.assign(potrero, data);

    return await this.potreroRepository.save(potrero);
  }

  async remove(id: string) {
    const potrero = await this.findOne(id);

    await this.potreroRepository.remove(potrero);

    return {
      message: 'Potrero eliminado correctamente.',
    };
  }

  async changeStatus(id: string, activo: boolean) {
    const potrero = await this.findOne(id);

    potrero.activo = activo;

    await this.potreroRepository.save(potrero);

    return {
      message: activo
        ? 'Potrero activado correctamente.'
        : 'Potrero desactivado correctamente.',
      potrero,
    };
  }

  private mapPotrero(potrero: Potrero) {
    return {
      id: potrero.id,
      nombre: potrero.nombre,
      descripcion: potrero.descripcion,
      fincaId: potrero.fincaId,
      area_hectareas: Number(potrero.area_hectareas),
      tipo_pastura: potrero.tipo_pastura,
      capacidad_carga: potrero.capacidad_carga
        ? Number(potrero.capacidad_carga)
        : null,
      unidad_capacidad: potrero.unidad_capacidad,
      dias_descanso_recomendado: potrero.dias_descanso_recomendado,
      estado: potrero.estado,
      activo: potrero.activo,
      geometria: potrero.geometria,
      marcadores: potrero.marcadores,
      observaciones: potrero.observaciones,

      finca: potrero.finca
        ? {
            id: potrero.finca.id,
            nombre_finca: potrero.finca.nombre_finca,
            abreviatura: potrero.finca.abreviatura,
            ubicacion: potrero.finca.ubicacion,
            tamaño_total: Number(potrero.finca.tamaño_total),
            area_ganaderia: Number(potrero.finca.area_ganaderia),
            medida_finca: potrero.finca.medida_finca,
            cantidad_animales: potrero.finca.cantidad_animales,
            tipo_explotacion:
              potrero.finca.tipo_explotacion?.map(
                (item) => item.tipo_explotacion,
              ) ?? [],
            especies_maneja: potrero.finca.especies_maneja ?? [],
          }
        : null,
    };
  }
}
