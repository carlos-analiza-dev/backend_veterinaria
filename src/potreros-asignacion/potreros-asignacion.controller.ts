import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseUUIDPipe,
  Query,
} from '@nestjs/common';
import { PotrerosAsignacionService } from './potreros-asignacion.service';
import { CreatePotrerosAsignacionDto } from './dto/create-potreros-asignacion.dto';
import { UpdatePotrerosAsignacionDto } from './dto/update-potreros-asignacion.dto';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { AuthCliente } from 'src/auth-clientes/decorators/auth-cliente.decorator';
import { GetCliente } from 'src/auth-clientes/decorators/get-cliente.decorator';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';

@Controller('potreros-asignacion')
export class PotrerosAsignacionController {
  constructor(
    private readonly potrerosAsignacionService: PotrerosAsignacionService,
  ) {}

  @Post()
  @AuthCliente()
  create(@Body() dto: CreatePotrerosAsignacionDto) {
    return this.potrerosAsignacionService.create(dto);
  }

  @Get()
  @AuthCliente()
  findAll(
    @GetCliente() cliente: Cliente,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.potrerosAsignacionService.findAll(cliente, paginationDto);
  }

  @Get('potrero/:potreroId')
  findByPotrero(@Param('potreroId', ParseUUIDPipe) potreroId: string) {
    return this.potrerosAsignacionService.findByPotrero(potreroId);
  }

  @Get('animal/:animalId')
  findByAnimal(@Param('animalId', ParseUUIDPipe) animalId: string) {
    return this.potrerosAsignacionService.findByAnimal(animalId);
  }

  @Get('animal/:animalId/activa')
  findActiveByAnimal(@Param('animalId', ParseUUIDPipe) animalId: string) {
    return this.potrerosAsignacionService.findActiveByAnimal(animalId);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.potrerosAsignacionService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePotrerosAsignacionDto,
  ) {
    return this.potrerosAsignacionService.update(id, dto);
  }

  @Patch(':id/finalizar')
  finalizar(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('fecha_salida') fechaSalida?: string,
  ) {
    return this.potrerosAsignacionService.finalizar(id, fechaSalida);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.potrerosAsignacionService.remove(id);
  }
}
