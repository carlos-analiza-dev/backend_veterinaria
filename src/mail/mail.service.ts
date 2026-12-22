import { MailerService } from '@nestjs-modules/mailer';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Cliente } from 'src/auth-clientes/entities/auth-cliente.entity';
import {
  ActividadProximaDTO,
  ActividadVencidaDTO,
} from 'src/interfaces/alertas/actividad-alerta.dto';
import {
  CitaRecordatorioDTO,
  CitaVencidaDTO,
} from 'src/interfaces/alertas/cita-alerta.dto';
import {
  CultivoCosechaProximaDTO,
  CultivoCosechaVencidaDTO,
} from 'src/interfaces/alertas/cultivo-cosecha-proxima.dto';
import { ResumenFacturasPendientesSucursalDTO } from 'src/interfaces/alertas/factura-pendiente.dto';
import { ResumenStockInsumoSucursalDTO } from 'src/interfaces/alertas/insumo-stock.dto';
import { ResumenStockSucursalDTO } from 'src/interfaces/alertas/lote-stock.dto';
import {
  PedidoEstancadoDTO,
  ResumenPedidosPendientesDTO,
} from 'src/interfaces/alertas/pedido-alerta.dto';
import { ResumenPublicacionesVendedorDTO } from 'src/interfaces/alertas/publicacion-alerta.dto';
import {
  PartoProximoDTO,
  ServicioSinPartoDTO,
} from 'src/interfaces/alertas/servicio-sin-parto.dto';
import { EstadoPedido, Pedido } from 'src/pedidos/entities/pedido.entity';

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendEmailConfirm(email: string, newPassword: string) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: 'Contraseña Actualizada',
        template: './confirm-correo',
        context: {
          email,
          newPassword,
        },
      });

      return { message: 'Correo de confirmación enviado' };
    } catch (error) {
      throw new Error('Failed to send email');
    }
  }

  async sendOrderConfirmation(
    email: string,
    nombre_cliente: string,
    pedido: {
      id: string;
      created_at: Date;
      estado: string;
      tipo_entrega: string;
      direccion_entrega?: string;
      nombre_finca?: string;
      sucursal?: { nombre: string };
      sub_total: number;
      importe_exento: number;
      importe_exonerado: number;
      importe_gravado_15: number;
      importe_gravado_18: number;
      isv_15: number;
      isv_18: number;
      total: number;
      costo_delivery: number;
      detalles: Array<{
        cantidad: number;
        precio: number;
        producto: { nombre: string };
      }>;
    },
    moneda: string,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      const fecha_pedido = new Date(pedido.created_at).toLocaleString('es-HN', {
        dateStyle: 'full',
        timeStyle: 'short',
      });

      const total_impuestos = pedido.isv_15 + pedido.isv_18;

      const productos = pedido.detalles.map((detalle) => ({
        nombre_producto: detalle.producto.nombre,
        cantidad: detalle.cantidad,
        precio_unitario: detalle.precio.toFixed(2),
        subtotal: (detalle.precio * detalle.cantidad).toFixed(2),
      }));

      const mostrar_desglose_impuestos =
        pedido.importe_exento > 0 || pedido.isv_15 > 0 || pedido.isv_18 > 0;

      await this.mailerService.sendMail({
        to: email,
        subject: `✅ Confirmación de Pedido #${pedido.id.slice(0, 8).toUpperCase()} - El Sembrador`,
        template: './nuevo-pedido',
        context: {
          nombre_cliente,
          pedido_id: pedido.id.slice(0, 8).toUpperCase(),
          fecha_pedido,
          estado_pedido: pedido.estado.toUpperCase(),
          tipo_entrega:
            pedido.tipo_entrega === 'delivery'
              ? 'Delivery a domicilio'
              : 'Recoger en sucursal',
          sucursal_asignada: pedido.sucursal?.nombre || null,
          direccion_entrega: pedido.direccion_entrega || null,
          nombre_finca: pedido.nombre_finca || null,
          moneda: moneda,
          productos,
          sub_total: pedido.sub_total.toFixed(2),
          total_impuestos: total_impuestos.toFixed(2),
          costo_delivery: pedido.costo_delivery.toFixed(2),
          total: pedido.total.toFixed(2),
          mostrar_desglose_impuestos,
          importe_exento: pedido.importe_exento.toFixed(2),
          isv_15: pedido.isv_15.toFixed(2),
          isv_18: pedido.isv_18.toFixed(2),
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de confirmación de pedido enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de confirmación de pedido`);
    }
  }

  async notificarCambioEstado(
    pedido: Pedido,
    cliente: Cliente,
    nuevoEstado: EstadoPedido,
  ) {
    const mensajes = {
      pendiente: {
        titulo: '🟡 Pedido en revisión',
        mensaje: 'Hemos recibido su pedido y está en proceso de validación.',
      },
      procesado: {
        titulo: '🟢 Pedido procesado',
        mensaje: 'Su pedido ha sido procesado y está siendo preparado.',
      },
      facturado: {
        titulo: '📦 Pedido facturado',
        mensaje: 'Su pedido ha sido facturado y está listo para entrega.',
      },
      cancelado: {
        titulo: '🔴 Pedido cancelado',
        mensaje:
          'Su pedido ha sido cancelado. Contacte soporte si necesita ayuda.',
      },
    };

    const estadoInfo = mensajes[nuevoEstado];
    const moneda = cliente.pais?.simbolo_moneda || 'L';

    const estadoLowercase = nuevoEstado.toLowerCase();

    const esPendiente = nuevoEstado === 'pendiente';
    const esProcesado = nuevoEstado === 'procesado';
    const esFacturado = nuevoEstado === 'facturado';
    const esCancelado = nuevoEstado === 'cancelado';
    const esDelivery = pedido.tipo_entrega === 'delivery';

    const detallesFormateados = pedido.detalles.map((d) => ({
      cantidad: d.cantidad,
      precio: Number(d.precio).toFixed(2),
      subtotal: (Number(d.precio) * d.cantidad).toFixed(2),
      producto: { nombre: d.producto?.nombre || 'Producto' },
    }));

    const pedidoFormateado = {
      id: pedido.id,
      created_at: pedido.created_at,
      fecha_pedido: new Date(pedido.created_at).toLocaleString('es-HN', {
        dateStyle: 'full',
        timeStyle: 'short',
      }),
      estado: nuevoEstado,
      tipo_entrega:
        pedido.tipo_entrega === 'delivery'
          ? 'Delivery a domicilio'
          : 'Recoger en sucursal',
      direccion_entrega: pedido.direccion_entrega,
      nombre_finca: pedido.nombre_finca,
      sucursal_asignada: pedido.sucursal?.nombre,
      sub_total: Number(pedido.sub_total).toFixed(2),
      importe_exento: Number(pedido.importe_exento).toFixed(2),
      importe_exonerado: Number(pedido.importe_exonerado).toFixed(2),
      importe_gravado_15: Number(pedido.importe_gravado_15).toFixed(2),
      importe_gravado_18: Number(pedido.importe_gravado_18).toFixed(2),
      isv_15: Number(pedido.isv_15).toFixed(2),
      isv_18: Number(pedido.isv_18).toFixed(2),
      total: Number(pedido.total).toFixed(2),
      costo_delivery: Number(pedido.costo_delivery).toFixed(2),
      detalles: detallesFormateados,
    };

    await this.mailerService.sendMail({
      to: cliente.email,
      subject: `${estadoInfo.titulo} - Pedido #${pedido.id.slice(0, 8).toUpperCase()}`,
      template: './cambio-estado-pedido',
      context: {
        nombre_cliente: cliente.nombre,
        pedido_id: pedido.id.slice(0, 8).toUpperCase(),
        estado_pedido: nuevoEstado.toUpperCase(),
        mensaje_estado: estadoInfo.mensaje,
        moneda,
        app_url: process.env.FRONTEND_URL_CLIENT || 'https://elsembrador.app',
        year: new Date().getFullYear(),

        estado_pedido_lowercase: estadoLowercase,

        estado_pedido_pendiente: esPendiente,
        estado_pedido_procesado: esProcesado,
        estado_pedido_facturado: esFacturado,
        estado_pedido_cancelado: esCancelado,
        es_delivery: esDelivery,

        ...pedidoFormateado,
      },
    });
  }

  async verifyAccount(email: string, name: string, verifyLink: string) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: 'Verifica tu cuenta - El Sembrador',
        template: './verify-account',
        context: {
          name,
          verifyLink,
        },
      });

      return { message: 'Correo de confirmación enviado' };
    } catch (error) {
      throw new Error('Failed to send email');
    }
  }

  async verifyCreateClient(
    email_admin: string,
    name: string,
    email_user: string,
    phone: string,
    year: string,
  ) {
    if (!name)
      throw new BadRequestException('No se proporcionó el nombre del cliente');
    if (!email_user)
      throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email_admin,
        subject: 'Cliente Creado - EL Sembrado',
        template: './register-client',
        context: {
          name,
          email_user,
          phone,
          year,
        },
      });
    } catch (error) {
      throw new Error('Failed to send email');
    }
  }

  async sendEmailCrearCita(
    email_veterinario: string,
    nombre_veterinario: string,
    cliente: string,
    nombre_finca: string,
    hora_inicio: string,
    hora_fin: string,
  ) {
    if (!email_veterinario)
      throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email_veterinario,
        subject: 'Cita Pendiente',
        template: './cita-pendiente',
        context: {
          email_veterinario,
          nombre_veterinario,
          cliente,
          nombre_finca,
          hora_inicio,
          hora_fin,
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Cita enviada correctamente' };
    } catch (error) {
      throw new Error(`Fallo al enviar la cita`);
    }
  }

  async sendCitaConfirmadaCliente(
    email_cliente: string,
    nombre_cliente: string,
    codigo_cita: string,
    fecha: string,
    hora_inicio: string,
    hora_fin: string,
    nombre_veterinario: string,
    nombre_finca: string,
    cantidad_animales?: number,
    servicio?: string,
  ) {
    if (!email_cliente)
      throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email_cliente,
        subject: '✅ Cita Confirmada - El Sembrador',
        template: './cita-confirmada',
        context: {
          nombre_cliente,
          codigo_cita,
          fecha,
          hora_inicio,
          hora_fin,
          nombre_veterinario,
          nombre_finca,
          cantidad_animales,
          servicio,
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de confirmación enviado al cliente' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de confirmación`);
    }
  }

  async sendCitaCanceladaCliente(
    email_cliente: string,
    nombre_cliente: string,
    codigo_cita: string,
    fecha: string,
    hora_inicio: string,
    hora_fin: string,
    nombre_finca: string,
    motivo_cancelacion?: string,
  ) {
    if (!email_cliente)
      throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email_cliente,
        subject: '❌ Cita Cancelada - El Sembrador',
        template: './cita-cancelada',
        context: {
          nombre_cliente,
          codigo_cita,
          fecha,
          hora_inicio,
          hora_fin,
          nombre_finca,
          motivo_cancelacion: motivo_cancelacion || 'No especificado',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de cancelación enviado al cliente' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de cancelación`);
    }
  }

  async sendCitaCompletadaCliente(
    email_cliente: string,
    nombre_cliente: string,
    codigo_cita: string,
    fecha: string,
    nombre_veterinario: string,
    nombre_finca: string,
    servicio?: string,
    total_pagar?: number,
    simbolo_moneda?: string,
    forma_pago?: string,
  ) {
    if (!email_cliente)
      throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email_cliente,
        subject: '✅ Cita Completada - El Sembrador',
        template: './cita-completada',
        context: {
          nombre_cliente,
          codigo_cita,
          fecha,
          nombre_veterinario,
          nombre_finca,
          servicio,
          total_pagar,
          simbolo_moneda: simbolo_moneda || 'L',
          forma_pago,
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de cita completada enviado al cliente' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de cita completada`);
    }
  }

  async sendNuevaActividadTrabajador(
    email_trabajador: string,
    nombre_trabajador: string,
    nombre_propietario: string,
    nombre_finca: string,
    titulo_actividad: string,
    tipo_actividad: string,
    fecha_programada: string,
    frecuencia: string,
    descripcion?: string,
  ) {
    if (!email_trabajador) {
      console.warn('No se proporcionó un correo para el trabajador');
      return { message: 'No se envió notificación: correo no proporcionado' };
    }

    try {
      await this.mailerService.sendMail({
        to: email_trabajador,
        subject: '📋 Nueva Actividad Asignada - El Sembrador',
        template: './nueva-actividad',
        context: {
          nombre_trabajador: nombre_trabajador || 'Trabajador',
          nombre_propietario: nombre_propietario || 'Propietario',
          nombre_finca: nombre_finca || 'No especificada',
          titulo_actividad: titulo_actividad || 'Actividad',
          tipo_actividad: tipo_actividad || 'General',
          fecha_programada:
            fecha_programada || new Date().toISOString().split('T')[0],
          frecuencia: frecuencia || 'Única',
          descripcion: descripcion || '',
          app_url: process.env.APP_URL || 'https://elsembrador.app',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Notificación de actividad enviada al trabajador' };
    } catch (error) {
      return { message: 'No se pudo enviar la notificación por correo' };
    }
  }
  async sendActividadCompletada(
    email_propietario: string,
    nombre_propietario: string,
    nombre_trabajador: string,
    tipo_actividad: string,
    fecha_actividad: string,
    comentario?: string,
  ) {
    if (!email_propietario)
      throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email_propietario,
        subject: '✅ Actividad Completada - El Sembrador',
        template: './actividad-completada',
        context: {
          nombre_propietario,
          nombre_trabajador,
          tipo_actividad,
          fecha_actividad,
          comentario: comentario || '',
          year: new Date().getFullYear(),
          app_url: process.env.APP_URL || 'https://elsembrador.app',
        },
      });

      return {
        message: 'Notificación de actividad completada enviada al propietario',
      };
    } catch (error) {
      console.error('Error en sendActividadCompletada:', error);
      throw new Error(`Fallo al enviar notificación de actividad completada: `);
    }
  }

  async sendMantenimientoProximo(
    email: string,
    nombre_propietario: string,
    nombre_equipo: string,
    codigo: string,
    nombre_finca: string,
    fecha: string,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: '⚠️ Mantenimiento próximo de equipo',
        template: './mantenimiento-proximo',
        context: {
          nombre_propietario,
          nombre_equipo,
          codigo,
          nombre_finca,
          fecha,
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de mantenimiento enviado' };
    } catch (error) {
      throw new Error('Error enviando correo de mantenimiento');
    }
  }

  async sendMantenimientoPorFinalizar(
    email: string,
    nombre_propietario: string,
    nombre_equipo: string,
    fecha_final: string,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: '⏰ Mantenimiento por finalizar',
        template: './mantenimiento-finalizar',
        context: {
          nombre_propietario,
          nombre_equipo,
          fecha_final,
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de mantenimiento por finalizar enviado' };
    } catch (error) {
      throw new Error('Error enviando correo de mantenimiento por finalizar');
    }
  }

  async sendPaquetePorVencer(
    email: string,
    nombre_cliente: string,
    nombre_paquete: string,
    dias_restantes: number,
    fecha_vencimiento: string,
    simbolo_moneda: string,
    max_fincas: number,
    max_animales: number,
    max_trabajadores: number,
    ecommerce: string,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      const es_urgente = dias_restantes <= 1;
      const es_aviso_importante = dias_restantes <= 3;

      await this.mailerService.sendMail({
        to: email,
        subject: `⚠️ Tu paquete ${nombre_paquete} está por vencer - El Sembrador`,
        template: './paquete-por-vencer',
        context: {
          nombre_cliente,
          nombre_paquete,
          dias_restantes,
          fecha_vencimiento,
          simbolo_moneda,
          max_fincas,
          max_animales,
          max_trabajadores,
          ecommerce,
          es_urgente,
          es_aviso_importante,
          app_url: process.env.FRONTEND_URL_CLIENT || 'https://elsembrador.app',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de notificación de paquete enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de notificación de paquete`);
    }
  }

  async sendEventosSanitariosProximos(
    email: string,
    nombre_cliente: string,
    total_eventos: number,
    dias_restantes: number,
    eventos_por_tipo: any,
    es_urgente: boolean,
    es_aviso_importante: boolean,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `📋 ${total_eventos} evento(s) sanitario(s) programado(s) - El Sembrador`,
        template: './eventos-sanitarios-proximos',
        context: {
          nombre_cliente,
          total_eventos,
          dias_restantes,
          eventos_por_tipo,
          es_urgente,
          es_aviso_importante,
          fecha_referencia: new Date().toLocaleDateString('es-HN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          }),
          app_url: process.env.FRONTEND_URL_CLIENT || 'https://elsembrador.app',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de eventos sanitarios próximos enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de eventos sanitarios próximos`);
    }
  }

  async sendEventosSinSeguimiento(
    email: string,
    nombre_cliente: string,
    total_eventos: number,
    eventos_sin_seguimiento: any[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `📌 ${total_eventos} evento(s) sanitario(s) sin seguimiento - El Sembrador`,
        template: './eventos-sin-seguimiento',
        context: {
          nombre_cliente,
          total_eventos,
          eventos_sin_seguimiento,
          app_url: process.env.FRONTEND_URL_CLIENT || 'https://elsembrador.app',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de eventos sin seguimiento enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de eventos sin seguimiento`);
    }
  }

  async sendInvoiceEmail(
    email: string,
    nombre_cliente: string,
    numero_factura: string,
    pdfBuffer: Buffer,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');
    if (!pdfBuffer) throw new BadRequestException('No se proporcionó el PDF');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `🧾 Factura #${numero_factura} procesada - El Sembrador`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #2E86AB; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0;">
              <h1>✅ Factura Procesada</h1>
            </div>
            
            <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 5px 5px;">
              <p>Hola <strong>${nombre_cliente}</strong>,</p>
              
              <p>¡Tu factura <strong>#${numero_factura}</strong> ha sido procesada exitosamente!</p>
              
              <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center;">
                <p style="margin: 0; font-size: 14px;">Adjunto encontrarás el PDF de tu factura.</p>
              </div>
              
              <p style="margin-top: 30px;">
                Si tienes alguna pregunta sobre tu factura, no dudes en contactarnos.
              </p>
              
              <p>Saludos cordiales,<br>
              <strong>El Sembrador</strong></p>
            </div>
            
            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; color: #666666; font-size: 12px;">
              <p>© ${new Date().getFullYear()} El Sembrador. Todos los derechos reservados.</p>
              <p style="font-size: 11px;">Este es un correo automático, por favor no responder a este mensaje.</p>
            </div>
          </div>
        `,
        attachments: [
          {
            filename: `factura_${numero_factura}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ],
      });

      return { message: 'Factura enviada por correo exitosamente' };
    } catch (error) {
      console.error('Error enviando factura por correo:', error);
      throw new InternalServerErrorException(
        `Fallo al enviar factura por correo`,
      );
    }
  }

  //PARTOS PROXIMOS Y VEMCIDOS
  async sendServiciosSinParto(
    email: string,
    nombre_cliente: string,
    total_servicios: number,
    servicios_sin_parto: ServicioSinPartoDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `🐄 ${total_servicios} servicio(s) reproductivo(s) sin parto registrado - El Sembrador`,
        template: './servicios-sin-parto',
        context: {
          nombre_cliente,
          total_servicios,
          servicios_sin_parto,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de servicios sin parto enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de servicios sin parto`);
    }
  }

  async sendPartosProximos(
    email: string,
    nombre_cliente: string,
    total_partos: number,
    partos_proximos: PartoProximoDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `🐄 ${total_partos} parto(s) próximo(s) en tu hato - El Sembrador`,
        template: './partos-proximos',
        context: {
          nombre_cliente,
          total_partos,
          partos_proximos,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de partos próximos enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de partos próximos`);
    }
  }

  //ACYIVIDADES DIARIAS
  async sendActividadesProximas(
    email: string,
    nombre_cliente: string,
    total_actividades: number,
    actividades_proximas: ActividadProximaDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `📅 ${total_actividades} actividad(es) próxima(s) a vencer - El Sembrador`,
        template: './actividades-proximas',
        context: {
          nombre_cliente,
          total_actividades,
          actividades_proximas,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de actividades próximas enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de actividades próximas`);
    }
  }

  async sendActividadesVencidas(
    email: string,
    nombre_cliente: string,
    total_actividades: number,
    actividades_vencidas: ActividadVencidaDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `⚠️ ${total_actividades} actividad(es) vencida(s) sin completar - El Sembrador`,
        template: './actividades-vencidas',
        context: {
          nombre_cliente,
          total_actividades,
          actividades_vencidas,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de actividades vencidas enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de actividades vencidas`);
    }
  }

  //CULTIVOS
  async sendCosechasProximas(
    email: string,
    nombre_cliente: string,
    total_cultivos: number,
    cultivos_proximos: CultivoCosechaProximaDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `🌾 ${total_cultivos} cosecha(s) próxima(s) en tu finca - El Sembrador`,
        template: './cosechas-proximas',
        context: {
          nombre_cliente,
          total_cultivos,
          cultivos_proximos,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de cosechas próximas enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de cosechas próximas`);
    }
  }

  async sendCosechasVencidas(
    email: string,
    nombre_cliente: string,
    total_cultivos: number,
    cultivos_vencidos: CultivoCosechaVencidaDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');
    const maxDias = Math.max(...cultivos_vencidos.map((c) => c.dias_vencida));

    const subject =
      maxDias >= 15
        ? `🚨 ${total_cultivos} cosecha(s) con 15+ días de retraso - El Sembrador`
        : `⚠️ ${total_cultivos} cosecha(s) vencida(s) sin registrar - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './cosechas-vencidas',
        context: {
          nombre_cliente,
          total_cultivos,
          cultivos_vencidos,
          max_dias: maxDias,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de cosechas vencidas enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de cosechas vencidas`);
    }
  }

  //CITAS ALERTAS
  async sendRecordatorioCitas(
    email: string,
    nombre_cliente: string,
    total_citas: number,
    citas: CitaRecordatorioDTO[],
    tipo: 'hoy' | 'manana',
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const subject =
      tipo === 'hoy'
        ? `📅 Tienes ${total_citas} cita(s) HOY - El Sembrador`
        : `⏰ Recordatorio: ${total_citas} cita(s) MAÑANA - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './citas-recordatorio',
        context: {
          nombre_cliente,
          total_citas,
          citas,
          es_hoy: tipo === 'hoy',
          es_manana: tipo === 'manana',
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de recordatorio de citas enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de recordatorio de citas`);
    }
  }

  async sendCitasVencidas(
    email: string,
    nombre_cliente: string,
    total_citas: number,
    citas_vencidas: CitaVencidaDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `⚠️ ${total_citas} cita(s) vencida(s) sin completar - El Sembrador`,
        template: './citas-vencidas',
        context: {
          nombre_cliente,
          total_citas,
          citas_vencidas,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de citas vencidas enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de citas vencidas`);
    }
  }

  //ALERTAS PEDIDOS
  async sendPedidosEstancados(
    email: string,
    nombre_sucursal: string,
    total_pedidos: number,
    pedidos: PedidoEstancadoDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const hayCriticos = pedidos.some((p) => p.es_critico);
    const subject = hayCriticos
      ? `🚨 ${total_pedidos} pedido(s) CRÍTICO(S) sin procesar - El Sembrador`
      : `🔴 ${total_pedidos} pedido(s) estancado(s) sin procesar - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './pedidos-estancados',
        context: {
          nombre_sucursal,
          total_pedidos,
          pedidos,
          hay_criticos: hayCriticos,
          app_url: process.env.FRONTEND_URL || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Correo de pedidos estancados enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar correo de pedidos estancados`);
    }
  }

  async sendResumenPedidosPendientes(
    email: string,
    nombre_gerente: string,
    nombre_sucursal: string,
    resumen: ResumenPedidosPendientesDTO[],
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const totalPedidos = resumen.reduce((s, r) => s + r.total_pedidos, 0);
    const montoTotal = resumen.reduce((s, r) => s + r.monto_total, 0);

    try {
      await this.mailerService.sendMail({
        to: email,
        subject: `📊 Resumen diario: ${totalPedidos} pedido(s) pendiente(s) en ${nombre_sucursal} - El Sembrador`,
        template: './resumen-pedidos-pendientes',
        context: {
          nombre_gerente,
          nombre_sucursal,
          resumen,
          total_pedidos: totalPedidos,
          monto_total: montoTotal,
          app_url: process.env.FRONTEND_URL || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Resumen diario enviado' };
    } catch (error) {
      throw new Error(`Fallo al enviar resumen diario`);
    }
  }

  //AGROSERVICIOS - LOTES PRODUCTOS
  async sendAlertaStockLotes(
    email: string,
    nombre_gerente: string,
    resumen: ResumenStockSucursalDTO,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const hayBajos = resumen.total_bajos > 0;
    const moneda = resumen.moneda ?? '$';

    const subject = hayBajos
      ? `🔴 ${resumen.total_bajos} producto(s) con STOCK BAJO en ${resumen.sucursal} - El Sembrador`
      : `🟠 ${resumen.total_limitados} producto(s) con stock limitado en ${resumen.sucursal} - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './alertas-stock-lotes',
        context: {
          nombre_gerente,
          moneda,
          sucursal: resumen.sucursal,
          total_lotes: resumen.total_lotes,
          total_bajos: resumen.total_bajos,
          total_limitados: resumen.total_limitados,
          lotes: resumen.lotes,
          hay_bajos: hayBajos,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Alerta de stock enviada' };
    } catch (error) {
      throw new Error(`Fallo al enviar alerta de stock de lotes`);
    }
  }

  //AGROSERVICIO LOTES - INSUMOS
  async sendAlertaStockInsumos(
    email: string,
    nombre_gerente: string,
    resumen: ResumenStockInsumoSucursalDTO,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const hayBajos = resumen.total_bajos > 0;
    const moneda = resumen.moneda ?? '$';

    const subject = hayBajos
      ? `🔴 ${resumen.total_bajos} insumo(s) con STOCK BAJO en ${resumen.sucursal} - El Sembrador`
      : `🟠 ${resumen.total_limitados} insumo(s) con stock limitado en ${resumen.sucursal} - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './alertas-stock-insumos',
        context: {
          nombre_gerente,
          moneda,
          sucursal: resumen.sucursal,
          total_lotes: resumen.total_lotes,
          total_bajos: resumen.total_bajos,
          total_limitados: resumen.total_limitados,
          lotes: resumen.lotes,
          hay_bajos: hayBajos,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Alerta de stock de insumos enviada' };
    } catch (error) {
      throw new Error(`Fallo al enviar alerta de stock de insumos`);
    }
  }

  //AGROSERVICIOS - ALERTA FACTURAS
  async sendAlertaFacturasEmitidas(
    email: string,
    nombre_gerente: string,
    resumen: ResumenFacturasPendientesSucursalDTO,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const moneda = resumen.moneda ?? '$';
    const hayUrgentes = resumen.facturas.some((f) => f.es_urgente);

    const subject = hayUrgentes
      ? `🚨 ${resumen.total_facturas} factura(s) emitida(s) sin procesar en ${resumen.sucursal} - El Sembrador`
      : `📄 ${resumen.total_facturas} factura(s) emitida(s) sin procesar en ${resumen.sucursal} - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './alertas-facturas-emitidas',
        context: {
          nombre_gerente,
          moneda,
          sucursal: resumen.sucursal,
          total_facturas: resumen.total_facturas,
          monto_total: resumen.monto_total,
          facturas: resumen.facturas,
          hay_urgentes: hayUrgentes,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Alerta de facturas emitidas enviada' };
    } catch (error) {
      throw new Error(`Fallo al enviar alerta de facturas emitidas`);
    }
  }

  //ALERTAS AGROMARKET
  async sendAlertasPublicaciones(
    email: string,
    nombre_vendedor: string,
    resumen: ResumenPublicacionesVendedorDTO,
  ) {
    if (!email) throw new BadRequestException('No se proporcionó un correo');

    const totalAlertas =
      resumen.sin_interaccion.length +
      resumen.muchas_views_sin_vender.length +
      resumen.vendidas_activas.length;

    const subject = `📢 Tienes ${totalAlertas} alerta(s) en tus publicaciones - El Sembrador`;

    try {
      await this.mailerService.sendMail({
        to: email,
        subject,
        template: './alertas-publicaciones',
        context: {
          nombre_vendedor,
          ...resumen,
          total_alertas: totalAlertas,
          app_url:
            process.env.FRONTEND_URL_CLIENT || 'https://app.elsembrador.com',
          year: new Date().getFullYear(),
        },
      });

      return { message: 'Alertas de publicaciones enviadas' };
    } catch (error) {
      throw new Error(`Fallo al enviar alertas de publicaciones`);
    }
  }

  //ROTACIONES ALERTAS
  async sendRotacionesProximas(
    email: string,
    nombre_cliente: string,
    rotaciones: any[],
  ) {
    if (!email) {
      throw new Error('El destinatario del correo no está definido');
    }

    try {
      const resultado = await this.mailerService.sendMail({
        to: email,
        subject: `📅 ${rotaciones.length} rotación(es) próxima(s) - El Sembrador`,
        template: './rotaciones-proximas',
        context: {
          nombre_cliente,
          total_rotaciones: rotaciones.length,
          rotaciones,
          app_url: process.env.FRONTEND_URL_CLIENT || 'https://elsembrador.app',
          year: new Date().getFullYear(),
        },
      });

      return resultado;
    } catch (error) {
      throw error;
    }
  }

  async sendRotacionesVencidas(
    email: string,
    nombre_cliente: string,
    rotaciones: any[],
  ) {
    if (!email) return;

    await this.mailerService.sendMail({
      to: email,
      subject: `⚠️ ${rotaciones.length} rotación(es) de potreros pendiente(s) - El Sembrador`,
      template: './rotaciones-vencidas',
      context: {
        nombre_cliente,
        total_rotaciones: rotaciones.length,
        rotaciones,
        app_url: process.env.FRONTEND_URL_CLIENT || 'https://elsembrador.app',
        year: new Date().getFullYear(),
      },
    });
  }
}
