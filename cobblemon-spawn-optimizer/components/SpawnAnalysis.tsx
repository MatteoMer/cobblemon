'use client';

import type { SpawnEntry, OptimizationResult, CompetitorInfo } from '@/types/spawn';
import { getSpawnDetails } from '@/lib/optimizer';

interface SpawnAnalysisProps {
  result: OptimizationResult;
}

// Format percentage with 2 decimal places
function formatPercent(value: number): string {
  return (value * 100).toFixed(2) + '%';
}

// Get bucket color
function getBucketColor(bucket: string): string {
  switch (bucket) {
    case 'common':
      return 'text-green-400';
    case 'uncommon':
      return 'text-blue-400';
    case 'rare':
      return 'text-purple-400';
    case 'ultra-rare':
      return 'text-yellow-400';
    default:
      return 'text-gray-400';
  }
}

// Get impact color
function getImpactColor(impact: string): string {
  switch (impact) {
    case 'high':
      return 'bg-green-600';
    case 'medium':
      return 'bg-yellow-600';
    case 'low':
      return 'bg-gray-600';
    default:
      return 'bg-gray-600';
  }
}

export function SpawnAnalysis({ result }: SpawnAnalysisProps) {
  const { targetSpawn, optimalConfig, competitors, baselineRate, optimizedRate, improvement, recommendations } = result;
  const details = getSpawnDetails(targetSpawn);

  return (
    <div className="space-y-6">
      {/* Target Pokemon Info */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-bold text-white mb-4 capitalize">
          {targetSpawn.displayName}
        </h2>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-gray-400 text-sm">Rarity</span>
            <p className={`font-semibold capitalize ${getBucketColor(targetSpawn.bucket)}`}>
              {targetSpawn.bucket}
            </p>
          </div>
          <div>
            <span className="text-gray-400 text-sm">Base Weight</span>
            <p className="text-white font-semibold">{targetSpawn.weight}</p>
          </div>
          <div>
            <span className="text-gray-400 text-sm">Level Range</span>
            <p className="text-white">{targetSpawn.levelRange[0]} - {targetSpawn.levelRange[1]}</p>
          </div>
          <div>
            <span className="text-gray-400 text-sm">Position Type</span>
            <p className="text-white capitalize">{targetSpawn.positionType}</p>
          </div>
        </div>

        {/* Spawn Conditions */}
        <div className="mt-4 pt-4 border-t border-gray-700">
          <h3 className="text-sm font-medium text-gray-300 mb-2">Spawn Conditions</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {Object.entries(details).slice(4).map(([key, value]) => (
              <div key={key}>
                <span className="text-gray-400">{key}:</span>
                <span className="text-white ml-2">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Spawn Rate Comparison */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-bold text-white mb-4">Spawn Rate Analysis</h3>

        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-gray-400 text-sm">Baseline Rate</p>
            <p className="text-2xl font-bold text-gray-300">{formatPercent(baselineRate)}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Optimized Rate</p>
            <p className="text-2xl font-bold text-green-400">{formatPercent(optimizedRate)}</p>
          </div>
          <div>
            <p className="text-gray-400 text-sm">Improvement</p>
            <p className={`text-2xl font-bold ${improvement > 0 ? 'text-green-400' : 'text-gray-400'}`}>
              {improvement > 0 ? '+' : ''}{formatPercent(improvement)}
            </p>
          </div>
        </div>

        {/* Visual bar comparison */}
        <div className="mt-4 space-y-2">
          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Baseline</span>
              <span>{formatPercent(baselineRate)}</span>
            </div>
            <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-gray-500 rounded-full"
                style={{ width: `${Math.min(baselineRate * 100 * 10, 100)}%` }}
              />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Optimized</span>
              <span>{formatPercent(optimizedRate)}</span>
            </div>
            <div className="h-4 bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-500 rounded-full"
                style={{ width: `${Math.min(optimizedRate * 100 * 10, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-bold text-white mb-4">Optimization Recommendations</h3>

        {recommendations.length === 0 ? (
          <p className="text-gray-400">No specific optimizations needed - current setup is optimal.</p>
        ) : (
          <div className="space-y-3">
            {recommendations.map((rec, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-gray-700 rounded-lg">
                <span className={`px-2 py-1 text-xs rounded ${getImpactColor(rec.impact)} text-white`}>
                  {rec.impact}
                </span>
                <div>
                  <p className="text-white font-medium">{rec.description}</p>
                  <p className="text-gray-400 text-sm mt-1">{rec.details}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Optimal Configuration */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-bold text-white mb-4">Optimal Environment</h3>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <span className="text-gray-400 text-sm">Time of Day</span>
            <p className="text-white font-semibold capitalize">{optimalConfig.timeOfDay}</p>
          </div>
          <div>
            <span className="text-gray-400 text-sm">Weather</span>
            <p className="text-white font-semibold capitalize">{optimalConfig.weather}</p>
          </div>
          <div>
            <span className="text-gray-400 text-sm">Sky Visibility</span>
            <p className="text-white font-semibold">
              {optimalConfig.canSeeSky === null ? 'Any' : optimalConfig.canSeeSky ? 'Required' : 'Blocked'}
            </p>
          </div>
          <div>
            <span className="text-gray-400 text-sm">Sky Light</span>
            <p className="text-white font-semibold">
              {optimalConfig.skyLight === null ? 'Any' : optimalConfig.skyLight}
            </p>
          </div>
        </div>
      </div>

      {/* Competitors */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-bold text-white mb-4">
          Competitors ({competitors.length} in same bucket)
        </h3>

        {competitors.length === 0 ? (
          <p className="text-gray-400">No competitors in this bucket with current conditions!</p>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {competitors.slice(0, 20).map((comp, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-2 bg-gray-700 rounded"
              >
                <span className="text-white capitalize">{comp.spawn.displayName}</span>
                <span className="text-gray-400 text-sm">Weight: {comp.weight.toFixed(2)}</span>
              </div>
            ))}
            {competitors.length > 20 && (
              <p className="text-gray-400 text-sm text-center pt-2">
                And {competitors.length - 20} more...
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
