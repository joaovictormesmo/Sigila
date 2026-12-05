/** Palavra que a profissional digita em Ajustes antes de apagar a conta. */
export const DELETION_PHRASE = "EXCLUIR";

/** Home pública depois que o login some. A query só confirma; não carrega dado. */
export const ACCOUNT_DELETED_HREF = "/?conta=apagada";

/**
 * Aceita maiúsculas, minúsculas, acento e espaço nas pontas.
 * " excluir ", "Excluir" e "EXCLUÍR" confirmam. "APAGAR" não.
 */
export function isDeletionConfirmed(input: string): boolean {
  const phrase = input
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .replace(/^\s+|\s+$/gu, "")
    .toUpperCase();
  return phrase === DELETION_PHRASE;
}

export function isAccountDeletedQuery(value: string | string[] | undefined): boolean {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.trim() === "apagada";
}
