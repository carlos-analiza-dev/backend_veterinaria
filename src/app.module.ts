import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { PaisModule } from './pais/pais.module';
import { MailModule } from './mail/mail.module';
import { CommonModule } from './common/common.module';
import { DepartamentosPaisModule } from './departamentos_pais/departamentos_pais.module';
import { MunicipiosDepartamentosPaisModule } from './municipios_departamentos_pais/municipios_departamentos_pais.module';
import { ServiciosPaisModule } from './servicios_pais/servicios_pais.module';
import { ServiciosModule } from './servicios/servicios.module';
import { RolesModule } from './roles/roles.module';
import { SeedModule } from './seed/seed.module';
import { FincasGanaderoModule } from './fincas_ganadero/fincas_ganadero.module';
import { AnimalFincaModule } from './animal_finca/animal_finca.module';
import { EspecieAnimalModule } from './especie_animal/especie_animal.module';
import { RazaAnimalModule } from './raza_animal/raza_animal.module';
import { SubServiciosModule } from './sub_servicios/sub_servicios.module';
import { CitasModule } from './citas/citas.module';
import { MedicosModule } from './medicos/medicos.module';
import { HorariosMedicosModule } from './horarios_medicos/horarios_medicos.module';
import { ProfileImagesModule } from './profile_images/profile_images.module';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { ImagesAminalesModule } from './images_aminales/images_aminales.module';
import { InsumosUsuarioModule } from './insumos_usuario/insumos_usuario.module';
import { AnalisisUsuarioModule } from './analisis_usuario/analisis_usuario.module';
import { ProduccionFincaModule } from './produccion_finca/produccion_finca.module';
import { ProduccionGanaderaModule } from './produccion_ganadera/produccion_ganadera.module';
import { ProduccionAgricolaModule } from './produccion_agricola/produccion_agricola.module';
import { ProduccionForrajesInsumosModule } from './produccion_forrajes_insumos/produccion_forrajes_insumos.module';
import { ProduccionAlternativaModule } from './produccion_alternativa/produccion_alternativa.module';
import { ProduccionApiculturaModule } from './produccion_apicultura/produccion_apicultura.module';
import { ProveedoresModule } from './proveedores/proveedores.module';
import { MarcasModule } from './marcas/marcas.module';
import { CategoriasModule } from './categorias/categorias.module';
import { SubcategoriasModule } from './subcategorias/subcategorias.module';
import { SucursalesModule } from './sucursales/sucursales.module';
import { InventarioModule } from './inventario/inventario.module';
import { InsumosModule } from './insumos/insumos.module';
import { TaxesPaisModule } from './taxes_pais/taxes_pais.module';
import { ProductosImagesModule } from './productos_images/productos_images.module';
import { LotesModule } from './lotes/lotes.module';
import { ComprasModule } from './compras/compras.module';
import { CompraInsumosModule } from './compra-insumos/compra-insumos.module';
import { DatosProductosModule } from './datos-productos/datos-productos.module';
import { EscalasProductoModule } from './escalas_producto/escalas_producto.module';
import { DescuentosProductoModule } from './descuentos_producto/descuentos_producto.module';
import { DescuentosInsumosModule } from './descuentos_insumos/descuentos_insumos.module';
import { EscalasInsumosModule } from './escalas_insumos/escalas_insumos.module';
import { AuthClientesModule } from './auth-clientes/auth-clientes.module';
import { ImagesClientModule } from './images_client/images_client.module';
import { DatosEmpresaModule } from './datos-empresa/datos-empresa.module';
import { RangosFacturaModule } from './rangos-factura/rangos-factura.module';
import { GeneratePdfModule } from './generate_pdf/generate_pdf.module';
import { CitaProductosModule } from './cita_productos/cita_productos.module';
import { FacturaEncabezadoModule } from './factura_encabezado/factura_encabezado.module';
import { FacturaDetalleModule } from './factura_detalle/factura_detalle.module';
import { GeneratePdfFacturaModule } from './generate_pdf_factura/generate_pdf_factura.module';
import { DescuentosClientesModule } from './descuentos_clientes/descuentos_clientes.module';
import { MovimientosLotesModule } from './movimientos_lotes/movimientos_lotes.module';
import { ProductosNoVendidosModule } from './productos_no_vendidos/productos_no_vendidos.module';
import { DashboardsModule } from './dashboards/dashboards.module';
import { GoogleMapsModule } from './google-maps/google-maps.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { PedidoDetallesModule } from './pedido_detalles/pedido_detalles.module';
import { CitaInsumosModule } from './cita_insumos/cita_insumos.module';
import { HistorialClinicoModule } from './historial_clinico/historial_clinico.module';
import { HistorialDetallesModule } from './historial_detalles/historial_detalles.module';
import { HistorialDocumentosModule } from './historial_documentos/historial_documentos.module';
import { NotaCreditoModule } from './nota_credito/nota_credito.module';
import { DetallesNotaCreditoModule } from './detalles_nota_credito/detalles_nota_credito.module';
import { NotaCreditoPdfModule } from './nota_credito_pdf/nota_credito_pdf.module';
import { PermisosClientesModule } from './permisos_clientes/permisos_clientes.module';
import { ClientePermisosModule } from './cliente_permisos/cliente_permisos.module';
import { ProductoOpinionesModule } from './producto_opiniones/producto_opiniones.module';
import { ProductoRatingResumenModule } from './producto_rating_resumen/producto_rating_resumen.module';
import { PesoEsperadoRazaModule } from './peso_esperado_raza/peso_esperado_raza.module';
import { PesoHistorialModule } from './peso_historial/peso_historial.module';
import { ProductosGanaderiaModule } from './productos_ganaderia/productos_ganaderia.module';
import { ProductoVentasModule } from './producto_ventas/producto_ventas.module';
import { NotificacionesAdminsModule } from './notificaciones_admins/notificaciones_admins.module';
import { GananciaPesoRazaModule } from './ganancia_peso_raza/ganancia_peso_raza.module';
import { InventarioProductosGanaderiaModule } from './inventario_productos_ganaderia/inventario_productos_ganaderia.module';
import { DiagnosticoModule } from './diagnostico/diagnostico.module';
import { AlimentacionAnimalModule } from './alimentacion_animal/alimentacion_animal.module';
import { CelosAnimalModule } from './celos_animal/celos_animal.module';
import { ServiciosReproductivosModule } from './servicios_reproductivos/servicios_reproductivos.module';
import { DetallesServicioReproductivoModule } from './detalles_servicio_reproductivo/detalles_servicio_reproductivo.module';
import { ScheduleModule } from '@nestjs/schedule';
import { PartoAnimalModule } from './parto_animal/parto_animal.module';
import { GastosModule } from './gastos/gastos.module';
import { IngresosModule } from './ingresos/ingresos.module';
import { RentabilidadModule } from './rentabilidad/rentabilidad.module';
import { ClienteFincaTrabajadorModule } from './cliente_finca_trabajador/cliente_finca_trabajador.module';
import { PlanillaTrabajadoresModule } from './planilla_trabajadores/planilla_trabajadores.module';
import { DetallePlanillaTrabajadoresModule } from './detalle_planilla_trabajadores/detalle_planilla_trabajadores.module';
import { JornadaTrabajadoresModule } from './jornada_trabajadores/jornada_trabajadores.module';
import { ConfiguracionTrabajadoresModule } from './configuracion_trabajadores/configuracion_trabajadores.module';
import { ActividadesDiariasModule } from './actividades_diarias/actividades_diarias.module';
import { ActividadFotosModule } from './actividad_fotos/actividad_fotos.module';
import { EquipoMaquinariaModule } from './equipo_maquinaria/equipo_maquinaria.module';
import { MantenimientoEquipoModule } from './mantenimiento_equipo/mantenimiento_equipo.module';
import { UsoEquipoModule } from './uso_equipo/uso_equipo.module';
import { ConsumoEquipoModule } from './consumo_equipo/consumo_equipo.module';
import { CultivosModule } from './cultivos/cultivos.module';
import { TipoProductoModule } from './tipo_producto/tipo_producto.module';
import { PaquetesModule } from './paquetes/paquetes.module';
import { PaquetePaisModule } from './paquete_pais/paquete_pais.module';
import { PaquetePermisosModule } from './paquete_permisos/paquete_permisos.module';
import { ClientePaquetesModule } from './cliente_paquetes/cliente_paquetes.module';
import { MovimientosInventarioModule } from './movimientos_inventario/movimientos_inventario.module';
import { DistanceSucursalesModule } from './distance_sucursales/distance_sucursales.module';
import { MarketplaceAnimalesModule } from './marketplace_animales/marketplace_animales.module';
import { MarketplaceAnimalesImagesModule } from './marketplace_animales_images/marketplace_animales_images.module';
import { MarketplaceVisualizacionesModule } from './marketplace_visualizaciones/marketplace_visualizaciones.module';
import { ChatMarketplaceModule } from './chat_marketplace/chat_marketplace.module';
import { AnunciosPrincipalesModule } from './anuncios_principales/anuncios_principales.module';
import { ImagesAnunciosModule } from './images_anuncios/images_anuncios.module';
import { SanidadAnimalModule } from './sanidad_animal/sanidad_animal.module';
import { MortalidadAnimalModule } from './mortalidad_animal/mortalidad_animal.module';
import { DescartesAnimalModule } from './descartes_animal/descartes_animal.module';
import { DatosAgroservicioModule } from './datos-agroservicio/datos-agroservicio.module';
import { PermisosClientesAgroModule } from './permisos_clientes_agro/permisos_clientes_agro.module';
import { PermisosRolesAgroModule } from './permisos-roles-agro/permisos-roles-agro.module';
import { RolesAgroModule } from './roles-agro/roles-agro.module';
import { EmpleadosAgroModule } from './empleados-agro/empleados-agro.module';
import { RolesPermisosAgroModule } from './roles-permisos-agro/roles-permisos-agro.module';
import { AgroSucursalesModule } from './agro-sucursales/agro-sucursales.module';
import { LogosAgroserviciosModule } from './logos-agroservicios/logos-agroservicios.module';
import { AgroProveedoresModule } from './agro-proveedores/agro-proveedores.module';
import { AgroProductosModule } from './agro-productos/agro-productos.module';
import { AgroComprasProductosModule } from './agro-compras-productos/agro-compras-productos.module';
import { AgroImpuestosModule } from './agro_impuestos/agro_impuestos.module';
import { AgroFacturacionModule } from './agro_facturacion/agro_facturacion.module';
import { AgroClientesModule } from './agro_clientes/agro_clientes.module';
import { ConsumoAgroInsumosModule } from './consumo_agro_insumos/consumo_agro_insumos.module';
import { CodigosPaquetesModule } from './codigos_paquetes/codigos_paquetes.module';
import { PagosPlanesModule } from './pagos_planes/pagos_planes.module';
import { PotrerosModule } from './potreros/potreros.module';
import { PotrerosAsignacionModule } from './potreros-asignacion/potreros-asignacion.module';
import { PotrerosRotacionesModule } from './potreros-rotaciones/potreros-rotaciones.module';
import { DesteteAnimalModule } from './destete-animal/destete-animal.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ConfigModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/uploads',
    }),
    TypeOrmModule.forRoot({
      name: 'default',
      type: 'postgres',
      host: process.env.DB_HOST,
      port: +process.env.DB_PORT,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      synchronize: true,
      autoLoadEntities: true,
    }),

    TypeOrmModule.forRoot({
      name: 'chatConnection',
      type: 'postgres',
      host: process.env.CHAT_DB_HOST || 'localhost',
      port: +process.env.CHAT_DB_PORT || 5432,
      username: process.env.CHAT_DB_USERNAME,
      password: process.env.CHAT_DB_PASSWORD,
      database: process.env.CHAT_DB_NAME,
      synchronize: true,
      entities: [__dirname + '/chat_marketplace/**/*.entity{.ts,.js}'],
    }),
    AuthModule,
    PaisModule,
    MailModule,
    CommonModule,
    DepartamentosPaisModule,
    MunicipiosDepartamentosPaisModule,
    ServiciosPaisModule,
    ServiciosModule,
    RolesModule,
    SeedModule,
    FincasGanaderoModule,
    AnimalFincaModule,
    EspecieAnimalModule,
    RazaAnimalModule,
    SubServiciosModule,
    CitasModule,
    MedicosModule,
    GeneratePdfModule,
    CitaProductosModule,
    CitaInsumosModule,
    HorariosMedicosModule,

    ProfileImagesModule,

    ImagesAminalesModule,

    InsumosUsuarioModule,

    AnalisisUsuarioModule,
    InventarioModule,

    ProduccionFincaModule,

    ProduccionGanaderaModule,

    ProduccionAgricolaModule,

    ProduccionForrajesInsumosModule,

    InsumosModule,

    ProduccionAlternativaModule,

    ProduccionApiculturaModule,

    ProveedoresModule,

    MarcasModule,

    CategoriasModule,
    SubcategoriasModule,

    SucursalesModule,

    TaxesPaisModule,

    ProductosImagesModule,
    LotesModule,

    ComprasModule,
    CompraInsumosModule,
    DatosProductosModule,

    InsumosModule,

    EscalasProductoModule,

    DescuentosProductoModule,

    DescuentosInsumosModule,

    EscalasInsumosModule,

    AuthClientesModule,

    ImagesClientModule,

    DatosEmpresaModule,

    RangosFacturaModule,

    FacturaEncabezadoModule,

    FacturaDetalleModule,

    GeneratePdfFacturaModule,

    DescuentosClientesModule,

    MovimientosLotesModule,

    ProductosNoVendidosModule,

    DashboardsModule,

    GoogleMapsModule,

    PedidosModule,

    PedidoDetallesModule,

    HistorialClinicoModule,

    HistorialDetallesModule,

    HistorialDocumentosModule,

    NotaCreditoModule,

    DetallesNotaCreditoModule,

    NotaCreditoPdfModule,

    PermisosClientesModule,

    ClientePermisosModule,

    ProductoOpinionesModule,

    ProductoRatingResumenModule,

    PesoEsperadoRazaModule,

    PesoHistorialModule,

    ProductosGanaderiaModule,

    ProductoVentasModule,

    NotificacionesAdminsModule,

    GananciaPesoRazaModule,

    InventarioProductosGanaderiaModule,

    DiagnosticoModule,

    AlimentacionAnimalModule,

    CelosAnimalModule,

    ServiciosReproductivosModule,

    DetallesServicioReproductivoModule,

    PartoAnimalModule,

    GastosModule,

    IngresosModule,

    RentabilidadModule,

    ClienteFincaTrabajadorModule,

    PlanillaTrabajadoresModule,

    DetallePlanillaTrabajadoresModule,

    JornadaTrabajadoresModule,

    ConfiguracionTrabajadoresModule,

    ActividadesDiariasModule,

    ActividadFotosModule,

    EquipoMaquinariaModule,

    MantenimientoEquipoModule,

    UsoEquipoModule,

    ConsumoEquipoModule,

    CultivosModule,

    TipoProductoModule,

    PaquetesModule,

    PaquetePaisModule,

    PaquetePermisosModule,

    ClientePaquetesModule,

    MovimientosInventarioModule,

    DistanceSucursalesModule,

    MarketplaceAnimalesModule,

    MarketplaceAnimalesImagesModule,

    MarketplaceVisualizacionesModule,

    ChatMarketplaceModule,

    AnunciosPrincipalesModule,

    ImagesAnunciosModule,

    SanidadAnimalModule,

    MortalidadAnimalModule,

    DescartesAnimalModule,

    DatosAgroservicioModule,

    PermisosClientesAgroModule,

    PermisosRolesAgroModule,

    RolesAgroModule,

    EmpleadosAgroModule,

    RolesPermisosAgroModule,

    AgroSucursalesModule,

    LogosAgroserviciosModule,

    AgroProveedoresModule,

    AgroProductosModule,

    AgroComprasProductosModule,

    AgroImpuestosModule,

    AgroFacturacionModule,

    AgroClientesModule,

    ConsumoAgroInsumosModule,

    CodigosPaquetesModule,

    PagosPlanesModule,

    PotrerosModule,

    PotrerosAsignacionModule,

    PotrerosRotacionesModule,

    DesteteAnimalModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
