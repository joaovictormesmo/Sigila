import type { PaymentMethod } from "@/lib/constants";

/**
 * Ponto único para cobrar.
 *
 * Hoje só o gateway "manual" faz alguma coisa: a profissional confirma que
 * o Pix, o cartão ou o dinheiro já entrou, ou marca fiado.
 *
 * Asaas e Mercado Pago estão desenhados, mas charge() não chama a internet.
 * Quando for integrar, troque o miolo dessas funções e mantenha o formato
 * de ChargeInput / ChargeResult — a tela de recebimentos não precisa mudar.
 */

export type ChargeInput = {
  amountCents: number;
  description: string;
  method: PaymentMethod;
  externalReference: string;
  customerName?: string;
};

export type ChargeResult = {
  gateway: "manual" | "asaas" | "mercadopago";
  status: "pago" | "pendente" | "nao_configurado";
  gatewayRef: string | null;
  message: string;
};

export interface PaymentGateway {
  readonly id: ChargeResult["gateway"];
  readonly displayName: string;
  isConfigured(): boolean;
  charge(input: ChargeInput): Promise<ChargeResult>;
}

export function manualCharge(input: ChargeInput): ChargeResult {
  if (input.amountCents < 0) {
    return {
      gateway: "manual",
      status: "nao_configurado",
      gatewayRef: null,
      message: "Valor inválido.",
    };
  }
  if (input.method === "fiado") {
    return {
      gateway: "manual",
      status: "pendente",
      gatewayRef: `manual:${input.externalReference}`,
      message: "Fiado registrado. O valor entra em contas a receber, não na receita.",
    };
  }
  return {
    gateway: "manual",
    status: "pago",
    gatewayRef: `manual:${input.externalReference}`,
    message: "Pagamento confirmado por você, sem gateway.",
  };
}

export class ManualPaymentGateway implements PaymentGateway {
  readonly id = "manual" as const;
  readonly displayName = "Confirmação manual";

  isConfigured(): boolean {
    return true;
  }

  async charge(input: ChargeInput): Promise<ChargeResult> {
    return manualCharge(input);
  }
}

/**
 * Não faz HTTP. Mesmo com a chave preenchida, o MVP recusa a cobrança
 * para ninguém achar que o Pix automático já funciona.
 */
export type SubscriptionCheckoutInput = {
  planId: "pro" | "studio";
  billing: "mensal" | "anual";
  amountCents: number;
};

/** Checkout de assinatura. Não chama Asaas nem Mercado Pago nesta versão. */
export function subscriptionCheckout(input: SubscriptionCheckoutInput): ChargeResult {
  const period = input.billing === "anual" ? "ano" : "mês";
  return {
    gateway: "asaas",
    status: "nao_configurado",
    gatewayRef: null,
    message: `Checkout de ${input.planId} (${period}, ${input.amountCents} centavos) ainda não cobra. O ponto de encaixe é subscriptionCheckout() em src/lib/payments/gateway.ts.`,
  };
}

export function unavailableGatewayCharge(
  gateway: "asaas" | "mercadopago",
  configured: boolean,
): ChargeResult {
  const name = gateway === "asaas" ? "Asaas" : "Mercado Pago";
  return {
    gateway,
    status: "nao_configurado",
    gatewayRef: null,
    message: configured
      ? `A chave do ${name} está no ambiente, mas esta versão ainda não chama a API. O encaixe é charge() em src/lib/payments/gateway.ts.`
      : `O ${name} não está configurado. Quando for integrar, preencha a variável de ambiente e implemente charge().`,
  };
}

export class AsaasGateway implements PaymentGateway {
  readonly id = "asaas" as const;
  readonly displayName = "Asaas";

  constructor(private readonly apiKey: string | undefined) {}

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async charge(): Promise<ChargeResult> {
    return unavailableGatewayCharge(this.id, this.isConfigured());
  }
}

export class MercadoPagoGateway implements PaymentGateway {
  readonly id = "mercadopago" as const;
  readonly displayName = "Mercado Pago";

  constructor(private readonly accessToken: string | undefined) {}

  isConfigured(): boolean {
    return Boolean(this.accessToken);
  }

  async charge(): Promise<ChargeResult> {
    return unavailableGatewayCharge(this.id, this.isConfigured());
  }
}
