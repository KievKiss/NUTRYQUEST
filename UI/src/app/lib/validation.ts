const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,72}$/;

export function validateEmail(value: string) {
  const normalized = value.trim();

  if (!normalized) {
    return 'Informe um e-mail.';
  }

  if (!emailPattern.test(normalized)) {
    return 'Digite um e-mail valido.';
  }

  return null;
}

export function validatePassword(value: string) {
  if (!value) {
    return 'Informe uma senha.';
  }

  if (!strongPasswordPattern.test(value)) {
    return 'Use pelo menos 8 caracteres com maiuscula, minuscula, numero e simbolo.';
  }

  return null;
}
