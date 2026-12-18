import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { ToolbarModule } from 'primeng/toolbar';
import { TooltipModule } from 'primeng/tooltip';
import { LogTransmisionListComponent } from './log-transmision/log-transmision-list/log-transmision-list.component';
import { ResultadoPsicofisicoDetalleComponent } from './resultado-psicofisico/resultado-psicofisico-detalle/resultado-psicofisico-detalle.component';
import { ResultadoPsicofisicoListComponent } from './resultado-psicofisico/resultado-psicofisico-list/resultado-psicofisico-list.component';
import { PsfBytesPipe, PsfEtiquetaPipe, PsfSeveridadPipe, PsfVacioPipe } from './shared/psicofisico.pipes';

/**
 * Consultas del modulo de aptitud psicofisica (RF.OT7).
 * Se importa en AppModule; las rutas se agregan como hijas de AppMainComponent
 * (ver psicofisico.routes.ts) para conservar el layout del template.
 */
@NgModule({
    declarations: [
        LogTransmisionListComponent,
        ResultadoPsicofisicoListComponent,
        ResultadoPsicofisicoDetalleComponent,
        PsfEtiquetaPipe,
        PsfSeveridadPipe,
        PsfVacioPipe,
        PsfBytesPipe,
    ],
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        ButtonModule,
        CalendarModule,
        DialogModule,
        DropdownModule,
        InputTextModule,
        MessageModule,
        SkeletonModule,
        TableModule,
        TagModule,
        ToastModule,
        ToolbarModule,
        TooltipModule,
    ],
    exports: [
        LogTransmisionListComponent,
        ResultadoPsicofisicoListComponent,
        ResultadoPsicofisicoDetalleComponent,
    ],
})
export class PsicofisicoModule { }
