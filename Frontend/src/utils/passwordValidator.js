export function validatePassword(password) {
    if (!password) {
        return "Password is required.";
    }
    if (password.length < 6) {
        return "Password must be at least 6 characters.";
    }
    if (!/[A-Z]/.test(password)) {
        return "Password must contain at least one uppercase letter.";
    }
    if (!/[a-z]/.test(password)) {
        return "Password must contain at least one lowercase letter.";
    }
    if (!/\d/.test(password)) {
        return "Password must contain at least one number.";
    }

    if (!/[^A-Za-z0-9\s]/.test(password)) {
        return "Password must contain at least one special character.";
    }
    if (/\s/.test(password)) {
        return "Password must not contain any spaces.";
    }
    return null; // Valid
}
