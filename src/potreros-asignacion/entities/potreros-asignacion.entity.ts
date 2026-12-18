import { AnimalFinca } from 'src/animal_finca/entities/animal_finca.entity';
import { Potrero } from 'src/potreros/entities/potrero.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('potrero_asignaciones')
@Index(['potreroId', 'activo'])
@Index(['animalId', 'activo'])
export class PotrerosAsignacion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  potreroId: string;

  @ManyToOne(() => Potrero, (potrero) => potrero.asignaciones, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'potreroId' })
  potrero: Potrero;

  @Column({ type: 'uuid' })
  animalId: string;

  @ManyToOne(() => AnimalFinca, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'animalId' })
  animal: AnimalFinca;

  @Column({ type: 'date' })
  fecha_entrada: string;

  @Column({ type: 'date', nullable: true })
  fecha_salida: string | null;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @CreateDateColumn()
  createdAt: Date;
}
