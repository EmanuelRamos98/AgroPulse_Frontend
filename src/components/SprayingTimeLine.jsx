import { useState } from "react"


const SprayingTimeLine = ({ sprayingWindow = [] }) => {
    const [filter, setFilter] = useState('all')

    const normalizeStatus = (rawStatus) => {
        const val = String(rawStatus ?? '').toLowerCase()
        if (val.includes('no') || val === 2 || val === 'noapto') {
            return { key: 'noapto', label: 'No apto' }
        }
        if (val.includes('prec') || val === 1 || val === 'precaucion') {
            return { key: 'precaucion', label: 'Precaucion' }
        }
        return { key: 'apto', label: 'Apto' }
    }

    const formatHourInfo = (item) => {
        const rawTime = item.timestamp || item.time || item.dateTime || item.hour
        if (!rawTime) return { day: item.day || 'Hoy', time: '--:--' }

        const parsed = new Date(rawTime)
        if (!Number.isNaN(parsed.getTime())) {
            const daysShort = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
            const day = daysShort[parsed.getDay()]
            const hh = String(parsed.getHours()).padStart(2, '0')
            const mm = String(parsed.getMinutes()).padStart(2, '0')

            return { day, time: `${hh}:${mm}` }
        }

        return {
            day: item.day || '',
            time: String(rawTime).slice(0, 5)
        }
    }

    const processedHours = sprayingWindow.map((item, idx) => {
        const { key, label } = normalizeStatus(item.status ?? item.condition ?? item.rating)
        const { day, time } = formatHourInfo(item)
        const deltaT = Number(item.deltaT ?? 0)
        const temp = item.temperature ?? item.temp ?? 0
        const humidity = item.relativeHumidity ?? item.humidity ?? 0
        const wind = item.windSpeed ?? item.wind ?? 0
        const gusts = item.windGusts ?? item.gusts ?? wind
        const rainProb = item.precipitationProbability ?? item.rainProb ?? 0

        return {
            id: item.timestamp || idx,
            day,
            time,
            temp,
            humidity,
            wind,
            gusts,
            rainProb,
            deltaT,
            statusKey: key,
            statusLabel: label,
        }
    })

    const visibleItems = filter === 'apto'
        ? processedHours.filter((h) => h.statusKey === 'apto')
        : processedHours

    const renderBadge = (statusKey, label) => {
        if (statusKey === 'apto') {
            return (
                <span className="ap-badge ap-badge-apto">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                    </svg>
                    {label}
                </span>
            )
        }
        if (statusKey === 'precaucion') {
            return (
                <span className="ap-badge ap-badge-precaucion">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" aria-hidden="true">
                        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                        <line x1="12" y1="9" x2="12" y2="13" />
                        <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                    {label}
                </span>
            )
        }
        return (
            <span className="ap-badge ap-badge-noapto">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
                {label}
            </span>
        )
    }
    return (
        <section className="ap-card" aria-labelledby="spraying-heading">
            <div className="block-header">
                <div>
                    <h2 id="spraying-heading" className="block-title">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                            <path d="M12 2v4" />
                            <path d="m16.2 7.8 2.9-2.9" />
                            <path d="M18 12h4" />
                            <path d="m16.2 16.2 2.9 2.9" />
                            <path d="M12 18v4" />
                            <path d="m4.9 19.1 2.9-2.9" />
                            <path d="M2 12h4" />
                            <path d="m4.9 4.9 2.9 2.9" />
                        </svg>
                        Semáforo de Pulverización (Próximas 48 hs)
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                        Evaluación horaria por viento, ráfagas, humedad relativa y Delta T (zona óptima: 2°C – 8°C).
                    </p>
                </div>

                <div className="filter-pills" role="group" aria-label="Filtrar ventanas de pulverización">
                    <button
                        type="button"
                        className={`filter-pill ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        Todas las horas
                    </button>
                    <button
                        type="button"
                        className={`filter-pill ${filter === 'apto' ? 'active' : ''}`}
                        onClick={() => setFilter('apto')}
                    >
                        Solo ventanas Aptas
                    </button>
                </div>
            </div>

            {visibleItems.length === 0 ? (
                <p style={{ padding: '1rem', fontWeight: 700, color: 'var(--text-muted)', margin: 0 }}>
                    {processedHours.length === 0
                        ? 'Sin datos horarios de pulverización disponibles.'
                        : 'No hay ventanas horarias 100% Aptas en las próximas 48 hs según los umbrales actuales.'}
                </p>
            ) : (
                <div
                    className="timeline-scroll"
                    tabIndex={0}
                    aria-label="Línea de tiempo horaria de pulverización"
                >
                    {visibleItems.map((h) => {
                        const pct = Math.min(98, Math.max(2, (h.deltaT / 14) * 100));
                        return (
                            <div key={h.id} className={`hour-card status-${h.statusKey}`}>
                                <div className="hour-card-top">
                                    <div>
                                        <div className="hour-day">{h.day}</div>
                                        <div className="hour-time tabular-nums">{h.time}</div>
                                    </div>
                                    {renderBadge(h.statusKey, h.statusLabel)}
                                </div>

                                <div className="hour-metrics tabular-nums">
                                    <div className="metric-cell">
                                        <span className="metric-lbl">Temp</span>
                                        <span className="metric-val">{Number(h.temp).toFixed(1)} °C</span>
                                    </div>
                                    <div className="metric-cell">
                                        <span className="metric-lbl">Humedad</span>
                                        <span className="metric-val">{Math.round(h.humidity)}%</span>
                                    </div>
                                    <div className="metric-cell">
                                        <span className="metric-lbl">Viento / Ráf.</span>
                                        <span className="metric-val">
                                            {Math.round(h.wind)}/{Math.round(h.gusts)} km/h
                                        </span>
                                    </div>
                                    <div className="metric-cell">
                                        <span className="metric-lbl">Prob. Lluvia</span>
                                        <span className="metric-val">{Math.round(h.rainProb)}%</span>
                                    </div>
                                </div>

                                <div className="deltat-box">
                                    <div className="deltat-header tabular-nums">
                                        <span>Delta T</span>
                                        <span>{h.deltaT.toFixed(1)} °C</span>
                                    </div>
                                    <div className="deltat-track" title="Zona óptima: 2°C a 8°C">
                                        <div className="deltat-optimal-zone"></div>
                                        <div className="deltat-marker" style={{ left: `${pct}%` }}></div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}



export default SprayingTimeLine