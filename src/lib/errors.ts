/** Traduz erros do Supabase e do navegador para uma frase que a pessoa entende. */
export function humanizeError(error: unknown): string {
  const raw =
    error && typeof error === "object" && "message" in error
      ? String((error as { message: unknown }).message)
      : error instanceof Error
        ? error.message
        : "Algo deu errado.";

  const known: Array<[RegExp, string]> = [
    [/invalid login credentials/i, "E-mail ou senha não conferem."],
    [/email not confirmed/i, "Confirme o e-mail antes de entrar. Olhe a caixa de entrada."],
    [/user already registered/i, "Já existe uma conta com este e-mail."],
    [/horario_ocupado/i, "Esse horário acabou de ser ocupado. Escolha outro."],
    [/horario_invalido/i, "Esse horário está fora do expediente."],
    [/servico_invalido/i, "Esse serviço não está mais disponível."],
    [/profissional_indisponivel/i, "Este link de agendamento não está disponível."],
    [/contato_invalido/i, "Não foi possível guardar o contato. Tente de novo."],
    [/duplicate key|already exists/i, "Esse registro entra em conflito com outro. Tente um link diferente."],
    [/failed to fetch|networkerror|load failed/i, "Sem conexão com o Supabase. Confira a internet e o .env.local."],
    [/supabase não configurado/i, raw],
  ];

  for (const [pattern, message] of known) {
    if (pattern.test(raw)) return message;
  }
  return raw;
}
