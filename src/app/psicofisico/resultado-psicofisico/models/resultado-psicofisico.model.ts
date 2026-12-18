/** AdjuntoDisponibleDTO: metadatos, nunca el binario. */
export interface AdjuntoDisponible {
    tipo: string;
    tipoDescripcion?: string;
    nombreArchivo: string;
    tipoMime: string;
    tamanioBytes?: number;
    hashSha256?: string;
    firmadoElectronicamente?: boolean;
    urlDescarga?: string;
}

/** ResultadoPsicofisicoResponseDTO. */
export interface ResultadoPsicofisico {
    id: number;

    // Examen y equipo
    codigoExamen: string;
    codigoEpsm: string;
    codigoEquipoRnme: string;
    numeroSerieEquipo?: string;
    resolucionNumero?: string;
    resolucionAnio?: number;
    fechaHoraExamen: string;
    codigoCategoriaLicencia?: string;

    // Evaluado
    evaluadoTipoDocumento?: string;
    evaluadoNroDocumento: string;
    evaluadoNombreCompleto: string;
    evaluadoSexo?: string;
    evaluadoFechaNacimiento?: string;
    evaluadoNacionalidad?: string;

    // Ubicacion
    /**
     * Los nombres los resuelve el backend contra el catalogo geografico. No vienen
     * cuando el codigo no esta en el catalogo (p. ej. distritos aun no cargados):
     * en ese caso la pantalla muestra el codigo.
     */
    codigoDepartamento?: string;
    nombreDepartamento?: string;
    codigoDistrito?: string;
    nombreDistrito?: string;
    codigoDepartamentoEquipo?: string;
    nombreDepartamentoEquipo?: string;
    codigoDistritoEquipo?: string;
    nombreDistritoEquipo?: string;
    codigoEmpresaEvaluadora?: string;
    referenciaUbicacionEmpresa?: string;
    latitud?: number;
    longitud?: number;

    // Resultado
    resultadoFinal: string;
    resultadoDescripcion?: string;
    restricciones?: string;
    observaciones?: string;

    /**
     * Tests que componen la evaluacion (ResultadoTestEnum en el backend).
     * Vision y audicion son `nullable = false` en la entidad; el resto puede no venir
     * segun la categoria de licencia o el equipo utilizado.
     * Los nombres coinciden con `CampoTest` en shared/psicofisico.catalogos.ts.
     */
    testVision: string;
    testAudicion: string;
    testBimotricidad?: string;
    testReaccionSimple?: string;
    testReaccionesMultiples?: string;
    testAnticipacion?: string;
    testPunteoLahy?: string;
    testResistenciaMonotonia?: string;

    // Profesionales
    evaluadorNroDocumento?: string;
    evaluadorNombreCompleto?: string;
    medicoNombreCompleto?: string;
    medicoRegistroProfesional?: string;

    // Recepcion
    urlDocumento?: string;
    estadoProcesamiento?: string;
    estadoDescripcion?: string;
    motivoRechazo?: string;
    fechaHoraRecepcion?: string;
    ipOrigen?: string;
    hashPayload?: string;
    tienePdf?: boolean;
    adjuntos?: AdjuntoDisponible[];

    // Auditoria
    fechaCreacion?: string;
    usuarioCreacion?: string;
    fechaModificacion?: string;
    usuarioModificacion?: string;
}

/** ResultadoPsicofisicoFiltroDTO. */
export interface ResultadoPsicofisicoFiltro {
    evaluadoNroDocumento?: string | null;
    evaluadoNombre?: string | null;
    codigoExamen?: string | null;
    codigoEpsm?: string | null;
    codigoEquipoRnme?: string | null;
    resultadoFinal?: string | null;
    estadoProcesamiento?: string | null;
    codigoCategoriaLicencia?: string | null;
    codigoDepartamento?: string | null;
    codigoDistrito?: string | null;
    fechaDesde?: Date | null;
    fechaHasta?: Date | null;

    /**
     * Filtros por test. Descomentar recien cuando existan en
     * ResultadoPsicofisicoFiltroDTO + la Specification del backend: hoy Spring
     * ignora los query params que no estan en el DTO, asi que la pantalla
     * mostraria resultados sin filtrar.
     */
    // testVision?: string | null;
    // testAudicion?: string | null;
    // testBimotricidad?: string | null;
    // testReaccionSimple?: string | null;
    // testReaccionesMultiples?: string | null;
    // testAnticipacion?: string | null;
    // testPunteoLahy?: string | null;
    // testResistenciaMonotonia?: string | null;
}
