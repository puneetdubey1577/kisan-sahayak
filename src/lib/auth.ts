export interface KisanUserSession {
  phone: string;
  name: string;
  loggedInAt: string;
}

export const AUTH_STORAGE_KEY = "kisan-sahayak-user-v1";

export function getHistoryStorageKey(phone?: string | null): string {
  const clean = phone ? normalizeIndianMobile(phone) : "";
  return clean.length === 10 ? `kisan_history_${clean}` : "kisan_history_guest";
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function isValidIndianMobile(phone: string): boolean {
  return /^[6-9]\d{9}$/.test(phone);
}

export function formatIndianMobile(phone: string): string {
  const clean = normalizeIndianMobile(phone);
  if (clean.length !== 10) return `+91 ${clean}`;
  return `+91 ${clean.slice(0, 5)}-${clean.slice(5)}`;
}

export function getStoredSession(): KisanUserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<KisanUserSession>;
    if (
      typeof parsed?.phone === "string" &&
      parsed.phone.length === 10 &&
      typeof parsed?.name === "string"
    ) {
      return {
        phone: parsed.phone,
        name: parsed.name,
        loggedInAt: parsed.loggedInAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSession(session: KisanUserSession): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage failures
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage failures
  }
}
