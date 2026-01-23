'use client';

import { useState, useEffect } from 'react';
import type { ProcessedSpawnData } from '@/types/spawn';

export function useSpawnData() {
  const [data, setData] = useState<ProcessedSpawnData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/data/spawns.json');
        if (!response.ok) {
          throw new Error('Failed to load spawn data');
        }
        const json = await response.json();
        setData(json);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  return { data, loading, error };
}
