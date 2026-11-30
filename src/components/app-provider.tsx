"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { unlockVault, VaultError, type UnlockedVault } from "@/lib/crypto/vault";
import { createClient } from "@/lib/supabase/client";
import { SUPABASE_SETUP_MESSAGE } from "@/lib/supabase/env";
import { humanizeError } from "@/lib/errors";
import type { Profile } from "@/lib/types";
import { parseWorkHours } from "@/lib/work-hours";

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
  vault: VaultState;
  refresh: () => Promise<void>;
  unlock: (passphrase: string) => Promise<void>;
  lock: () => void;
  rememberUnlock: (keys: UnlockedVault) => void;
  replaceProfile: (profile: Profile) => void;
  signOut: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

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
    setVault((current) => {
      if (current.status === "unlocked") return current;
      return profileHasVault(next) ? { status: "locked" } : { status: "missing" };
    });
    setReady(true);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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
    router.push("/");
  }, [router]);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      configError,
      userId,
      email,
      profile,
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
