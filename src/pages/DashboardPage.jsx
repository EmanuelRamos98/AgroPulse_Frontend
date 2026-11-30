import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { lotService } from '../api/lotService';
import SprayingTimeLine from '../components/SprayingTimeLine';
import WaterBalanceChart from '../components/WaterBalanceChart';
import RainLedger from '../components/RainLedger';
import useDashboard from '../hooks/useDashboard';

const DashboardPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const {
        dashboard,
        loading,
        error: errorMsg,
        isOfflineData,
        lastSyncedAt,
    } = useDashboard(id);


    const lot = dashboard?.lot || dashboard || {};
    const alerts = dashboard?.activeAlerts || dashboard?.alerts || [];
    const sprayingWindow = dashboard?.sprayingWindow48h || dashboard?.sprayingWindow || [];
    const dailyForecast = dashboard?.dailyForecast || dashboard?.forecast || [];
    const soil = dashboard?.soil || dashboard?.soilStatus || dashboard?.soilAndWater || dashboard || {};

    const lat = Number(lot.latitude ?? lot.lat ?? 0);
    const lng = Number(lot.longitude ?? lot.lng ?? 0);

    const getAlertSeverityClass = (alert) => {
        const sev = String(alert.severity ?? alert.level ?? alert.type ?? '').toLowerCase();
        if (sev.includes('danger') || sev.includes('high') || sev.includes('crit') || sev === '2') {
            return 'danger';
        }
        return 'warning';
    };

    return (
        <main className="page-main">
            <div className="ap-container">
                <div className="back-bar">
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
                </div>

                {isOfflineData && lastSyncedAt && (
                    <div
                        role="status"
                        style={{
                            background: 'rgba(245, 158, 11, 0.15)',
                            border: '1.5px solid #F59E0B',
                            borderRadius: 'var(--radius-md)',
                            padding: '0.65rem 1rem',
                            marginBottom: '1rem',
                            fontWeight: 700,
                            fontSize: '0.9rem',
                        }}
                    >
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
                    <div className="ap-card" style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
                        <div className="spinner-border text-success mb-2" role="status" aria-hidden="true"></div>
                        <p style={{ fontWeight: 700, color: 'var(--text-secondary)', margin: 0 }}>
                            Sincronizando telemetría satelital y ventanas agronómicas...
                        </p>
                    </div>
                ) : errorMsg ? (
                    <div className="auth-error-box" role="alert">
                        <span>{errorMsg}</span>
                    </div>
                ) : (
                    <div className="dashboard-stack">
                        {/* BLOQUE 1: Cabecera y Alertas Activas */}
                        <section className="ap-card" aria-labelledby="dash-lot-title">
                            <div className="lot-hero-header">
                                <div>
                                    <h1 id="dash-lot-title" style={{ fontSize: '1.65rem', fontWeight: 800, margin: 0 }}>
                                        {lot.name || lot.lotName || `Lote #${id}`}
                                    </h1>
                                    <div className="lot-hero-badges">
                                        {(lot.cropTypeName || lot.crop) && (
                                            <span className="ap-badge ap-badge-neutral">
                                                Cultivo: {lot.cropTypeName || lot.crop}
                                            </span>
                                        )}
                                        {(lot.cropStageName || lot.stage) && (
                                            <span className="ap-badge ap-badge-neutral">
                                                Etapa: {lot.cropStageName || lot.stage}
                                            </span>
                                        )}
                                        {lot.hectares && (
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
                                    <span
                                        style={{
                                            fontSize: '0.8rem',
                                            fontWeight: 700,
                                            color: 'var(--text-muted)',
                                            display: 'block',
                                        }}
                                    >
                                        UBICACIÓN SATELITAL
                                    </span>
                                    <span className="tabular-nums" style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                                        {lat.toFixed(4)}°, {lng.toFixed(4)}°
                                    </span>
                                </div>
                            </div>

                            {/* Banners de Alertas Activas */}
                            <div className="alerts-container">
                                {alerts.length === 0 ? (
                                    <div className="alert-banner success">
                                        <svg
                                            width="22"
                                            height="22"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.6"
                                            style={{ flexShrink: 0, marginTop: '2px' }}
                                            aria-hidden="true"
                                        >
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
                                        <div key={alert.id || index} className={`alert-banner ${getAlertSeverityClass(alert)}`}>
                                            <svg
                                                width="22"
                                                height="22"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2.6"
                                                style={{ flexShrink: 0, marginTop: '2px' }}
                                                aria-hidden="true"
                                            >
                                                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                                <line x1="12" y1="9" x2="12" y2="13" />
                                                <line x1="12" y1="17" x2="12.01" y2="17" />
                                            </svg>
                                            <div>
                                                <span className="alert-banner-title">
                                                    {alert.title || alert.type || 'Alerta Agronómica'}
                                                </span>
                                                <span className="alert-banner-desc">
                                                    {alert.description || alert.message || alert.desc}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>

                        <SprayingTimeLine sprayingWindow={sprayingWindow} />

                        <WaterBalanceChart soil={soil} dailyForecast={dailyForecast} />

                        <RainLedger lotId={id} />
                    </div>
                )}
            </div>
        </main>
    );
}

export default DashboardPage