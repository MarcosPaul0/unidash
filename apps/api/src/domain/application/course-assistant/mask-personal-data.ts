const MASK = '[dado removido]';

/** Esconde do modelo e-mails e números longos (matrícula, CPF, telefone). */
export function maskPersonalData(text: string) {
  return text.replace(/\S+@\S+/g, MASK).replace(/\d{6,}/g, MASK);
}
