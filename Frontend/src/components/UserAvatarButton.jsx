import { useNavigate } from "react-router-dom";
import "../css/user-avatar-button.css";

function getInitials(value) {
    if (!value) return "U";

    return String(value)
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
}

export default function UserAvatarButton({ session, className = "", ...props }) {
    const navigate = useNavigate();
    const initials = getInitials(session?.name || session?.email || session?.firm || "U");

    return (
        <button
            type="button"
            className={`user-avatar-trigger ${className}`.trim()}
            onClick={() => navigate("/profile")}
            aria-label="Open user profile"
            title="Open user profile"
            {...props}
        >
            <span className="user-avatar-trigger__text">{initials}</span>
        </button>
    );
}