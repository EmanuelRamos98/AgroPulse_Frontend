import { useCallback, useEffect, useState } from "react"
import { lotService } from "../api/lotService"
import { rainService } from "../api/rainService"
import { clearLotsCache } from "./useLots";

const DASHBOARD_CACHE_PREFIX = 'agropulse_dashboard_';
const CACHE_TTL_MS = 15 * 60 * 1000;

const readDashboardCache = (lotId) => {
    try {
        const raw = localStorage.getItem(`${DASHBOARD_CACHE_PREFIX}${lotId}`)
        if (!raw) return null
        return JSON.parse(raw)
    } catch (error) {
        return null
    }
}

const writeDashboardCache = (lotId, payload) => {
    try {
        localStorage.setItem(
            `${DASHBOARD_CACHE_PREFIX}${lotId}`,
            JSON.stringify({ ...payload, timestamp: Date.now() })
        );
    } catch {
        return
    }
}

export const removeDashboardCache = (lotId) => {
    if (!lotId) return;
    localStorage.removeItem(`${DASHBOARD_CACHE_PREFIX}${lotId}`);
}

export const clearAllDashboardCache = () => {
    Object.keys(localStorage)
        .filter((key) => key.startsWith(DASHBOARD_CACHE_PREFIX))
        .forEach((key) => localStorage.removeItem(key))
}

const useDashboard = (lotId) => {
    const initialCache = lotId ? readDashboardCache(lotId) : null
    const [dashboard, setDashboard] = useState(() => initialCache?.data || null)
    const [rainSummary, setRainSummary] = useState(() => initialCache?.rainRecords || [])
    const [loading, setLoading] = useState(() => !initialCache)
    const [error, setError] = useState('')
    const [isOfflineData, setIsOfflineData] = useState(false)
    const [lastSyncedAt, setLastSyncedAt] = useState(() => initialCache?.timestamp || null)

    const fetchAll = useCallback(async (forceRefresh = false) => {
        if (!lotId) return

        const cached = readDashboardCache(lotId);
        const isFresh = cached && Date.now() - cached.timestamp < CACHE_TTL_MS;

        if (!forceRefresh && isFresh) {
            setDashboard(cached.data)
            setRainSummary(cached.rainRecords || [])
            setLastSyncedAt(cached.timestamp)
            setIsOfflineData(false)
            setLoading(false)
            return
        }

        if (!cached) setLoading(true)
        setError('')

        try {
            const [dashData, rainsData] = await Promise.all([
                lotService.getDashboard(lotId),
                rainService.getSummary(lotId)
            ])

            const safeRains = Array.isArray(rainsData) ? rainsData : []
            setDashboard(dashData)
            setRainSummary(safeRains)
            setIsOfflineData(false)
            setLastSyncedAt(Date.now())

            writeDashboardCache(lotId, {
                data: dashData,
                rainSummary: safeRains
            })
        } catch (err) {
            const isNotFound = err?.status === 404 || String(err?.message).includes('404');
            if (isNotFound) {
                removeDashboardCache(lotId);
                setDashboard(null);
                setError('Este lote ya no existe o fue eliminado.');
                return;
            }
            if (cached?.data) {
                setDashboard(cached.data);
                setRainRecords(cached.rainRecords || []);
                setLastSyncedAt(cached.timestamp);
                setIsOfflineData(true);
            } else {
                setError(err?.message || 'No se pudo cargar el tablero del lote y no hay datos sin conexión.')
            }
        } finally {
            setLoading(false)
        }
    }, [lotId])

    useEffect(() => {
        fetchAll()
    }, [fetchAll])

    const updateLot = async (payload) => {
        await lotService.update(lotId, { id: Number(lotId), ...payload });
        clearLotsCache();
        await fetchAll(true)
    }

    const addRainRecord = async (recordPayload) => {
        await lotService.create(lotId, recordPayload)
        await fetchAll(true)
    }

    return {
        dashboard,
        loading,
        rainSummary,
        error,
        isOfflineData,
        lastSyncedAt,
        refreshAll: () => fetchAll(true),
        addRainRecord,
        updateLot
    }
}

export default useDashboard