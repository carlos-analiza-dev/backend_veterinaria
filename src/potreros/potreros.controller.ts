import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { PotrerosService } from './potreros.service';
import { CreatePotreroDto } from './dto/create-potrero.dto';
import { UpdatePotreroDto } from './dto/update-potrero.dto';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { AuthCliente } from 'src/auth-clientes/decorators/auth-cliente.decorator';
import { GetCliente } from 'src/auth-clientes/decorators/get-cliente.decorator';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';

@Controller('potreros')
export class PotrerosController {
  constructor(private readonly potrerosService: PotrerosService) {}

  @Post()
  @AuthCliente()
  create(@Body() createPotreroDto: CreatePotreroDto) {
    return this.potrerosService.create(createPotreroDto);
  }

  @Get()
  @AuthCliente()
  findAll(
    @GetCliente() cliente: Cliente,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.potrerosService.findAll(cliente, paginationDto);
  }

  @Get('disponibles')
  @AuthCliente()
  findAllDisponibles(@GetCliente() cliente: Cliente) {
    return this.potrerosService.findAllDisponibles(cliente);
  }

  @Get('estadisticas/estados')
  @AuthCliente()
  getEstadisticasEstados(@GetCliente() cliente: Cliente) {
    return this.potrerosService.getEstadisticasEstados(cliente);
  }

  @Get(':id')
  @AuthCliente()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.potrerosService.findOne(id);
  }

  @Get('finca/:fincaId')
  @AuthCliente()
  findByFinca(
    @GetCliente() cliente: Cliente,
    @Param('fincaId', ParseUUIDPipe) fincaId: string,
  ) {
    return this.potrerosService.findByFinca(cliente, fincaId);
  }

  @Patch(':id')
  @AuthCliente()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updatePotreroDto: UpdatePotreroDto,
  ) {
    return this.potrerosService.update(id, updatePotreroDto);
  }

  @Patch(':id/estado')
  @AuthCliente()
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('activo') activo: boolean,
  ) {
    return this.potrerosService.changeStatus(id, activo);
  }

  @Delete(':id')
  @AuthCliente()
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.potrerosService.remove(id);
  }
}
