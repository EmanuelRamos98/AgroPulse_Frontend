import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);
const ROBOTO_FONT = "'Roboto', system-ui, -apple-system, sans-serif";
ChartJS.defaults.font.family = ROBOTO_FONT;

const WaterBalanceChart = ({ soil = {}, dailyForecast = [] }) => {
    const checkIsDark = () => {
        if (typeof document === 'undefined') return false;
        const html = document.documentElement;
        const body = document.body;

        return (
            html.getAttribute('data-theme') === 'dark' ||
            html.getAttribute('data-bs-theme') === 'dark' ||
            body.getAttribute('data-theme') === 'dark' ||
            body.getAttribute('data-bs-theme') === 'dark' ||
            html.classList.contains('dark') ||
            body.classList.contains('dark') ||
            localStorage.getItem('agropulse_theme') === 'dark'
        );
    };

    const [isDark, setIsDark] = useState(checkIsDark);
    const chartRef = useRef(null);

    useEffect(() => {
        if (typeof document === 'undefined') return;

        const syncTheme = () => {
            setIsDark(checkIsDark());
        };

        syncTheme();

        const observer = new MutationObserver(syncTheme);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme', 'data-bs-theme', 'class'],
        });
        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['data-theme', 'data-bs-theme', 'class'],
        });

        window.addEventListener('storage', syncTheme);

        return () => {
            observer.disconnect();
            window.removeEventListener('storage', syncTheme);
        };
    }, []);

    const textColor = isDark ? '#FFFFFF' : '#0F172A';
    const gridColor = isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(15, 23, 42, 0.1)';

    useEffect(() => {
        ChartJS.defaults.color = textColor;
        if (typeof document !== 'undefined' && document.fonts) {
            Promise.all([
                document.fonts.load('600 13px Roboto'),
                document.fonts.load('700 13px Roboto'),
            ]).then(() => {
                if (chartRef.current) {
                    chartRef.current.update();
                }
            });
        }
    }, [textColor]);

    const safeForecast = Array.isArray(dailyForecast) ? dailyForecast : [];

    const temp6cm = Number(soil?.currentSoilTemp6cm ?? 0);
    const moisturePct = Number(soil?.currentSoilMoisture ?? 0);
    const isReady = Boolean(soil?.isSoilReadyForSowing);
    const floorStatus = isReady ? 'Condición Óptima' : 'Precaución / No Apto';
    const floorDetail = soil?.soilAdvice || 'Evaluación edáfica superficial (0–6 cm)';

    const chartData = useMemo(() => {
        const labels = safeForecast.map((d) => {
            if (!d?.date) return '';
            const parsed = new Date(`${String(d.date).slice(0, 10)}T12:00:00`);
            if (!Number.isNaN(parsed.getTime())) {
                const daysShort = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
                return `${daysShort[parsed.getDay()]} ${String(parsed.getDate()).padStart(2, '0')}`;
            }
            return String(d.date);
        });

        return {
            labels,
            datasets: [
                {
                    label: 'Lluvia Pronosticada (mm)',
                    data: safeForecast.map((d) => Number(d?.precipitationSum ?? 0)),
                    backgroundColor: isDark ? '#38BDF8' : '#0284C7',
                    borderRadius: 6,
                    barPercentage: 0.75,
                },
                {
                    label: 'Evapotranspiración ET0 (mm)',
                    data: safeForecast.map((d) => Number(d?.evapotranspiration ?? 0)),
                    backgroundColor: isDark ? '#F59E0B' : '#D97706',
                    borderRadius: 6,
                    barPercentage: 0.75,
                },
            ],
        };
    }, [safeForecast, isDark]);

    const chartOptions = useMemo(
        () => ({
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: textColor,
                        font: { family: ROBOTO_FONT, weight: '700', size: 13 },
                    },
                },
                tooltip: {
                    titleFont: { family: ROBOTO_FONT, weight: '700', size: 13 },
                    bodyFont: { family: ROBOTO_FONT, weight: '600', size: 13 },
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.parsed.y).toFixed(1)} mm`,
                    },
                },
            },
            scales: {
                x: {
                    ticks: { color: textColor, font: { family: ROBOTO_FONT, weight: '700', size: 12 } },
                    grid: { display: false },
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Milímetros (mm)',
                        color: textColor,
                        font: { family: ROBOTO_FONT, weight: '700', size: 13 },
                    },
                    ticks: { color: textColor, font: { family: ROBOTO_FONT, weight: '600', size: 12 } },
                    grid: { color: gridColor },
                },
            },
        }),
        [textColor, gridColor]
    );

    return (
        <section className="ap-card" aria-labelledby="soil-heading">
            <div className="block-header">
                <div>
                    <h2 id="soil-heading" className="block-title">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
                            <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                        </svg>
                        Estado de Suelo y Balance Hídrico (5 Días)
                    </h2>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0' }}>
                        Condiciones edáficas actuales y comparación Lluvia Pronosticada vs. Evapotranspiración (ET0).
                    </p>
                </div>

                {typeof soil?.netWaterBalanceMm === 'number' && (
                    <span
                        className={`ap-badge tabular-nums ${soil.netWaterBalanceMm >= 0 ? 'ap-badge-apto' : 'ap-badge-precaucion'
                            }`}
                    >
                        Balance pronosticado 5d:{' '}
                        {soil.netWaterBalanceMm > 0
                            ? `+${soil.netWaterBalanceMm.toFixed(1)}`
                            : soil.netWaterBalanceMm.toFixed(1)}{' '}
                        mm
                    </span>
                )}
            </div>

            {/* 3 Tarjetas KPI */}
            <div className="kpi-grid-3">
                <div className="kpi-card">
                    <span className="kpi-label">🌡️ Temp. Suelo (6 cm)</span>
                    <span className="kpi-value tabular-nums">{temp6cm.toFixed(1)} °C</span>
                    <span className="kpi-sub">Umbral germinación estival: &gt; 14 °C</span>
                </div>

                <div className="kpi-card">
                    <span className="kpi-label">💧 Humedad de Suelo (3–9 cm)</span>
                    <span className="kpi-value tabular-nums">{moisturePct}%</span>
                    <span className="kpi-sub">Humedad volumétrica superficial</span>
                </div>

                <div className="kpi-card">
                    <span className="kpi-label">🚜 Estado del Piso / Suelo</span>
                    <span
                        className="kpi-value"
                        style={{
                            fontSize: '1.3rem',
                            margin: '0.25rem 0',
                            color: isReady ? 'var(--status-apto-text)' : 'var(--status-prec-text)',
                        }}
                    >
                        {floorStatus}
                    </span>
                    <span className="kpi-sub">{floorDetail}</span>
                </div>
            </div>

            {/* Gráfico Chart.js */}
            <div
                style={{
                    background: 'var(--bg-surface-subtle)',
                    border: '1.5px solid var(--border-default)',
                    borderRadius: 'var(--radius-md)',
                    padding: '1rem',
                }}
            >
                <div className="chart-wrapper">
                    {safeForecast.length > 0 && Array.isArray(chartData?.datasets) ? (
                        <Bar data={chartData} options={chartOptions} key={isDark ? 'dark' : 'light'} ref={chartRef} />
                    ) : (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontWeight: 700 }}>
                            Sin datos de pronóstico diario para graficar.
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
};

export default WaterBalanceChart;