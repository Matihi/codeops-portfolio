export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  const visible = local.slice(0, 3);
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${domain}`;
}
