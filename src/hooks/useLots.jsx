import { useCallback, useEffect, useState } from 'react'
import { lotService } from '../api/lotService'
import { removeDashboardCache } from './useDashboard'

let cachedLots = null
let lastFetchTime = 0
const CACHE_TTL_MS = 5 * 60 * 1000

export function clearLotsCache() {
    cachedLots = null;
    lastFetchTime = 0;
}

const useLots = () => {
    const [lots, setLots] = useState(() => cachedLots || [])
    const [loading, setLoading] = useState(() => cachedLots === null)
    const [error, setError] = useState('')

    const fetchLots = useCallback(async (forceRefresh = false) => {
        const isCacheFresh = cachedLots !== null && Date.now() - lastFetchTime < CACHE_TTL_MS
        if (!forceRefresh && isCacheFresh) {
            setLots(cachedLots)
            setLoading(false)
            return
        }

        if (cachedLots === null) setLoading(true)
        setError('')

        try {
            const data = await lotService.getAll();
            const list = Array.isArray(data) ? data : [];
            cachedLots = list;
            lastFetchTime = Date.now();
            setLots(list);
        } catch (err) {
            setError(err.message || 'No se pudieron cargar tus lotes.')
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => { fetchLots() }, [fetchLots])

    const createLot = async (payload) => {
        const created = await lotService.create(payload)
        await fetchLots(true)
        return created
    };

    const deleteLot = async (lotId) => {
        await lotService.delete(lotId);
        removeDashboardCache(lotId)
        setLots((prev) => {
            const updated = prev.filter(
                (item) => (item.id ?? item.fieldLotId ?? item.lotId) !== lotId
            );
            cachedLots = updated;
            return updated;
        });
    }
    return {
        lots,
        loading,
        error,
        refreshLots: () => fetchLots(true),
        createLot,
        deleteLot,
    }
}

export default useLots