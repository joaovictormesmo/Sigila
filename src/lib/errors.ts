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
    [/fora_da_janela/i, "Esse horário está fora da janela de reserva."],
    [/prazo_encerrado/i, "O prazo para remarcar ou cancelar por aqui já passou. Fale com a profissional no WhatsApp."],
    [/reserva_indisponivel/i, "Não encontrei essa reserva. Confira o link."],
    [/servico_invalido/i, "Esse serviço não está mais disponível."],
    [/profissional_indisponivel/i, "Este link de agendamento não está disponível."],
    [/contato_invalido/i, "Não foi possível guardar o contato. Tente de novo."],
    [/reserva_pelo_whatsapp/i, "Para agendar, fale com o estúdio pelo WhatsApp."],
    [/ja_recebido/i, "Este atendimento já foi recebido. O caixa não foi lançado de novo."],
    [/checkout_invalido/i, "Confira o valor, o desconto e a forma de pagamento."],
    [/status_invalido/i, "Esse horário não pode mudar agora."],
    [/atendimento_invalido/i, "Atendimento não encontrado."],
    [/assinatura_invalida/i, "A assinatura precisa do nome completo e de um traço no quadro."],
    [/consentimento_obrigatorio/i, "Marque a ciência e o aviso de privacidade para enviar."],
    [/cadastro_invalido/i, "Confira o nome e o WhatsApp. O cadastro não foi enviado."],
    [/estudio_indisponivel/i, "Este link de ficha não está disponível."],
    [/muitos_cadastros/i, "A fila de cadastros deste estúdio está cheia. Avise a profissional."],
    [/duplicate key|already exists/i, "Esse registro entra em conflito com outro. Tente um link diferente."],
    [/failed to fetch|networkerror|load failed/i, "Sem conexão com o Supabase. Confira a internet e o .env.local."],
    [/supabase não configurado/i, raw],
  ];

  for (const [pattern, message] of known) {
    if (pattern.test(raw)) return message;
  }
  return raw;
}
