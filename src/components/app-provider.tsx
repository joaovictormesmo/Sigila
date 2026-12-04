"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { unlockVault, VaultError, type UnlockedVault } from "@/lib/crypto/vault";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";
import { humanizeError } from "@/lib/errors";
import type { Profile } from "@/lib/types";
import {
  coerceChangeDeadline,
  coerceHorizon,
  coerceNotice,
  DEFAULT_CANCELLATION_POLICY,
  DEFAULT_CLIENT_NOTES,
} from "@/lib/booking/policy";
import { parseWorkHours } from "@/lib/work-hours";
import { TRIAL_DAYS, type PlanId } from "@/lib/plans/config";
import { resolveAccess, type AccessSnapshot, type SubscriptionSnapshot } from "@/lib/plans/access";

export type VaultState =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "locked" }
  | ({ status: "unlocked" } & UnlockedVault);

type AppContextValue = {
  ready: boolean;
  configError: string | null;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  subscription: SubscriptionSnapshot | null;
  access: AccessSnapshot;
  vault: VaultState;
  refresh: () => Promise<void>;
  unlock: (passphrase: string) => Promise<void>;
  lock: () => void;
  rememberUnlock: (keys: UnlockedVault) => void;
  replaceProfile: (profile: Profile) => void;
  signOut: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function lockedUntilKnown(now: Date): AccessSnapshot {
  // Sem linha de assinatura, não liberar o Pro. O teste só vale com trial_ends_at no banco.
  return resolveAccess({ plan: "gratis", status: "gratis", trialEndsAt: null }, now);
}

function parseSubscription(row: Record<string, unknown> | null): SubscriptionSnapshot | null {
  if (!row) return null;
  const plan = String(row.plan ?? "gratis");
  const status = String(row.status ?? "gratis");
  const safePlan: PlanId = plan === "pro" || plan === "studio" ? plan : "gratis";
  const safeStatus = status === "trial" || status === "ativo" ? status : "gratis";
  return {
    plan: safePlan,
    status: safeStatus,
    trialEndsAt: row.trial_ends_at ? String(row.trial_ends_at) : null,
  };
}

function parseProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    full_name: String(row.full_name ?? ""),
    business_name: String(row.business_name ?? ""),
    slug: row.slug ? String(row.slug) : null,
    profession: row.profession ? String(row.profession) : null,
    phone: row.phone ? String(row.phone) : null,
    booking_enabled: Boolean(row.booking_enabled),
    onboarding_completed: Boolean(row.onboarding_completed),
    lgpd_consent_at: row.lgpd_consent_at ? String(row.lgpd_consent_at) : null,
    terms_version: row.terms_version ? String(row.terms_version) : null,
    timezone: String(row.timezone ?? "America/Sao_Paulo"),
    work_hours: parseWorkHours(row.work_hours),
    booking_min_notice_minutes: coerceNotice(row.booking_min_notice_minutes),
    booking_horizon_days: coerceHorizon(row.booking_horizon_days),
    booking_change_deadline_hours: coerceChangeDeadline(row.booking_change_deadline_hours),
    cancellation_policy:
      typeof row.cancellation_policy === "string" ? row.cancellation_policy : DEFAULT_CANCELLATION_POLICY,
    booking_important_notes:
      typeof row.booking_important_notes === "string" ? row.booking_important_notes : DEFAULT_CLIENT_NOTES,
    notify_booking_email: row.notify_booking_email === false ? false : true,
    notification_email:
      typeof row.notification_email === "string" && row.notification_email.trim()
        ? row.notification_email.trim()
        : null,
    kdf_salt: row.kdf_salt ? String(row.kdf_salt) : null,
    kdf_iterations: typeof row.kdf_iterations === "number" ? row.kdf_iterations : null,
    public_key_spki: row.public_key_spki ? String(row.public_key_spki) : null,
    encrypted_private_key: row.encrypted_private_key ? String(row.encrypted_private_key) : null,
    private_key_iv: row.private_key_iv ? String(row.private_key_iv) : null,
  };
}

export function profileHasVault(profile: Profile | null): boolean {
  return Boolean(
    profile?.kdf_salt &&
      profile.kdf_iterations &&
      profile.public_key_spki &&
      profile.encrypted_private_key &&
      profile.private_key_iv,
  );
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionSnapshot | null>(null);
  const [vault, setVault] = useState<VaultState>({ status: "loading" });

  const refresh = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) {
      setConfigError(SUPABASE_SETUP_MESSAGE);
      setReady(true);
      return;
    }
    setConfigError(null);
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
    setUserId(null);
    setEmail(null);
    setProfile(null);
    setSubscription(null);
    setVault({ status: "locked" });
      setReady(true);
      return;
    }
    setUserId(userData.user.id);
    setEmail(userData.user.email ?? null);
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userData.user.id)
      .maybeSingle();
    if (error) {
      setConfigError(humanizeError(error));
      setReady(true);
      return;
    }
    const next = data ? parseProfile(data as Record<string, unknown>) : null;
    setProfile(next);
    const subscribed = await supabase.rpc("ensure_my_subscription", { p_trial_days: TRIAL_DAYS });
    const raw = Array.isArray(subscribed.data) ? subscribed.data[0] : subscribed.data;
    setSubscription(subscribed.error ? null : parseSubscription((raw ?? null) as Record<string, unknown> | null));
    setVault((current) => {
      if (current.status === "unlocked") return current;
      return profileHasVault(next) ? { status: "locked" } : { status: "missing" };
    });
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (vault.status !== "unlocked") return;
    const idleMs = 15 * 60 * 1000;
    let timer = window.setTimeout(() => setVault(profileHasVault(profile) ? { status: "locked" } : { status: "missing" }), idleMs);
    const bump = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setVault(profileHasVault(profile) ? { status: "locked" } : { status: "missing" }), idleMs);
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    for (const event of events) window.addEventListener(event, bump, { passive: true });
    return () => {
      window.clearTimeout(timer);
      for (const event of events) window.removeEventListener(event, bump);
    };
  }, [vault.status, profile]);

  const unlock = useCallback(
    async (passphrase: string) => {
      if (!profileHasVault(profile) || !profile) {
        throw new VaultError("O cofre ainda não foi criado.");
      }
      const keys = await unlockVault(passphrase, {
        kdf: "PBKDF2-SHA-256",
        saltB64: profile.kdf_salt!,
        iterations: profile.kdf_iterations!,
        publicKeySpkiB64: profile.public_key_spki!,
        encryptedPrivateKeyB64: profile.encrypted_private_key!,
        privateKeyIvB64: profile.private_key_iv!,
      });
      setVault({ status: "unlocked", ...keys });
    },
    [profile],
  );

  const lock = useCallback(() => {
    setVault(profileHasVault(profile) ? { status: "locked" } : { status: "missing" });
  }, [profile]);

  const rememberUnlock = useCallback((keys: UnlockedVault) => {
    setVault({ status: "unlocked", ...keys });
  }, []);

  const replaceProfile = useCallback((next: Profile) => {
    setProfile(next);
  }, []);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    setVault({ status: "locked" });
    await supabase?.auth.signOut();
    setUserId(null);
    setProfile(null);
    setSubscription(null);
    router.push("/");
  }, [router]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      configError,
      userId,
      email,
      profile,
      subscription,
      access: subscription ? resolveAccess(subscription, new Date()) : lockedUntilKnown(new Date()),
      vault,
      refresh,
      unlock,
      lock,
      rememberUnlock,
      replaceProfile,
      signOut,
    }),
    [
      ready,
      configError,
      userId,
      email,
      profile,
      subscription,
      vault,
      refresh,
      unlock,
      lock,
      rememberUnlock,
      replaceProfile,
      signOut,
    ],
  );

  return <AppContext value={value}>{children}</AppContext>;
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp precisa ficar dentro de AppProvider.");
  return value;
}

export function useOptionalApp() {
  return useContext(AppContext);
}
