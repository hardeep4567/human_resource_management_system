import { useCallback, useEffect, useState } from 'react';
import { errMsg, toArray } from '../utils/hrms';

export default function useResource(loader, deps = []) { const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const refresh = useCallback(async () => { setLoading(true); setError(''); try { const result = await loader(); setItems(toArray(result)); } catch (e) { setError(errMsg(e)); } finally { setLoading(false); } }, deps); useEffect(() => { refresh(); }, [refresh]); return { items, setItems, loading, error, refresh }; }
