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

/** El número de factura elegido manualmente ya está usado. */
export class InvoiceNumberTakenError extends Error {
  /** @param {number} invoiceNumber */
  constructor(invoiceNumber) {
    super(`La factura #${invoiceNumber} ya existe`);
    this.name = 'InvoiceNumberTakenError';
    this.status = 409;
    this.publicMessage = `Ya existe una factura con el número #${invoiceNumber}. Elija otro.`;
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
