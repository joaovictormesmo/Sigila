const NOTIFICATION_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** E-mail opcional dos avisos. Vazio significa usar o e-mail da conta. */
export function isNotificationEmail(value: string): boolean {
  const email = value.trim();
  return email.length >= 3 && email.length <= 320 && NOTIFICATION_EMAIL.test(email);
}

export function resolveNoticeRecipient(input: {
  notify: boolean;
  notificationEmail: string | null;
  accountEmail: string | null;
}): string | null {
  if (!input.notify) return null;
  const custom = input.notificationEmail?.trim() ?? "";
  if (custom && isNotificationEmail(custom)) return custom;
  const account = input.accountEmail?.trim() ?? "";
  if (account && isNotificationEmail(account)) return account;
  return null;
}
