import type { AppointmentStatus, PaymentMethod, PaymentStatus } from "@/lib/constants";
import type { WorkHours } from "@/lib/work-hours";

export type Profile = {
  id: string;
  full_name: string;
  business_name: string;
  slug: string | null;
  profession: string | null;
  phone: string | null;
  booking_enabled: boolean;
  onboarding_completed: boolean;
  lgpd_consent_at: string | null;
  terms_version: string | null;
  timezone: string;
  work_hours: WorkHours;
  booking_min_notice_minutes: number;
  booking_horizon_days: number;
  booking_change_deadline_hours: number;
  cancellation_policy: string;
  booking_important_notes: string;
  notify_booking_email: boolean;
  notification_email: string | null;
  kdf_salt: string | null;
  kdf_iterations: number | null;
  public_key_spki: string | null;
  encrypted_private_key: string | null;
  private_key_iv: string | null;
};

export type ServiceRow = {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number;
  material_cost_cents: number;
  active: boolean;
  is_example: boolean;
  category: string;
  sort_order: number;
  buffer_minutes: number;
  public_slug: string | null;
  exige_anamnese: boolean;
  validade_anamnese_meses: number | null;
  recomenda_teste_contato: boolean;
  dias_retoque: number | null;
};

export type ServiceVariantRow = {
  id: string;
  service_id: string;
  name: string;
  price_cents: number;
  duration_minutes: number;
  sort_order: number;
  active: boolean;
};

export type ServiceAddonRow = {
  id: string;
  service_id: string;
  name: string;
  price_cents: number;
  extra_minutes: number;
  sort_order: number;
  active: boolean;
};

export type AppointmentItemRow = {
  id: string;
  appointment_id: string;
  service_id: string | null;
  variant_id: string | null;
  addon_id: string | null;
  kind: "service" | "addon";
  name: string;
  price_cents: number;
  duration_minutes: number;
  sort_order: number;
};

export type ClientRow = {
  id: string;
  ciphertext: string;
  iv: string;
  is_example: boolean;
  created_at: string;
};

/** Cadastro preenchido pela cliente. Texto legível até a profissional cifrar e apagar. */
export type PendingIntakeRow = {
  id: string;
  name: string;
  phone: string;
  notes: string;
  anamnesis: unknown;
  signature?: unknown;
  created_at: string;
  expires_at: string;
};

export type PhotoRow = {
  id: string;
  storage_path: string;
  iv: string;
  meta_ciphertext: string;
  meta_iv: string;
  created_at: string;
};

export type AppointmentRow = {
  id: string;
  client_id: string | null;
  service_id: string | null;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  price_cents: number;
  material_cost_cents: number;
  contact_scheme: "aes" | "hybrid" | null;
  contact_ciphertext: string | null;
  contact_iv: string | null;
  contact_wrapped_key: string | null;
  notes_ciphertext: string | null;
  notes_iv: string | null;
  is_example: boolean;
  buffer_minutes?: number;
  checked_out_at?: string | null;
};

export type PaymentRow = {
  id: string;
  appointment_id: string | null;
  amount_cents: number;
  method: PaymentMethod | null;
  status: PaymentStatus;
  paid_at: string | null;
  is_example: boolean;
};

export type ProLaboreRow = {
  id: string;
  amount_cents: number;
  transferred_on: string;
  note: string | null;
  is_example: boolean;
};

export type ExpenseRow = {
  id: string;
  description: string;
  category: string;
  amount_cents: number;
  due_on: string;
  paid: boolean;
  paid_on: string | null;
  is_example: boolean;
};

export type GoalRow = {
  id: string;
  month: string;
  label: string;
  target_cents: number;
  is_example: boolean;
};
