/** LogTransmisionResponseDTO: un intento de transmision, exitoso o fallido (RF.OT7.6). */
export interface LogTransmision {
    id: number;
    fechaHora: string;
    codigoEpsm?: string;
    codigoEquipoRnme?: string;
    codigoExamen?: string;
    usuario?: string;
    ipOrigen?: string;
    /** Resultado de la validacion. */
    exito: boolean;
    /** Codigo HTTP devuelto a la EPSM. */
    estadoHttp: number;
    codigoError?: string;
    /** Respuesta emitida a la EPSM. */
    mensaje?: string;
    /** Registro generado, si la transmision fue aceptada. */
    resultadoId?: number;
    hashPayload?: string;
    tamanioPayloadBytes?: number;
    duracionMs?: number;
}

/** LogTransmisionFiltroDTO. */
export interface LogTransmisionFiltro {
    codigoEpsm?: string | null;
    codigoEquipoRnme?: string | null;
    /** 'true' | 'false' | null: el dropdown trabaja con texto. */
    exito?: string | null;
    fechaDesde?: Date | null;
    fechaHasta?: Date | null;
}
