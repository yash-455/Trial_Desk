import toast from "react-hot-toast";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";

const toastBase = {
    duration: 3000,
    className: "td-toast",
};

const confirmSwal = Swal.mixin({
    reverseButtons: true,
    buttonsStyling: false,
    customClass: {
        container: "glass-swal-container",
        popup: "glass-swal-popup",
        title: "glass-swal-title",
        htmlContainer: "glass-swal-html",
        actions: "glass-swal-actions",
        confirmButton: "glass-swal-confirm",
        cancelButton: "glass-swal-cancel",
        icon: "glass-swal-icon",
        backdrop: "glass-swal-backdrop",
    },
});

const notify = {
    success(message) {
        toast(message, {
            ...toastBase,
            icon: "✅",
            className: "td-toast td-toast--success"
        });
    },

    danger(message) {
        toast(message, {
            ...toastBase,
            icon: "🗑️",
            className: "td-toast td-toast--danger"
        });
    },

    error(message) {
        toast.error(message, {
            ...toastBase,
            duration: 4200,
            className: "td-toast td-toast--error",
        });
    },

    info(message) {
        toast(message, {
            ...toastBase,
            icon: "ℹ️",
            className: "td-toast td-toast--info",
        });
    },

    warning(message) {
        toast(message, {
            ...toastBase,
            icon: "⚠️",
            duration: 3600,
            className: "td-toast td-toast--warning",
        });
    },

    async confirm({
        title = "Are you sure?",
        text = "This action cannot be undone.",
        confirmText = "Yes, continue",
        cancelText = "Cancel",
        icon = "warning",
    } = {}) {
        const result = await confirmSwal.fire({
            title,
            text,
            icon,
            showCancelButton: true,
            confirmButtonText: confirmText,
            cancelButtonText: cancelText,
        });

        return result.isConfirmed;
    },
};

export default notify;
