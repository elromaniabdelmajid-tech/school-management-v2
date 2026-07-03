export const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const isValidPhone = (phone) => {
  return /^\+?[\d\s-]{8,}$/.test(phone);
};

export const isValidPassword = (password) => {
  return password.length >= 8;
};