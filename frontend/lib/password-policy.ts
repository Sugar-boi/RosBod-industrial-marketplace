export function getPasswordRequirements(password: string) {
  return {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
  };
}

export function isPasswordPolicyMet(password: string) {
  return Object.values(getPasswordRequirements(password)).every(Boolean);
}
