'use client';

import { useState, useMemo } from 'react';
import { useSpawnData } from '@/lib/useSpawnData';
import { PokemonSearch } from '@/components/PokemonSearch';
import { BiomeSelector } from '@/components/BiomeSelector';
import { SpawnAnalysis } from '@/components/SpawnAnalysis';
import { findOptimalConfig, getSpawnsForPokemon, getPokemonBiomes } from '@/lib/optimizer';
import type { OptimizationResult } from '@/types/spawn';

export default function Home() {
  const { data, loading, error } = useSpawnData();
  const [selectedPokemon, setSelectedPokemon] = useState<string | null>(null);
  const [selectedBiome, setSelectedBiome] = useState<string | null>(null);
  const [result, setResult] = useState<OptimizationResult | null>(null);

  // Get biomes where selected Pokemon can spawn
  const availableBiomes = useMemo(() => {
    if (!data || !selectedPokemon) return [];
    return getPokemonBiomes(data, selectedPokemon);
  }, [data, selectedPokemon]);

  // Get spawn entries for selected Pokemon
  const pokemonSpawns = useMemo(() => {
    if (!data || !selectedPokemon) return [];
    return getSpawnsForPokemon(data, selectedPokemon);
  }, [data, selectedPokemon]);

  const handlePokemonSelect = (pokemon: string) => {
    setSelectedPokemon(pokemon);
    setSelectedBiome(null);
    setResult(null);
  };

  const handleBiomeSelect = (biome: string) => {
    setSelectedBiome(biome);
    if (data && selectedPokemon) {
      const optimizationResult = findOptimalConfig(data, selectedPokemon, biome);
      setResult(optimizationResult);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading spawn data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-red-400 text-xl">Error: {error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">No data available</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-white">Cobblemon Spawn Optimizer</h1>
          <p className="text-gray-400 mt-1">
            Find the optimal setup to maximize spawn chances for your target Pokemon
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats Bar */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-gray-800 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-blue-400">{data.pokemon.length}</p>
            <p className="text-gray-400 text-sm">Pokemon</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-green-400">{data.spawns.length}</p>
            <p className="text-gray-400 text-sm">Spawn Entries</p>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 text-center">
            <p className="text-3xl font-bold text-purple-400">{data.biomes.length}</p>
            <p className="text-gray-400 text-sm">Biomes/Tags</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Selection */}
          <div className="space-y-6">
            {/* Pokemon Search */}
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-lg font-semibold text-white mb-4">Step 1: Choose Pokemon</h2>
              <PokemonSearch
                pokemon={data.pokemon}
                onSelect={handlePokemonSelect}
                initialValue={selectedPokemon || ''}
              />

              {selectedPokemon && pokemonSpawns.length > 0 && (
                <div className="mt-4 p-3 bg-gray-700 rounded-lg">
                  <p className="text-green-400 text-sm">
                    Found {pokemonSpawns.length} spawn {pokemonSpawns.length === 1 ? 'entry' : 'entries'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[...new Set(pokemonSpawns.map(s => s.bucket))].map(bucket => (
                      <span
                        key={bucket}
                        className={`px-2 py-1 text-xs rounded capitalize ${
                          bucket === 'common' ? 'bg-green-800 text-green-200' :
                          bucket === 'uncommon' ? 'bg-blue-800 text-blue-200' :
                          bucket === 'rare' ? 'bg-purple-800 text-purple-200' :
                          'bg-yellow-800 text-yellow-200'
                        }`}
                      >
                        {bucket}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedPokemon && pokemonSpawns.length === 0 && (
                <div className="mt-4 p-3 bg-red-900/50 rounded-lg">
                  <p className="text-red-400 text-sm">
                    No spawn data found for this Pokemon
                  </p>
                </div>
              )}
            </div>

            {/* Biome Selection */}
            {selectedPokemon && availableBiomes.length > 0 && (
              <div className="bg-gray-800 rounded-lg p-6">
                <h2 className="text-lg font-semibold text-white mb-4">Step 2: Choose Biome</h2>
                <BiomeSelector
                  biomes={availableBiomes}
                  selectedBiome={selectedBiome}
                  onSelect={handleBiomeSelect}
                />
              </div>
            )}
          </div>

          {/* Right Column - Results */}
          <div className="lg:col-span-2">
            {result ? (
              <SpawnAnalysis result={result} />
            ) : selectedPokemon && selectedBiome ? (
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <p className="text-yellow-400">
                  No valid spawn configuration found for {selectedPokemon} in this biome.
                </p>
                <p className="text-gray-400 text-sm mt-2">
                  This Pokemon may not spawn naturally in this biome, or may require specific conditions not currently supported.
                </p>
              </div>
            ) : (
              <div className="bg-gray-800 rounded-lg p-6 text-center">
                <div className="py-12">
                  <svg
                    className="w-16 h-16 mx-auto text-gray-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                  <h3 className="mt-4 text-lg font-medium text-gray-300">
                    Select a Pokemon and Biome
                  </h3>
                  <p className="mt-2 text-gray-500">
                    Search for a Pokemon above, then select a biome to see spawn optimization recommendations.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* How It Works Section */}
        <div className="mt-12 bg-gray-800 rounded-lg p-6">
          <h2 className="text-xl font-bold text-white mb-4">How Cobblemon Spawning Works</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-gray-300">
            <div>
              <h3 className="font-semibold text-blue-400 mb-2">Spawn Selection</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm">
                <li>Game picks a rarity bucket by weight</li>
                <li>Common: 94.3%, Uncommon: 5%, Rare: 0.5%, Ultra-rare: 0.2%</li>
                <li>Within bucket, select spawn by weight from valid spawns</li>
                <li>Your chance = bucket_weight × (your_weight / total_weights)</li>
              </ol>
            </div>

            <div>
              <h3 className="font-semibold text-green-400 mb-2">Key Insight</h3>
              <p className="text-sm">
                Blocking competitors is often more effective than boosting target weight.
                By manipulating time, weather, light, and blocks, you can prevent
                competing Pokemon from spawning, increasing your target&apos;s relative weight.
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-purple-400 mb-2">Controllable Variables</h3>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>Time of day (/time set day/night)</li>
                <li>Weather (/weather clear/rain/thunder)</li>
                <li>Light level (torches)</li>
                <li>Sky visibility (roof/underground)</li>
                <li>Nearby blocks (place specific blocks)</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-yellow-400 mb-2">Tips</h3>
              <ul className="list-disc list-inside text-sm space-y-1">
                <li>Ultra-rare Pokemon have low bucket weight but few competitors</li>
                <li>Caves can drastically change spawn pools</li>
                <li>Some Pokemon need specific blocks nearby</li>
                <li>Night spawns often have fewer competitors</li>
              </ul>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-gray-800 bg-gray-900">
        <div className="max-w-6xl mx-auto px-4 py-6 text-center text-gray-500 text-sm">
          <p>Data parsed from Cobblemon spawn files. Not affiliated with Cobblemon.</p>
        </div>
      </footer>
    </div>
  );
}
