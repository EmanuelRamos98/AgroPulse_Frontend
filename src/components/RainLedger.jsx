import { useCallback, useEffect, useState } from "react"
import { rainService } from "../api/rainService"
import { useToast } from "../context/ToasContext";

const INITIAL_FORM = () => ({
    recordDate: new Date().toISOString().split('T')[0],
    millimeters: '',
    notes: '',
});

const RainLedger = ({ lotId, onRainUpdate }) => {
    const toast = useToast()
    const [loading, setLoading] = useState(true)
    const [errorMsg, setErrorMsg] = useState('')

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [modalError, setModalError] = useState('')
    const [deletingId, setDeletingId] = useState(null)

    const [summary, setSummary] = useState({
        last7DaysMm: 0,
        last30DaysMm: 0,
        campaignTotalMm: 0,
        records: [],
    })

    const [formData, setFormData] = useState(INITIAL_FORM)

    const fetchRainSummary = useCallback(async () => {
        if (!lotId) return
        setLoading(true)
        setErrorMsg('')
        try {
            const data = await rainService.getSummary(lotId)
            if (data) {
                setSummary({
                    last7DaysMm: Number(data.last7DaysMm ?? 0),
                    last30DaysMm: Number(data.last30DaysMm ?? 0),
                    campaignTotalMm: Number(data.campaignTotalMm ?? 0),
                    records: Array.isArray(data.records) ? data.records : [],
                })
            }
        } catch (err) {
            setErrorMsg(err?.message || 'No se pudo cargar la libreta pluviométrica.')
        } finally {
            setLoading(false)
        }
    }, [lotId])

    useEffect(() => {
        fetchRainSummary()
    }, [fetchRainSummary])

    const handleAddManual = async (e) => {
        e.preventDefault()
        setModalError('')

        const mm = parseFloat(formData.millimeters)
        if (!formData.recordDate) {
            setModalError('Seleccioná la fecha del evento.')
            return
        }
        if (Number.isNaN(mm) || mm < 0) {
            setModalError('Ingresá una cantidad válida mayor a 0 mm.')
            return
        }

        setSubmitting(true)
        try {
            await rainService.addManual(lotId, {
                recordDate: formData.recordDate,
                millimeters: mm,
                notes: formData.notes.trim() || null,
            })

            setFormData(INITIAL_FORM)
            setIsModalOpen(false)
            toast.success(`Lluvia registrada (${mm.toFixed(1)} mm).`)
            await fetchRainSummary()
            await onRainUpdate?.()
        } catch (err) {
            const msg = err?.message || 'Error al guardar el registro manual.';
            setModalError(msg);
            toast.error(msg);
        } finally {
            setSubmitting(false)
        }
    }

    const handleDeleteRecord = async (recordId) => {
        setDeletingId(recordId)
        setErrorMsg('')
        try {
            await rainService.deleteRecord(lotId, recordId)
            setSummary((prev) => ({
                ...prev,
                records: prev.records.filter((r) => r.id !== recordId),
            }))
            toast.info('Registro de lluvia eliminado.')
            await fetchRainSummary()
            await onRainUpdate?.()
        } catch (err) {
            const msg = err?.message || 'Error al guardar el registro manual.';
            setModalError(msg);
            toast.error(msg);
        } finally {
            setDeletingId(null)
        }
    }

    const isManualRecord = (rec) => {
        if (rec.source === 2 || rec.source === 'Manual') return true
        const label = String(rec.sourceName || '').toLowerCase()
        return label.includes('manual') || label.includes('pluviómetro') || label.includes('pluviometro')
    }

    return (
        <section className="ap-card" aria-labelledby="rain-heading">
            <div className="rain-actions-bar">
                <div>
                    <h2 id="rain-heading" className="block-title">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                            <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
                            <path d="M16 14v6" />
                            <path d="M8 14v6" />
                            <path d="M12 16v6" />
                        </svg>
                        Libreta del Pluviómetro
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                        Acumulado pluviométrico de campaña (medición física a campo con prioridad sobre estimación satelital).
                    </p>
                </div>

                <button
                    type="button"
                    className="ap-btn ap-btn-primary ap-btn-lg"
                    onClick={() => {
                        setModalError('');
                        setIsModalOpen(true);
                    }}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <line x1="12" y1="5" x2="12" y2="19" />
                        <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Registrar lluvia manual
                </button>
            </div>

            {errorMsg && (
                <div className="auth-error-box" role="alert">
                    <span>{errorMsg}</span>
                </div>
            )}

            {/* 3 Tarjetas Resumen */}
            <div className="kpi-grid-3">
                <div className="kpi-card">
                    <span className="kpi-label">Últimos 7 días</span>
                    <span className="kpi-value tabular-nums">{summary.last7DaysMm.toFixed(1)} mm</span>
                    <span className="kpi-sub">Aporte semanal reciente</span>
                </div>

                <div className="kpi-card">
                    <span className="kpi-label">Últimos 30 días</span>
                    <span className="kpi-value tabular-nums">{summary.last30DaysMm.toFixed(1)} mm</span>
                    <span className="kpi-sub">Balance mensual del cultivo</span>
                </div>

                <div className="kpi-card">
                    <span className="kpi-label">Total Campaña</span>
                    <span className="kpi-value tabular-nums" style={{ color: 'var(--brand-primary)' }}>
                        {summary.campaignTotalMm.toFixed(1)} mm
                    </span>
                    <span className="kpi-sub">{summary.records.length} eventos registrados</span>
                </div>
            </div>

            {/* Tabla Histórica */}
            <div className="ap-table-responsive">
                <table className="rain-table">
                    <thead>
                        <tr>
                            <th>Fecha</th>
                            <th>Milímetros</th>
                            <th>Origen del Dato</th>
                            <th>Notas a Campo</th>
                            <th style={{ textAlign: 'right' }}>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                                    Cargando historial pluviométrico...
                                </td>
                            </tr>
                        ) : summary.records.length === 0 ? (
                            <tr>
                                <td colSpan={5} style={{ textAlign: 'center', padding: '1.5rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                                    No hay lluvias registradas todavía para este lote.
                                </td>
                            </tr>
                        ) : (
                            summary.records.map((rec) => {
                                const manual = isManualRecord(rec);
                                return (
                                    <tr key={rec.id}>
                                        <td className="tabular-nums" style={{ fontWeight: 700 }}>
                                            {String(rec.recordDate).slice(0, 10)}
                                        </td>
                                        <td className="tabular-nums" style={{ fontWeight: 800, fontSize: '1rem' }}>
                                            {Number(rec.millimeters).toFixed(1)} mm
                                        </td>
                                        <td>
                                            {manual ? (
                                                <span className="ap-badge ap-badge-apto">
                                                    {rec.sourceName || 'Pluviómetro (Manual)'}
                                                </span>
                                            ) : (
                                                <span className="ap-badge ap-badge-neutral">
                                                    {rec.sourceName || 'Satelital (Open-Meteo)'}
                                                </span>
                                            )}
                                        </td>
                                        <td style={{ color: 'var(--text-secondary)' }}>{rec.notes || '—'}</td>
                                        <td style={{ textAlign: 'right' }}>
                                            {manual ? (
                                                <button
                                                    type="button"
                                                    className="ap-btn ap-btn-danger-ghost"
                                                    disabled={deletingId === rec.id}
                                                    onClick={() => handleDeleteRecord(rec.id)}
                                                    aria-label={`Eliminar registro manual del ${rec.recordDate}`}
                                                >
                                                    {deletingId === rec.id ? 'Eliminando...' : 'Eliminar'}
                                                </button>
                                            ) : (
                                                <span
                                                    style={{ fontSize: '0.78rem', color: 'var(--text-muted)', cursor: 'help' }}
                                                    title="Dato satelital de respaldo. Para corregirlo, registrá una medición manual para esa misma fecha."
                                                >
                                                    Automático
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {/* Modal: Registrar Lluvia Manual */}
            {isModalOpen && (
                <div
                    className="ap-modal-backdrop"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="modal-rain-title"
                    onClick={(e) => {
                        if (e.target === e.currentTarget && !submitting) setIsModalOpen(false);
                    }}
                >
                    <div className="ap-modal-dialog" style={{ maxWidth: '440px' }}>
                        <div className="ap-modal-header">
                            <h3 id="modal-rain-title" className="ap-modal-title">
                                Registrar Lluvia Manual
                            </h3>
                            <button
                                type="button"
                                className="ap-btn ap-btn-ghost"
                                onClick={() => setIsModalOpen(false)}
                                disabled={submitting}
                                aria-label="Cerrar modal"
                            >
                                ✕
                            </button>
                        </div>

                        {modalError && (
                            <div className="auth-error-box" role="alert">
                                <span>{modalError}</span>
                            </div>
                        )}

                        <form onSubmit={handleAddManual}>
                            <div className="ap-form-group">
                                <label className="ap-form-label" htmlFor="rain-date">
                                    Fecha del evento *
                                </label>
                                <input
                                    className="ap-form-control"
                                    type="date"
                                    id="rain-date"
                                    value={formData.recordDate}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, recordDate: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </div>

                            <div className="ap-form-group">
                                <label className="ap-form-label" htmlFor="rain-mm">
                                    Milímetros acumulados (mm) *
                                </label>
                                <input
                                    className="ap-form-control tabular-nums"
                                    type="number"
                                    id="rain-mm"
                                    step="0.5"
                                    min="0"
                                    max="500"
                                    placeholder="Ej. 24.5 (o 0 si no llovió en el lote)"
                                    value={formData.millimeters}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, millimeters: e.target.value }))}
                                    required
                                    disabled={submitting}
                                />
                            </div>

                            <div className="ap-form-group">
                                <label className="ap-form-label" htmlFor="rain-notes">
                                    Notas opcionales
                                </label>
                                <input
                                    className="ap-form-control"
                                    type="text"
                                    id="rain-notes"
                                    placeholder="Ej. Chaparrón nocturno en pluviómetro casco"
                                    value={formData.notes}
                                    onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
                                    disabled={submitting}
                                />
                            </div>

                            <div className="ap-modal-footer">
                                <button
                                    type="button"
                                    className="ap-btn ap-btn-secondary"
                                    onClick={() => setIsModalOpen(false)}
                                    disabled={submitting}
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="ap-btn ap-btn-primary" disabled={submitting}>
                                    {submitting ? 'Guardando...' : 'Guardar Registro'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    )
}

export default RainLedger