import { createContext, useCallback, useContext, useState } from "react"

const ToasContext = createContext(null)
const ICONS = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
}

const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([])

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
    }, [])

    const showToast = useCallback(
        (message, type = 'info', duration = 3500) => {
            const id = `${Date.now()}-${Math.random().toString(36).slice(2.7)}`
            setToasts((prev) => [...prev, { id, message, type }])

            if (duration > 0) {
                setTimeout(() => removeToast(id), duration)
            }
        }, [removeToast]
    )

    const toast = {
        success: (msg, duration) => showToast(msg, 'success', duration),
        error: (msg, duration) => showToast(msg, 'error', duration ?? 4500),
        warning: (msg, duration) => showToast(msg, 'warning', duration ?? 4000),
        info: (msg, duration) => showToast(msg, 'info', duration)
    }

    return (
        <ToasContext.Provider value={toast}>
            {children}
            {/* Toasts */}
            <div className="ap-toast-container" role="region" aria-live="polite" aria-label="Notificaciones">
                {toasts.map((t) => (
                    <div key={t.id} className={`ap-toast ap-toast-${t.type}`} role="status">
                        <span className="ap-toast-icon" aria-hidden="true">
                            {ICONS[t.type] || ICONS.info}
                        </span>
                        <span className="ap-toast-msg">{t.message}</span>
                        <button
                            type="button"
                            className="ap-toast-close"
                            onClick={() => removeToast(t.id)}
                            aria-label="Cerrar notificación"
                        >
                            ✕
                        </button>
                    </div>
                ))}
            </div>
        </ToasContext.Provider>
    )
}

export const useToast = () => {
    const context = useContext(ToasContext)
    if (!context) {
        throw new Error('useToast debe usarse dentro de un ToastProvider')
    }
    return context
}

export default ToastProvider