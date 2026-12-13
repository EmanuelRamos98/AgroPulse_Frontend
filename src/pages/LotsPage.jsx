import { useState, } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import useLots from '../hooks/useLots';
import LotFormModal from '../components/LotFormModal';
import { useToast } from '../context/ToasContext';

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})


const LotsPage = () => {
    const navigate = useNavigate()
    const { lots, loading, error: errorMsg, createLot, deleteLot } = useLots()
    const toast = useToast()
    const [showModal, setShowModal] = useState(false)


    const handleOpenDashboard = (lot) => {
        const lotId = lot.id;
        if (lotId) {
            navigate(`/lots/${lotId}`);
        }
    }

    const handleDeleteClick = async (e, lot) => {
        e.stopPropagation()
        const lotId = lot.id
        const confirmed = window.confirm(`¿Eliminar el lote "${lot.name}" y todos sus registros pluviométricos?`)
        if (!confirmed) return

        try {
            await deleteLot(lotId)
            toast.info('Lote Eliminado')
        } catch (err) {
            alert(err?.message || 'Error al eliminar el lote.')
        }
    }

    const handleCreateLot = async (payload) => {
        const created = await createLot(payload)
        toast.success('Lote creado correctamente')
        const newId = created?.id ?? created?.fieldLotId
        if (newId) navigate(`/lots/${newId}`)
    }


    return (
        <main className="page-main">
            <div className="ap-container">
                {/* Cabecera */}
                <div className="block-header" style={{ marginBottom: '1.5rem' }}>
                    <div>
                        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>
                            Mis Lotes Productivos
                        </h1>
                        <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>
                            Seleccioná un lote para abrir su tablero agrometeorológico, ventanas de pulverización y libreta de lluvias.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="ap-btn ap-btn-primary"
                        onClick={() => setShowModal(true)}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        Nuevo Lote
                    </button>
                </div>

                {/* Estado de carga / error / grilla */}
                {loading ? (
                    <div className="ap-card" style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
                        <p style={{ fontWeight: 700, color: 'var(--text-secondary)', margin: 0 }}>
                            Cargando lotes y telemetría satelital...
                        </p>
                    </div>
                ) : errorMsg ? (
                    <div className="auth-error-box" role="alert">
                        <span>{errorMsg}</span>
                    </div>
                ) : lots.length === 0 ? (
                    <div className="ap-card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>
                            Todavía no tenés lotes cargados
                        </h2>
                        <p style={{ color: 'var(--text-secondary)', maxWidth: '460px', margin: '0 auto 1.25rem' }}>
                            Registrá tu primer lote marcando su ubicación satelital para obtener pronósticos horarios de deriva y balance hídrico.
                        </p>
                        <button
                            type="button"
                            className="ap-btn ap-btn-primary"
                            onClick={() => setShowModal(true)}
                        >
                            Crear mi primer lote
                        </button>
                    </div>
                ) : (
                    <div className="lots-grid">
                        {lots.map((lot) => {
                            const lotId = lot.id ?? lot.fieldLotId ?? lot.lotId;
                            const lat = Number(lot.latitude ?? 0);
                            const lng = Number(lot.longitude ?? 0);

                            // Alertas
                            const alertsCount = Number(lot.activeAlertsCount ?? 0);
                            const isCritical =
                                String(lot.maxAlertSeverity ?? '').toLowerCase() === 'critical';

                            const alertBadgeClass =
                                alertsCount === 0
                                    ? 'ap-pill-apto'
                                    : isCritical
                                        ? 'ap-pill-danger'
                                        : 'ap-pill-warning';

                            // Estado de pulverización
                            const sprayRaw = String(lot.currentSprayingStatus ?? '').toLowerCase();
                            let sprayLabel = 'Pulverización: Sin datos';
                            let sprayBadgeClass = 'ap-pill-neutral';
                            let sprayIcon = '•';

                            if (sprayRaw === 'apto') {
                                sprayLabel = 'Pulverización: Apto';
                                sprayBadgeClass = 'ap-pill-apto';
                                sprayIcon = '✓';
                            } else if (sprayRaw.includes('precauc')) {
                                sprayLabel = 'Pulverización: Precaución';
                                sprayBadgeClass = 'ap-pill-warning';
                                sprayIcon = '!';
                            } else if (sprayRaw === 'noapto' || sprayRaw.includes('no')) {
                                sprayLabel = 'Pulverización: No Apto';
                                sprayBadgeClass = 'ap-pill-danger';
                                sprayIcon = '⊗';
                            }

                            // Fecha de siembra corta (MM-DD)
                            const sowingShort = lot.sowingDate
                                ? String(lot.sowingDate).slice(5, 10)
                                : '—';

                            return (
                                <article
                                    key={lotId}
                                    className="ap-card lot-card-v2"
                                    onClick={() => handleOpenDashboard(lot)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            handleOpenDashboard(lot);
                                        }
                                    }}
                                    tabIndex={0}
                                    role="button"
                                    aria-label={`Abrir tablero de ${lot.name}`}
                                >
                                    {/* Cabecera */}
                                    <div className="lot-card-v2-top">
                                        <div>
                                            <h2 className="lot-card-v2-title">{lot.name}</h2>
                                            <p className="lot-card-v2-coords tabular-nums">
                                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                                    <circle cx="12" cy="10" r="3" />
                                                </svg>
                                                {lat.toFixed(4)}°, {lng.toFixed(4)}°
                                            </p>
                                        </div>

                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                            <span className="lot-ha-pill tabular-nums">
                                                {Number(lot.hectares ?? 0)} ha
                                            </span>
                                            <button
                                                type="button"
                                                className="lot-delete-icon-btn"
                                                onClick={(e) => handleDeleteClick(e, lot)}
                                                aria-label={`Eliminar lote ${lot.name}`}
                                                title="Eliminar lote"
                                            >
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                                    <polyline points="3 6 5 6 21 6" />
                                                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                                    <path d="M10 11v6" />
                                                    <path d="M14 11v6" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="lot-specs-box">
                                        <div className="lot-spec-item">
                                            <span className="lot-spec-label">CULTIVO</span>
                                            <span className="lot-spec-value">
                                                {lot.cropTypeName || '—'}
                                            </span>
                                        </div>

                                        <div className="lot-spec-item">
                                            <span className="lot-spec-label">ETAPA</span>
                                            <span className="lot-spec-value">
                                                {lot.cropStageName || '—'}
                                            </span>
                                        </div>

                                        <div className="lot-spec-item">
                                            <span className="lot-spec-label">SIEMBRA</span>
                                            <span className="lot-spec-value tabular-nums">
                                                {sowingShort}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="lot-card-v2-footer">
                                        <span className={`ap-status-pill ${sprayBadgeClass}`}>
                                            <span aria-hidden="true">{sprayIcon}</span> {sprayLabel}
                                        </span>

                                        <span className={`ap-status-pill ${alertBadgeClass}`}>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                                                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                                            </svg>
                                            {alertsCount === 0
                                                ? 'Sin Alertas'
                                                : alertsCount === 1
                                                    ? '1 Alerta Activa'
                                                    : `${alertsCount} Alertas Activas`}
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                <LotFormModal
                    isOpen={showModal}
                    onClose={() => setShowModal(false)}
                    onSubmit={handleCreateLot}
                    title="Registrar Nuevo Lote"
                    submitLabel="Guardar"
                />
            </div>
        </main>
    )
}

export default LotsPage