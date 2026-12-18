import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { mensajeDeError } from '../shared/models/api.model';
import { AuthService } from '../shared/services/auth.service';
import { StorageManagerService } from '../shared/services/storage-manager.service';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {

    signinForm = new FormGroup({
        username: new FormControl('', { nonNullable: true, validators: Validators.required }),
        password: new FormControl('', { nonNullable: true, validators: Validators.required }),
    });

    submitted = false;
    ingresando = false;
    readonly anio = new Date().getFullYear();

    constructor(
        private router: Router,
        private auth: AuthService,
        private storage: StorageManagerService,
        private messageService: MessageService,
    ) { }

    ngOnInit(): void {
        if (this.storage.haySesion()) {
            this.router.navigate(['/home']);
        }
    }

    showFieldError(field: 'username' | 'password'): boolean {
        const control = this.signinForm.get(field);
        return !!(control?.hasError('required') && (control.touched || this.submitted));
    }

    signin(): void {
        this.submitted = true;
        if (this.signinForm.invalid) {
            this.signinForm.markAllAsTouched();
            return;
        }

        const { username, password } = this.signinForm.getRawValue();
        this.ingresando = true;

        this.auth.login(username.trim(), password).subscribe({
            next: () => {
                this.ingresando = false;
                this.router.navigate(['/home']);
            },
            error: (err) => {
                this.ingresando = false;
                const detalle = err instanceof HttpErrorResponse && err.status === 401
                    ? 'Usuario o clave incorrectos'
                    : mensajeDeError(err, 'No fue posible iniciar sesión');
                this.messageService.add({ severity: 'error', summary: 'Atención', detail: detalle, life: 4000 });
                this.signinForm.controls.password.reset();
            },
        });
    }
}
