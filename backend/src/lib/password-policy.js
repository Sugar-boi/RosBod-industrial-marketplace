const passwordPolicyMessage =
    "Password must be at least 8 characters and include an uppercase letter, a number, and a special character.";

const isPasswordPolicyMet = (password) =>
    typeof password === "string" &&
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password);

module.exports = {
    isPasswordPolicyMet,
    passwordPolicyMessage,
};
