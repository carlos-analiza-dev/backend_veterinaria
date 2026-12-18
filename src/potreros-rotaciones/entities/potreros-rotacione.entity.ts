import { EstadoRotacion } from 'src/interfaces/rotaciones/rotaciones-potreros.enum';
import { Potrero } from 'src/potreros/entities/potrero.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('potreros_rotaciones')
export class PotrerosRotacione {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  potreroId: string;

  @ManyToOne(() => Potrero, (potrero) => potrero.rotaciones, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'potreroId' })
  potrero: Potrero;

  @Column({ type: 'date' })
  fecha_inicio: string;

  @Column({ type: 'date' })
  fecha_fin: string;

  @Column({ type: 'int', nullable: true })
  dias_descanso: number;

  @Column({ type: 'int', default: 0 })
  cantidad_animales: number;

  @Column({
    type: 'enum',
    enum: EstadoRotacion,
    default: EstadoRotacion.PROGRAMADA,
  })
  estado: EstadoRotacion;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @CreateDateColumn()
  createdAt: Date;
}
