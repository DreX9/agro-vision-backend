import { Injectable } from '@nestjs/common';
import { Prisma, RolUsuario, type Usuario as PrismaUsuario } from '@prisma/client';
import { PrismaService } from '@/prisma/prisma.service.js';
import { Usuario } from '../../domain/entities/usuario.entity.js';
import {
  IUsuarioRepositorio,
  FiltrosListarUsuarios,
} from '../../domain/ports/usuario-repositorio.port.js';

/**
 * @description Repositorio de infraestructura para Usuario utilizando Prisma ORM y PostgreSQL.
 */
@Injectable()
export class PrismaUsuarioRepository implements IUsuarioRepositorio {
  constructor(private readonly prisma: PrismaService) {}

  private mapearAEntidad(registro: PrismaUsuario): Usuario {
    const raw = registro as Record<string, any>;
    return new Usuario({
      id: registro.id,
      nombres: registro.nombres,
      apellidos: registro.apellidos,
      correo: registro.correo,
      telefono: registro.telefono,
      passwordHash: registro.passwordHash,
      rol: registro.rol,
      sexo: registro.sexo,
      fechaNacimiento: registro.fechaNacimiento,
      direccion: registro.direccion,
      codigoEmpleado: raw.codigoEmpleado ?? null,
      numeroDocumento: raw.numeroDocumento ?? null,
      especialidad: raw.especialidad ?? null,
      cuadrilla: raw.cuadrilla ?? null,
      departamento: registro.departamento,
      provincia: registro.provincia,
      activo: registro.activo,
      createdAt: registro.createdAt,
      updatedAt: registro.updatedAt,
    });
  }

  /**
   * @description Busca un usuario por su correo electrónico.
   */
  async buscarPorCorreo(correo: string): Promise<Usuario | null> {
    const registro = await this.prisma.usuario.findUnique({
      where: { correo, deletedAt: null },
    });

    if (!registro) {
      return null;
    }

    return this.mapearAEntidad(registro);
  }

  /**
   * @description Busca un usuario por su identificador único (UUID).
   */
  async buscarPorId(id: string): Promise<Usuario | null> {
    const registro = await this.prisma.usuario.findUnique({
      where: { id, deletedAt: null },
    });

    if (!registro) {
      return null;
    }

    return this.mapearAEntidad(registro);
  }

  /**
   * @description Lista usuarios con soporte para filtros de búsqueda, rol, estado y paginación.
   */
  async listar(
    filtros?: FiltrosListarUsuarios,
  ): Promise<{ usuarios: Usuario[]; total: number }> {
    const pagina = filtros?.pagina && filtros.pagina > 0 ? filtros.pagina : 1;
    const limite = filtros?.limite && filtros.limite > 0 ? filtros.limite : 10;
    const skip = (pagina - 1) * limite;

    const where: Prisma.UsuarioWhereInput = {
      deletedAt: null,
    };

    if (filtros?.activo !== undefined) {
      where.activo = filtros.activo;
    }

    if (filtros?.rol && Object.values(RolUsuario).includes(filtros.rol as RolUsuario)) {
      where.rol = filtros.rol as RolUsuario;
    }

    if (filtros?.busqueda && filtros.busqueda.trim() !== '') {
      const termino = filtros.busqueda.trim();
      where.OR = [
        { nombres: { contains: termino, mode: 'insensitive' } },
        { apellidos: { contains: termino, mode: 'insensitive' } },
        { correo: { contains: termino, mode: 'insensitive' } },
      ];
    }

    const [registros, total] = await Promise.all([
      this.prisma.usuario.findMany({
        where,
        skip,
        take: limite,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return {
      usuarios: registros.map((r) => this.mapearAEntidad(r)),
      total,
    };
  }

  /**
   * @description Inserta un nuevo registro de usuario en la base de datos.
   */
  async crear(usuario: Usuario): Promise<Usuario> {
    const registro = await this.prisma.usuario.create({
      data: {
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        correo: usuario.correo,
        telefono: usuario.telefono,
        passwordHash: usuario.passwordHash,
        rol: usuario.rol,
        sexo: usuario.sexo,
        fechaNacimiento: usuario.fechaNacimiento,
        direccion: usuario.direccion,
        departamento: usuario.departamento,
        provincia: usuario.provincia,
        activo: usuario.activo,
        ...(usuario.codigoEmpleado ? { codigoEmpleado: usuario.codigoEmpleado } : {}),
        ...(usuario.numeroDocumento ? { numeroDocumento: usuario.numeroDocumento } : {}),
        ...(usuario.especialidad ? { especialidad: usuario.especialidad as any } : {}),
        ...(usuario.cuadrilla ? { cuadrilla: usuario.cuadrilla } : {}),
      } as any,
    });

    return this.mapearAEntidad(registro);
  }

  /**
   * @description Actualiza los datos de un usuario existente.
   */
  async actualizar(usuario: Usuario): Promise<Usuario | null> {
    try {
      const registro = await this.prisma.usuario.update({
        where: { id: usuario.id, deletedAt: null },
        data: {
          nombres: usuario.nombres,
          apellidos: usuario.apellidos,
          correo: usuario.correo,
          telefono: usuario.telefono,
          passwordHash: usuario.passwordHash,
          rol: usuario.rol,
          sexo: usuario.sexo,
          fechaNacimiento: usuario.fechaNacimiento,
          direccion: usuario.direccion,
          departamento: usuario.departamento,
          provincia: usuario.provincia,
          activo: usuario.activo,
          codigoEmpleado: usuario.codigoEmpleado ?? null,
          numeroDocumento: usuario.numeroDocumento ?? null,
          especialidad: (usuario.especialidad as any) ?? null,
          cuadrilla: usuario.cuadrilla ?? null,
        } as any,
      });
      return this.mapearAEntidad(registro);
    } catch {
      return null;
    }
  }

  /**
   * @description Actualiza el estado activo/inactivo de un usuario.
   */
  async actualizarEstado(id: string, activo: boolean): Promise<Usuario | null> {
    try {
      const registro = await this.prisma.usuario.update({
        where: { id, deletedAt: null },
        data: { activo },
      });
      return this.mapearAEntidad(registro);
    } catch {
      return null;
    }
  }

  /**
   * @description Realiza la baja lógica (soft-delete) de un usuario.
   */
  async eliminar(id: string): Promise<boolean> {
    try {
      await this.prisma.usuario.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), activo: false },
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * @description Genera el código correlativo de empleado:
   * [O|A|S|G] + [Año inscripción] + [3 primeros dígitos DNI] + [Correlativo 01..99].
   */
  async generarSiguienteCodigoEmpleado(
    rol: string,
    numeroDocumento?: string | null,
  ): Promise<string> {
    const prefijos: Record<string, string> = {
      OPERADOR: 'O',
      ADMINISTRADOR: 'A',
      SUPERVISOR: 'S',
      AGRONOMO: 'G',
    };
    const letra = prefijos[rol] || 'E';
    const anio = new Date().getFullYear();
    const dniLimpio = (numeroDocumento || '').replace(/\D/g, '');
    const tresDigitosDni = dniLimpio.slice(0, 3).padStart(3, '0');
    const prefijoAnio = `${letra}${anio}`;

    const usuariosConPrefijo = await this.prisma.usuario.findMany({
      where: {
        codigoEmpleado: { startsWith: prefijoAnio },
      },
      select: { codigoEmpleado: true },
    });

    let maxNumero = 0;
    for (const u of usuariosConPrefijo) {
      if (u.codigoEmpleado && u.codigoEmpleado.length >= 10) {
        const correlativoStr = u.codigoEmpleado.slice(-2);
        const num = parseInt(correlativoStr, 10);
        if (!isNaN(num) && num > maxNumero) {
          maxNumero = num;
        }
      }
    }

    const siguiente = maxNumero + 1;
    return `${prefijoAnio}${tresDigitosDni}${String(siguiente).padStart(2, '0')}`;
  }
}

