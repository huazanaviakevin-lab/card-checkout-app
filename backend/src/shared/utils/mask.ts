/** ana.gomez@example.com → an*******@example.com */
export const maskEmail = (email: string): string => {
  const [user, domain] = email.split('@');
  const visible = user.slice(0, 2);
  const hidden = '*'.repeat(Math.max(user.length - visible.length, 1));
  return `${visible}${hidden}@${domain}`;
};

/** 3001234567 → ******4567 */
export const maskPhone = (phone: string): string =>
  `${'*'.repeat(Math.max(phone.length - 4, 0))}${phone.slice(-4)}`;
