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
import { PotrerosRotacionesService } from './potreros-rotaciones.service';
import { CreatePotrerosRotacioneDto } from './dto/create-potreros-rotacione.dto';
import { UpdatePotrerosRotacioneDto } from './dto/update-potreros-rotacione.dto';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';
import { AuthCliente } from 'src/auth-clientes/decorators/auth-cliente.decorator';
import { GetCliente } from 'src/auth-clientes/decorators/get-cliente.decorator';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';

@Controller('potreros-rotaciones')
export class PotrerosRotacionesController {
  constructor(
    private readonly potrerosRotacionesService: PotrerosRotacionesService,
  ) {}

  @Post()
  @AuthCliente()
  create(@Body() dto: CreatePotrerosRotacioneDto) {
    return this.potrerosRotacionesService.create(dto);
  }

  @Get()
  @AuthCliente()
  findAll(
    @GetCliente() cliente: Cliente,
    @Query() paginationDto: PaginationDto,
  ) {
    return this.potrerosRotacionesService.findAll(cliente, paginationDto);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.potrerosRotacionesService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePotrerosRotacioneDto,
  ) {
    return this.potrerosRotacionesService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.potrerosRotacionesService.remove(id);
  }
}
