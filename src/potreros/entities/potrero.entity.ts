import { FincasGanadero } from 'src/fincas_ganadero/entities/fincas_ganadero.entity';
import { EstadoPotrero } from 'src/interfaces/potreros/estado-potrero.enum';
import { PotrerosAsignacion } from 'src/potreros-asignacion/entities/potreros-asignacion.entity';
import { PotrerosRotacione } from 'src/potreros-rotaciones/entities/potreros-rotacione.entity';

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('potreros')
@Index(['fincaId'])
export class Potrero {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
  nombre: string;

  @Column({ type: 'text', nullable: true })
  descripcion: string;

  @Column({ type: 'uuid' })
  fincaId: string;

  @ManyToOne(() => FincasGanadero, (finca) => finca.potreros, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'fincaId' })
  finca: FincasGanadero;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  area_hectareas: number;

  @Column({ type: 'varchar', length: 150, nullable: true })
  tipo_pastura: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  capacidad_carga: number;

  @Column({ type: 'varchar', length: 30, default: 'UA' })
  unidad_capacidad: string;

  @Column({ type: 'int', nullable: true })
  dias_descanso_recomendado: number;

  @Column({
    type: 'enum',
    enum: EstadoPotrero,
    default: EstadoPotrero.DISPONIBLE,
  })
  estado: EstadoPotrero;

  @Column({ type: 'jsonb', nullable: true })
  geometria: {
    type: 'Polygon';
    coordinates: number[][][];
  };

  @Column({ type: 'jsonb', nullable: true })
  marcadores: {
    nombre: string;
    latitud: number;
    longitud: number;
    tipo?: string;
  }[];

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @OneToMany(() => PotrerosAsignacion, (asignacion) => asignacion.potrero)
  asignaciones: PotrerosAsignacion[];

  @OneToMany(() => PotrerosRotacione, (rotacion) => rotacion.potrero)
  rotaciones: PotrerosRotacione[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
