'use client';

import { useState, useMemo } from 'react';

interface BiomeSelectorProps {
  biomes: string[];
  selectedBiome: string | null;
  onSelect: (biome: string) => void;
}

// Format biome name for display
function formatBiomeName(biome: string): string {
  // Handle tag format like #cobblemon:is_forest
  if (biome.startsWith('#')) {
    const parts = biome.split(':');
    const name = parts[parts.length - 1];
    return name
      .replace(/^is_/, '')
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  // Handle minecraft:plains format
  const parts = biome.split(':');
  const name = parts[parts.length - 1];
  return name
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// Categorize biomes
function categorizeBiome(biome: string): string {
  const lower = biome.toLowerCase();

  if (lower.includes('ocean') || lower.includes('beach') || lower.includes('river')) {
    return 'Water';
  }
  if (lower.includes('forest') || lower.includes('taiga') || lower.includes('jungle')) {
    return 'Forest';
  }
  if (lower.includes('desert') || lower.includes('badlands') || lower.includes('mesa')) {
    return 'Desert';
  }
  if (lower.includes('mountain') || lower.includes('peak') || lower.includes('hill')) {
    return 'Mountains';
  }
  if (lower.includes('snow') || lower.includes('ice') || lower.includes('frozen') || lower.includes('glacial')) {
    return 'Cold';
  }
  if (lower.includes('swamp') || lower.includes('marsh')) {
    return 'Swamp';
  }
  if (lower.includes('plains') || lower.includes('meadow') || lower.includes('grassland')) {
    return 'Plains';
  }
  if (lower.includes('cave') || lower.includes('deep_dark') || lower.includes('dripstone')) {
    return 'Underground';
  }
  if (lower.includes('nether')) {
    return 'Nether';
  }
  if (lower.includes('end')) {
    return 'End';
  }

  return 'Other';
}

export function BiomeSelector({ biomes, selectedBiome, onSelect }: BiomeSelectorProps) {
  const [filter, setFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const categorizedBiomes = useMemo(() => {
    const categories: Record<string, string[]> = {};

    for (const biome of biomes) {
      const category = categorizeBiome(biome);
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push(biome);
    }

    return categories;
  }, [biomes]);

  const filteredBiomes = useMemo(() => {
    let result = biomes;

    if (categoryFilter) {
      result = categorizedBiomes[categoryFilter] || [];
    }

    if (filter) {
      const lowerFilter = filter.toLowerCase();
      result = result.filter(b =>
        b.toLowerCase().includes(lowerFilter) ||
        formatBiomeName(b).toLowerCase().includes(lowerFilter)
      );
    }

    return result.slice(0, 50);
  }, [biomes, categorizedBiomes, categoryFilter, filter]);

  const categories = Object.keys(categorizedBiomes).sort();

  return (
    <div className="w-full max-w-md">
      <label className="block text-sm font-medium text-gray-300 mb-2">
        Select Biome
      </label>

      {/* Category filter buttons */}
      <div className="flex flex-wrap gap-2 mb-3">
        <button
          onClick={() => setCategoryFilter(null)}
          className={`px-3 py-1 text-sm rounded-full ${
            categoryFilter === null
              ? 'bg-blue-600 text-white'
              : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
          }`}
        >
          All
        </button>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1 text-sm rounded-full ${
              categoryFilter === cat
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Text filter */}
      <input
        type="text"
        value={filter}
        onChange={e => setFilter(e.target.value)}
        placeholder="Filter biomes..."
        className="w-full px-4 py-2 mb-3 bg-gray-800 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {/* Biome list */}
      <div className="max-h-48 overflow-y-auto bg-gray-800 border border-gray-600 rounded-lg">
        {filteredBiomes.map(biome => (
          <button
            key={biome}
            onClick={() => onSelect(biome)}
            className={`w-full px-4 py-2 text-left ${
              selectedBiome === biome
                ? 'bg-blue-600 text-white'
                : 'text-gray-200 hover:bg-gray-700'
            }`}
          >
            <span className="font-medium">{formatBiomeName(biome)}</span>
            <span className="text-xs text-gray-400 ml-2 block truncate">{biome}</span>
          </button>
        ))}
        {filteredBiomes.length === 0 && (
          <div className="px-4 py-3 text-gray-400">No biomes found</div>
        )}
      </div>
    </div>
  );
}
