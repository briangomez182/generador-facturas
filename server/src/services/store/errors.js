/** Error de datos corruptos en el almacenamiento (archivo o Redis). */
export class StoreCorruptedError extends Error {
  /** @param {string} message @param {'file'|'redis'} [driver] */
  constructor(message, driver = 'file') {
    super(message);
    this.name = 'StoreCorruptedError';
    this.status = 500;
    this.publicMessage =
      driver === 'redis'
        ? 'Los datos de facturas en Redis están dañados. Revíselos manualmente; no se sobrescribieron.'
        : 'El archivo invoices.json está dañado. Revíselo manualmente; no se sobrescribió para proteger los datos.';
  }
}

/** Conflicto de concurrencia persistente al confirmar una factura. */
export class StoreConflictError extends Error {
  constructor() {
    super('Conflicto de concurrencia al guardar la factura');
    this.name = 'StoreConflictError';
    this.status = 409;
    this.publicMessage = 'No se pudo reservar el número de factura por concurrencia. Intente nuevamente.';
  }
}
