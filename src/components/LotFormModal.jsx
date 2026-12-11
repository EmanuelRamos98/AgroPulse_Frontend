import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet'

const CROP_OPTIONS = [
    { value: 0, label: 'Barbecho' },
    { value: 1, label: 'Soja' },
    { value: 2, label: 'Maíz' },
    { value: 3, label: 'Trigo' },
    { value: 4, label: 'Girasol' },
    { value: 5, label: 'Cebada' },
];

const STAGE_OPTIONS = [
    { value: 0, label: 'Pre-Siembra' },
    { value: 1, label: 'Siembra' },
    { value: 2, label: 'Vegetativo' },
    { value: 3, label: 'Floración Crítica' },
    { value: 4, label: 'Llenado de Grano' },
    { value: 5, label: 'Cosecha' },
];

const LocationMarker = ({ position, onChange }) => {
    const map = useMap()

    useEffect(() => {
        if (position && !Number.isNaN(position[0] && !Number.isNaN(position[1]))) {
            map.setView(position, map.getZoom())
        }
    }, [position, map])

    useMapEvents({
        click(e) {
            onChange(
                Number(e.latlng.lat.toFixed(6)),
                Number(e.latlng.lng.toFixed(6))
            )
        }
    })

    return position ? <Marker position={position} /> : null
}

const LotFormModal = ({ isOpen, onClose, onSubmit, initialData = null, title = 'Registrar Nuevo Lote', submitLabel = 'Guardar' }) => {
    const [saving, setSaving] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [form, setForm] = useState({
        name: '',
        hectares: '',
        cropType: 1,
        cropStage: 1,
        sowingDate: new Date().toISOString().slice(0, 10),
        latitude: -36.6167,
        longitude: -64.2833,
    })

    useEffect(() => {
        if (!isOpen) return
        setErrorMsg('')
        if (initialData) {
            setForm({
                name: initialData.name || '',
                hectares: initialData.hectares ?? '',
                cropType: Number(initialData.cropType ?? 1),
                cropStage: Number(initialData.cropStage ?? 1),
                sowingDate: initialData.sowingDate
                    ? String(initialData.sowingDate).slice(0, 10)
                    : '',
                latitude: Number(initialData.latitude ?? -36.6167),
                longitude: Number(initialData.longitude ?? -64.2833),
            })
        } else {
            setForm({
                name: '',
                hectares: '',
                cropType: 1,
                cropStage: 1,
                sowingDate: new Date().toISOString().slice(0, 10),
                latitude: -36.6167,
                longitude: -64.2833,
            })
        }
    }, [isOpen, initialData])

    if (!isOpen) return null

    const handleSubmit = async (e) => {
        e.preventDefault()
        setErrorMsg('')

        if (!form.name.trim()) {
            return setErrorMsg('El nombre del lote es obligatorio.')
        }
        if (Number(form.hectares) <= 0) {
            return setErrorMsg('La superficie debe ser mayor a 0 hectáreas.')
        }

        setSaving(true)
        try {
            await onSubmit({
                name: form.name.trim(),
                hectares: Number(form.hectares),
                cropType: Number(form.cropType),
                cropStage: Number(form.cropStage),
                sowingDate: form.sowingDate || null,
                latitude: Number(form.latitude),
                longitude: Number(form.longitude),
            })
        } catch (err) {
            setErrorMsg(err?.message || 'No se pudo guardar el lote.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="ap-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="lot-modal-title">
            <div className="ap-lot-modal">
                {/* Cabecera fija */}
                <div className="ap-modal-header">
                    <h2 id="lot-modal-title" className="ap-modal-title">
                        {title}
                    </h2>
                    <button
                        type="button"
                        className="ap-btn ap-btn-secondary"
                        onClick={onClose}
                        aria-label="Cerrar ventana"
                    >
                        ✕
                    </button>
                </div>

                {/* Cuerpo con scroll */}
                <div className="ap-lot-modal-body">
                    {errorMsg && (
                        <div className="auth-error-box" role="alert" style={{ marginBottom: '1rem' }}>
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    <form id="lot-form" onSubmit={handleSubmit} className="ap-form-grid">
                        <div className="ap-form-row-2">
                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-name">Nombre del Lote *</label>
                                <input
                                    id="lot-modal-name"
                                    type="text"
                                    className="ap-input"
                                    placeholder="Ej: Lote Norte - El Caldén"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    required
                                />
                            </div>

                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-hectares">Superficie (ha) *</label>
                                <input
                                    id="lot-modal-hectares"
                                    type="number"
                                    step="0.01"
                                    min="0.1"
                                    className="ap-input tabular-nums"
                                    placeholder="Ej: 120"
                                    value={form.hectares}
                                    onChange={(e) => setForm({ ...form, hectares: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        <div className="ap-form-row-3">
                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-crop">Cultivo</label>
                                <select
                                    id="lot-modal-crop"
                                    className="ap-input"
                                    value={form.cropType}
                                    onChange={(e) => setForm({ ...form, cropType: Number(e.target.value) })}
                                >
                                    {CROP_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-stage">Etapa Fenológica</label>
                                <select
                                    id="lot-modal-stage"
                                    className="ap-input"
                                    value={form.cropStage}
                                    onChange={(e) => setForm({ ...form, cropStage: Number(e.target.value) })}
                                >
                                    {STAGE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-sowing">Fecha de Siembra</label>
                                <input
                                    id="lot-modal-sowing"
                                    type="date"
                                    className="ap-input"
                                    value={form.sowingDate}
                                    onChange={(e) => setForm({ ...form, sowingDate: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="ap-field">
                            <span className="ap-label">
                                Ubicación Satelital (hacé clic en el mapa o ajustá coordenadas)
                            </span>
                            <div className="ap-lot-modal-map">
                                <MapContainer
                                    center={[form.latitude, form.longitude]}
                                    zoom={11}
                                    style={{ height: '100%', width: '100%' }}
                                >
                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />
                                    <LocationMarker
                                        position={[form.latitude, form.longitude]}
                                        onChange={(latitude, longitude) =>
                                            setForm((prev) => ({ ...prev, latitude, longitude }))
                                        }
                                    />
                                </MapContainer>
                            </div>
                        </div>

                        <div className="ap-form-row-2">
                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-lat">Latitud</label>
                                <input
                                    id="lot-modal-lat"
                                    type="number"
                                    step="0.000001"
                                    className="ap-input tabular-nums"
                                    value={form.latitude}
                                    onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })}
                                    required
                                />
                            </div>
                            <div className="ap-field">
                                <label className="ap-label" htmlFor="lot-modal-lng">Longitud</label>
                                <input
                                    id="lot-modal-lng"
                                    type="number"
                                    step="0.000001"
                                    className="ap-input tabular-nums"
                                    value={form.longitude}
                                    onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })}
                                    required
                                />
                            </div>
                        </div>
                    </form>
                </div>

                {/* Pie fijo */}
                <div className="ap-lot-modal-footer">
                    <button
                        type="button"
                        className="ap-btn ap-btn-secondary"
                        onClick={onClose}
                        disabled={saving}
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        form="lot-form"
                        className="ap-btn ap-btn-primary"
                        disabled={saving}
                    >
                        {saving ? 'Guardando...' : submitLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}

export default LotFormModal