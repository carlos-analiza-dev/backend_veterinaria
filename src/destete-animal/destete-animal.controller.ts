import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  ParseUUIDPipe,
} from '@nestjs/common';
import { DesteteAnimalService } from './destete-animal.service';
import { CreateDesteteAnimalDto } from './dto/create-destete-animal.dto';
import { UpdateDesteteAnimalDto } from './dto/update-destete-animal.dto';
import { AuthCliente } from 'src/auth-clientes/decorators/auth-cliente.decorator';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';
import { GetCliente } from 'src/auth-clientes/decorators/get-cliente.decorator';
import { PaginationDto } from 'src/common/dto/pagination-common.dto';

@Controller('destete-animal')
export class DesteteAnimalController {
  constructor(private readonly desteteService: DesteteAnimalService) {}

  @Post()
  @AuthCliente()
  create(@GetCliente() cliente: Cliente, @Body() dto: CreateDesteteAnimalDto) {
    return this.desteteService.create(cliente, dto);
  }

  @Get()
  @AuthCliente()
  findAll(@GetCliente() cliente: Cliente, @Query() dto: PaginationDto) {
    return this.desteteService.findAll(cliente, dto);
  }

  @Get('analisis')
  @AuthCliente()
  analisis(@GetCliente() cliente: Cliente, @Query() dto: PaginationDto) {
    return this.desteteService.analisis(cliente, dto);
  }

  @Get('analisis-peso-promedio')
  @AuthCliente()
  analisisPesoProm(@GetCliente() cliente: Cliente) {
    return this.desteteService.obtenerPesoPromedioPorEspecie(cliente);
  }

  @Get(':id')
  @AuthCliente()
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @GetCliente() cliente: Cliente,
  ) {
    return this.desteteService.findOne(id, cliente);
  }

  @Patch(':id')
  @AuthCliente()
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @GetCliente() cliente: Cliente,
    @Body() dto: UpdateDesteteAnimalDto,
  ) {
    return this.desteteService.update(id, cliente, dto);
  }
}
