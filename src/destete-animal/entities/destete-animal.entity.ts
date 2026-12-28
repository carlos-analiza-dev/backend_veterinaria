import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  PrimaryGeneratedColumn,
  Index,
} from 'typeorm';

import { AnimalFinca } from 'src/animal_finca/entities/animal_finca.entity';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';
import {
  EstadoDestete,
  TipoDestete,
} from 'src/interfaces/destete/destetes.enums';

@Entity('destetes_animales')
export class DesteteAnimal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  animalId: string;

  @ManyToOne(() => AnimalFinca, (animal) => animal.destetes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'animalId' })
  animal: AnimalFinca;

  @Column({ type: 'date' })
  fecha_destete_programada: Date;

  @Column({ type: 'date', nullable: true })
  fecha_destete: Date;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
  })
  peso_destete: number;

  @Column({
    type: 'enum',
    enum: TipoDestete,
    default: TipoDestete.GRADUAL,
  })
  tipo_destete: TipoDestete;

  @Column({
    type: 'enum',
    enum: EstadoDestete,
    default: EstadoDestete.PROGRAMADO,
  })
  estado: EstadoDestete;

  @Column({ type: 'text', nullable: true })
  observaciones: string;

  @Column({ type: 'varchar', length: 150, nullable: true })
  responsable: string;

  @CreateDateColumn()
  fecha_registro: Date;

  @UpdateDateColumn()
  ultima_actualizacion: Date;

  @Column({ nullable: true })
  creadoPorId: string;

  @ManyToOne(() => Cliente, { nullable: true })
  @JoinColumn({ name: 'creadoPorId' })
  creado_por: Cliente;

  @Column({ nullable: true })
  propietarioId: string;
}
