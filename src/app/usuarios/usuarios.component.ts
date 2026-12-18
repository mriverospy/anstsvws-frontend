import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { AppBreadcrumbService } from '../app.breadcrumb.service';
import { ApiResponse, PageResponse } from '../psicofisico/shared/api-antsv.model';

interface Usuario {
    id?: number;
    username: string;
    nombre: string;
    apellido: string;
    email: string;
    documento: string;
    codigoEpsm: string;
    estado: string;
    roles: string[];
    password?: string;
}

interface Perfil {
    codigo: string;
    descripcion: string;
}

@Component({
    selector: 'app-usuarios',
    templateUrl: './usuarios.component.html',
    styleUrls: ['./usuarios.component.scss'],
})
export class UsuariosComponent implements OnInit {
    usuarios: Usuario[] = [];
    perfiles: Perfil[] = [];
    formulario: Usuario | null = null;
    pagina = 0;
    ultima = true;
    mensaje = '';
    error = '';
    guardando = false;
    mostrarFormulario = false;
    mostrarPerfiles = false;
    mostrarConfirmacion = false;
    usuarioPerfiles: Usuario | null = null;
    usuarioACambiarEstado: Usuario | null = null;
    perfilesSeleccionados: string[] = [];
    errorDialogo = '';

    private readonly url = '/antsv/api/v1/usuarios';

    constructor(
        private http: HttpClient,
        private breadcrumb: AppBreadcrumbService,
    ) { }

    ngOnInit(): void {
        this.breadcrumb.setItems([
            { label: 'Administración' },
            { label: 'Usuarios', routerLink: ['/usuarios'] },
        ]);
        this.cargar();
        this.http.get<ApiResponse<Perfil[]>>(this.url + '/roles').subscribe({
            next: respuesta => this.perfiles = respuesta.datos,
            error: error => this.mostrarError(error),
        });
    }

    cargar(): void {
        this.http.get<ApiResponse<PageResponse<Usuario>>>(this.url, {
            params: { pagina: this.pagina, tamanio: 20 },
        }).subscribe({
            next: respuesta => {
                this.usuarios = respuesta.datos.contenido;
                this.ultima = respuesta.datos.ultima;
            },
            error: error => this.mostrarError(error),
        });
    }

    cambiarPagina(cambio: number): void {
        this.pagina += cambio;
        this.cargar();
    }

    nuevo(): void {
        this.error = '';
        this.mensaje = '';
        this.formulario = {
            username: '', nombre: '', apellido: '', email: '', documento: '',
            codigoEpsm: '', estado: 'ACTIVO', roles: [], password: '',
        };
        this.errorDialogo = '';
        this.mostrarFormulario = true;
    }

    editar(usuario: Usuario): void {
        this.error = '';
        this.mensaje = '';
        this.formulario = { ...usuario, roles: [...usuario.roles], password: '' };
        this.errorDialogo = '';
        this.mostrarFormulario = true;
    }

    alternarPerfil(codigo: string, elegido: boolean): void {
        this.perfilesSeleccionados = elegido
            ? [...this.perfilesSeleccionados, codigo]
            : this.perfilesSeleccionados.filter(rol => rol !== codigo);
    }

    abrirPerfiles(usuario: Usuario | null = null): void {
        this.usuarioPerfiles = usuario;
        this.perfilesSeleccionados = [...(usuario || this.formulario)?.roles || []];
        this.errorDialogo = '';
        this.mostrarPerfiles = true;
    }

    guardarPerfiles(): void {
        if (!this.perfilesSeleccionados.length) {
            this.errorDialogo = 'Seleccione al menos un perfil.';
            return;
        }
        if (!this.usuarioPerfiles) {
            if (this.formulario) this.formulario.roles = [...this.perfilesSeleccionados];
            this.mostrarPerfiles = false;
            return;
        }
        const datos = { ...this.usuarioPerfiles, roles: this.perfilesSeleccionados };
        delete datos.password;
        this.guardando = true;
        this.errorDialogo = '';
        this.http.put<ApiResponse<Usuario>>(this.url + '/' + datos.id, datos).subscribe({
            next: respuesta => {
                this.guardando = false;
                this.mostrarPerfiles = false;
                this.mensaje = respuesta.mensaje || 'Perfiles actualizados';
                this.cargar();
            },
            error: error => {
                this.guardando = false;
                this.errorDialogo = error?.error?.mensaje || 'No se pudieron guardar los perfiles.';
            },
        });
    }

    guardar(valido: boolean): void {
        if (!this.formulario) return;
        if (!valido || !this.formulario.roles.length) {
            this.errorDialogo = 'Complete los campos obligatorios y seleccione al menos un perfil.';
            return;
        }

        const datos = { ...this.formulario };
        if (!datos.password) delete datos.password;
        this.guardando = true;
        this.error = '';
        const pedido = datos.id
            ? this.http.put<ApiResponse<Usuario>>(this.url + '/' + datos.id, datos)
            : this.http.post<ApiResponse<Usuario>>(this.url, datos);
        pedido.subscribe({
            next: respuesta => {
                this.guardando = false;
                this.formulario = null;
                this.mostrarFormulario = false;
                this.mensaje = respuesta.mensaje || 'Usuario guardado';
                this.cargar();
            },
            error: error => {
                this.guardando = false;
                this.errorDialogo = error?.error?.mensaje || 'No se pudo guardar el usuario.';
            },
        });
    }

    confirmarCambioEstado(usuario: Usuario): void {
        this.usuarioACambiarEstado = usuario;
        this.errorDialogo = '';
        this.mostrarConfirmacion = true;
    }

    cambiarEstado(): void {
        if (!this.usuarioACambiarEstado) return;
        const usuario = this.usuarioACambiarEstado;
        const activar = usuario.estado === 'INACTIVO';
        const datos = { ...usuario, estado: 'ACTIVO' };
        delete datos.password;
        this.guardando = true;
        this.errorDialogo = '';
        const solicitud = activar
            ? this.http.put<ApiResponse<unknown>>(this.url + '/' + usuario.id, datos)
            : this.http.delete<ApiResponse<unknown>>(this.url + '/' + usuario.id);
        solicitud.subscribe({
            next: respuesta => {
                this.guardando = false;
                this.mostrarConfirmacion = false;
                this.mensaje = activar ? 'Usuario activado' : 'Usuario desactivado';
                this.error = '';
                this.cargar();
            },
            error: error => {
                this.guardando = false;
                this.errorDialogo = error?.error?.mensaje || 'No se pudo cambiar el estado del usuario.';
            },
        });
    }

    private mostrarError(error: any): void {
        this.error = error?.error?.mensaje || 'No se pudo completar la operación.';
    }
}
