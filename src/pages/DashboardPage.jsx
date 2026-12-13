import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SprayingTimeLine from '../components/SprayingTimeLine';
import WaterBalanceChart from '../components/WaterBalanceChart';
import RainLedger from '../components/RainLedger';
import useDashboard from '../hooks/useDashboard';
import LotFormModal from '../components/LotFormModal';

const ALERT_CLASS_BY_SEVERITY = {
    critical: 'danger',
    warning: 'warning',
};

const DashboardPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const {
        dashboard,
        loading,
        error: errorMsg,
        isOfflineData,
        lastSyncedAt,
        updateLot,
        refreshAll
    } = useDashboard(id);

    const [showEditModal, setShowEditModal] = useState(false);

    const lot = dashboard?.lot ?? {};
    const alerts = dashboard?.activeAlerts ?? [];
    const sprayingWindow = dashboard?.sprayingWindow48h ?? [];
    const dailyForecast = dashboard?.dailyForecast ?? [];
    const soil = dashboard?.soilAndWater ?? {};

    const lat = Number(lot.latitude ?? 0);
    const lng = Number(lot.longitude ?? 0);

    const getAlertSeverityClass = (alert) =>
        ALERT_CLASS_BY_SEVERITY[String(alert?.severity ?? '').toLowerCase()] || 'warning';

    return (
        <main className="page-main">
            <div className="ap-container">
                <div className="back-bar ap-dash-topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        className="ap-btn ap-btn-secondary"
                        onClick={() => navigate('/lots')}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                            <line x1="19" y1="12" x2="5" y2="12" />
                            <polyline points="12 19 5 12 12 5" />
                        </svg>
                        Volver a Mis Lotes
                    </button>

                    {!loading && !errorMsg && (
                        <button
                            type="button"
                            className="ap-btn ap-btn-secondary"
                            onClick={() => setShowEditModal(true)}
                            disabled={isOfflineData}
                            title={isOfflineData ? 'No disponible sin conexión a internet' : 'Editar datos o etapa fenológica del lote'}
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            Editar Lote
                        </button>
                    )}
                </div>

                {isOfflineData && lastSyncedAt && (
                    <div role="status" className="ap-offline-banner">
                        📡 Sin conexión a internet — Mostrando datos guardados el{' '}
                        {new Date(lastSyncedAt).toLocaleString('es-AR', {
                            day: '2-digit',
                            month: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit',
                        })}{' '}
                        hs.
                    </div>
                )}

                {loading ? (
                    <div className="ap-card ap-loading-card">
                        <div className="spinner-border text-success mb-2" role="status" aria-hidden="true" />
                        <p className="ap-loading-text">
                            Sincronizando telemetría satelital y ventanas agronómicas...
                        </p>
                    </div>
                ) : errorMsg ? (
                    <div className="auth-error-box" role="alert">
                        <span>{errorMsg}</span>
                    </div>
                ) : (
                    <div className="dashboard-stack">
                        <section className="ap-card" aria-labelledby="dash-lot-title">
                            <div className="lot-hero-header">
                                <div>
                                    <h1 id="dash-lot-title" className="ap-dash-title">
                                        {lot.name || `Lote #${id}`}
                                    </h1>
                                    <div className="lot-hero-badges">
                                        {lot.cropTypeName && (
                                            <span className="ap-badge ap-badge-neutral">
                                                Cultivo: {lot.cropTypeName}
                                            </span>
                                        )}
                                        {lot.cropStageName && (
                                            <span className="ap-badge ap-badge-neutral">
                                                Etapa: {lot.cropStageName}
                                            </span>
                                        )}
                                        {lot.hectares > 0 && (
                                            <span className="ap-badge ap-badge-neutral tabular-nums">
                                                {lot.hectares} hectáreas
                                            </span>
                                        )}
                                        {lot.sowingDate && (
                                            <span className="ap-badge ap-badge-neutral tabular-nums">
                                                Siembra: {String(lot.sowingDate).slice(0, 10)}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <span className="ap-coords-label">UBICACIÓN SATELITAL</span>
                                    <span className="tabular-nums ap-coords-value">
                                        {lat.toFixed(4)}°, {lng.toFixed(4)}°
                                    </span>
                                </div>
                            </div>

                            <div className="alerts-container">
                                {alerts.length === 0 ? (
                                    <div className="alert-banner success">
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className="ap-alert-icon" aria-hidden="true">
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                        <div>
                                            <span className="alert-banner-title">
                                                Condiciones Agrometeorológicas Estables
                                            </span>
                                            <span className="alert-banner-desc">
                                                No se registran alertas críticas de heladas, ráfagas extremas ni estrés hídrico severo para este lote.
                                            </span>
                                        </div>
                                    </div>
                                ) : (
                                    alerts.map((alert, index) => (
                                        <div key={alert.id ?? `${alert.type}-${index}`} className={`alert-banner ${getAlertSeverityClass(alert)}`}>
                                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" className="ap-alert-icon" aria-hidden="true">
                                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                                <line x1="12" y1="9" x2="12" y2="13" />
                                                <line x1="12" y1="17" x2="12.01" y2="17" />
                                            </svg>
                                            <div>
                                                <span className="alert-banner-title">
                                                    {alert.title || alert.type || 'Alerta Agronómica'}
                                                </span>
                                                <span className="alert-banner-desc">
                                                    {alert.message}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>

                        <SprayingTimeLine sprayingWindow={sprayingWindow} />
                        <WaterBalanceChart soil={soil} dailyForecast={dailyForecast} />
                        <RainLedger lotId={id} onRainUpdate={refreshAll} />
                    </div>
                )}

                <LotFormModal
                    isOpen={showEditModal}
                    onClose={() => setShowEditModal(false)}
                    onSubmit={updateLot}
                    initialData={{ ...lot, latitude: lat, longitude: lng }}
                    title="Editar Lote"
                    submitLabel="Guardar Cambios"
                />
            </div>
        </main>
    );
};

export default DashboardPage;