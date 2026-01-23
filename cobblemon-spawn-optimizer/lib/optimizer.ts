import type {
  SpawnEntry,
  EnvironmentConfig,
  OptimizationResult,
  CompetitorInfo,
  Recommendation,
  ProcessedSpawnData,
  BUCKET_WEIGHTS
} from '@/types/spawn';
import { canSpawn, getBlockReason } from './conditions';

const BUCKET_WEIGHT_VALUES: Record<string, number> = {
  'common': 94.3,
  'uncommon': 5.0,
  'rare': 0.5,
  'ultra-rare': 0.2
};

// Get all spawn entries for a specific Pokemon
export function getSpawnsForPokemon(
  data: ProcessedSpawnData,
  pokemonName: string
): SpawnEntry[] {
  const normalizedName = pokemonName.toLowerCase();
  return data.spawns.filter(s => s.pokemon === normalizedName);
}

// Get all spawn entries that can spawn in a specific biome
export function getSpawnsInBiome(
  data: ProcessedSpawnData,
  biome: string,
  env: EnvironmentConfig
): SpawnEntry[] {
  return data.spawns.filter(spawn =>
    canSpawn(spawn.conditions, spawn.anticonditions, env, biome, data.biomeTags)
  );
}

// Get competitors: same bucket spawns that can spawn in the same biome
export function getCompetitors(
  data: ProcessedSpawnData,
  targetSpawn: SpawnEntry,
  biome: string,
  env: EnvironmentConfig
): SpawnEntry[] {
  return data.spawns.filter(spawn => {
    // Must be same bucket
    if (spawn.bucket !== targetSpawn.bucket) return false;
    // Must not be the same spawn
    if (spawn.id === targetSpawn.id) return false;
    // Must be able to spawn
    return canSpawn(spawn.conditions, spawn.anticonditions, env, biome, data.biomeTags);
  });
}

// Calculate the effective weight of a spawn in given conditions
export function calculateEffectiveWeight(
  spawn: SpawnEntry,
  env: EnvironmentConfig
): number {
  let weight = spawn.weight;

  // Apply weight multiplier if conditions are met
  if (spawn.weightMultiplier) {
    const mult = spawn.weightMultiplier;
    // Check if multiplier condition is met
    let multiplierApplies = true;

    if (mult.condition.timeRange) {
      multiplierApplies = multiplierApplies && checkTimeMatch(mult.condition.timeRange, env.timeOfDay);
    }
    if (mult.condition.isThundering !== undefined) {
      multiplierApplies = multiplierApplies && (
        env.weather === 'any' ||
        (mult.condition.isThundering && env.weather === 'thunder') ||
        (!mult.condition.isThundering && env.weather !== 'thunder')
      );
    }
    if (mult.condition.isRaining !== undefined) {
      multiplierApplies = multiplierApplies && (
        env.weather === 'any' ||
        (mult.condition.isRaining && (env.weather === 'rain' || env.weather === 'thunder')) ||
        (!mult.condition.isRaining && env.weather === 'clear')
      );
    }

    if (multiplierApplies) {
      weight *= mult.multiplier;
    }
  }

  return weight;
}

function checkTimeMatch(conditionTime: string, envTime: 'day' | 'night' | 'any'): boolean {
  if (envTime === 'any') return true;

  const dayTimes = ['day', 'morning', 'afternoon', 'dawn'];
  const nightTimes = ['night', 'dusk', 'midnight'];

  if (envTime === 'day') {
    return dayTimes.includes(conditionTime);
  }
  if (envTime === 'night') {
    return nightTimes.includes(conditionTime);
  }

  return true;
}

// Calculate relative spawn rate
export function calculateSpawnRate(
  targetSpawn: SpawnEntry,
  competitors: SpawnEntry[],
  env: EnvironmentConfig
): number {
  const targetWeight = calculateEffectiveWeight(targetSpawn, env);
  const totalWeight = competitors.reduce(
    (sum, c) => sum + calculateEffectiveWeight(c, env),
    targetWeight
  );

  if (totalWeight === 0) return 0;

  const bucketWeight = BUCKET_WEIGHT_VALUES[targetSpawn.bucket];
  return (bucketWeight / 100) * (targetWeight / totalWeight);
}

// Generate all possible environment configurations to test
function generateConfigurations(): EnvironmentConfig[] {
  const configs: EnvironmentConfig[] = [];

  const times: Array<'day' | 'night' | 'any'> = ['day', 'night', 'any'];
  const weathers: Array<'clear' | 'rain' | 'thunder' | 'any'> = ['clear', 'rain', 'thunder', 'any'];
  const skyOptions: Array<boolean | null> = [true, false, null];
  const lightOptions: Array<number | null> = [0, 7, 15, null]; // Low, medium, high, any

  for (const time of times) {
    for (const weather of weathers) {
      for (const canSeeSky of skyOptions) {
        for (const skyLight of lightOptions) {
          configs.push({
            timeOfDay: time,
            weather,
            lightLevel: null,
            skyLight,
            canSeeSky,
            yLevel: null,
            nearbyBlocks: [],
            baseBlocks: []
          });
        }
      }
    }
  }

  return configs;
}

// Find the optimal configuration for a target Pokemon in a biome
export function findOptimalConfig(
  data: ProcessedSpawnData,
  pokemonName: string,
  biome: string
): OptimizationResult | null {
  const pokemonSpawns = getSpawnsForPokemon(data, pokemonName);

  if (pokemonSpawns.length === 0) {
    return null;
  }

  // Find spawns that can spawn in this biome
  const defaultEnv: EnvironmentConfig = {
    timeOfDay: 'any',
    weather: 'any',
    lightLevel: null,
    skyLight: null,
    canSeeSky: null,
    yLevel: null,
    nearbyBlocks: [],
    baseBlocks: []
  };

  const validSpawns = pokemonSpawns.filter(spawn =>
    canSpawn(spawn.conditions, spawn.anticonditions, defaultEnv, biome, data.biomeTags)
  );

  if (validSpawns.length === 0) {
    return null;
  }

  // Test all configurations
  const configs = generateConfigurations();
  let bestResult: OptimizationResult | null = null;
  let bestRate = -1;

  for (const spawn of validSpawns) {
    for (const config of configs) {
      // Check if target can still spawn with this config
      if (!canSpawn(spawn.conditions, spawn.anticonditions, config, biome, data.biomeTags)) {
        continue;
      }

      // Get competitors
      const competitors = getCompetitors(data, spawn, biome, config);
      const rate = calculateSpawnRate(spawn, competitors, config);

      if (rate > bestRate) {
        bestRate = rate;

        const competitorInfo: CompetitorInfo[] = competitors.map(c => ({
          spawn: c,
          blocked: false,
          weight: calculateEffectiveWeight(c, config)
        }));

        // Calculate baseline rate (with default env)
        const baselineCompetitors = getCompetitors(data, spawn, biome, defaultEnv);
        const baselineRate = calculateSpawnRate(spawn, baselineCompetitors, defaultEnv);

        bestResult = {
          targetSpawn: spawn,
          optimalConfig: config,
          competitors: competitorInfo,
          baselineRate,
          optimizedRate: rate,
          improvement: baselineRate > 0 ? (rate - baselineRate) / baselineRate : 0,
          recommendations: generateRecommendations(spawn, config, competitorInfo)
        };
      }
    }
  }

  return bestResult;
}

// Generate human-readable recommendations
function generateRecommendations(
  targetSpawn: SpawnEntry,
  config: EnvironmentConfig,
  competitors: CompetitorInfo[]
): Recommendation[] {
  const recommendations: Recommendation[] = [];

  // Time recommendation
  if (config.timeOfDay !== 'any') {
    const competitorsBlocked = competitors.filter(c =>
      c.spawn.conditions.timeRange &&
      !checkTimeMatch(c.spawn.conditions.timeRange, config.timeOfDay)
    ).length;

    recommendations.push({
      type: 'time',
      description: `Set time to ${config.timeOfDay}`,
      impact: competitorsBlocked > 3 ? 'high' : competitorsBlocked > 0 ? 'medium' : 'low',
      details: `Use /time set ${config.timeOfDay === 'day' ? 'day' : 'midnight'}. ${competitorsBlocked > 0 ? `Blocks ${competitorsBlocked} competitor(s).` : ''}`
    });
  }

  // Weather recommendation
  if (config.weather !== 'any') {
    let weatherCommand = 'clear';
    if (config.weather === 'rain') weatherCommand = 'rain';
    if (config.weather === 'thunder') weatherCommand = 'thunder';

    const competitorsBlocked = competitors.filter(c => {
      const cond = c.spawn.conditions;
      if (config.weather === 'clear') {
        return cond.isRaining === true || cond.isThundering === true;
      }
      if (config.weather === 'rain') {
        return cond.isRaining === false;
      }
      if (config.weather === 'thunder') {
        return cond.isThundering === false;
      }
      return false;
    }).length;

    recommendations.push({
      type: 'weather',
      description: `Set weather to ${config.weather}`,
      impact: competitorsBlocked > 2 ? 'high' : competitorsBlocked > 0 ? 'medium' : 'low',
      details: `Use /weather ${weatherCommand}. ${competitorsBlocked > 0 ? `Blocks ${competitorsBlocked} competitor(s).` : ''}`
    });
  }

  // Sky visibility recommendation
  if (config.canSeeSky !== null) {
    recommendations.push({
      type: 'sky',
      description: config.canSeeSky ? 'Ensure sky visibility' : 'Build a roof/go underground',
      impact: 'high',
      details: config.canSeeSky
        ? 'Make sure there is no roof above the spawn area.'
        : 'Build a roof or dig underground to block sky access.'
    });
  }

  // Sky light recommendation
  if (config.skyLight !== null) {
    let lightDesc = '';
    if (config.skyLight <= 7) {
      lightDesc = 'Low sky light (cave/underground/covered area)';
    } else {
      lightDesc = 'High sky light (open sky)';
    }

    recommendations.push({
      type: 'light',
      description: lightDesc,
      impact: 'medium',
      details: config.skyLight <= 7
        ? 'Go underground or build a covered area to reduce sky light.'
        : 'Stay in an open area with clear view of the sky.'
    });
  }

  // Block recommendations
  if (targetSpawn.conditions.neededNearbyBlocks && targetSpawn.conditions.neededNearbyBlocks.length > 0) {
    recommendations.push({
      type: 'blocks',
      description: 'Place required nearby blocks',
      impact: 'high',
      details: `Place these blocks nearby: ${targetSpawn.conditions.neededNearbyBlocks.join(', ')}`
    });
  }

  if (targetSpawn.conditions.neededBaseBlocks && targetSpawn.conditions.neededBaseBlocks.length > 0) {
    recommendations.push({
      type: 'base',
      description: 'Use required base blocks',
      impact: 'high',
      details: `Stand on or ensure ground is: ${targetSpawn.conditions.neededBaseBlocks.join(', ')}`
    });
  }

  return recommendations;
}

// Get all biomes where a Pokemon can spawn
export function getPokemonBiomes(
  data: ProcessedSpawnData,
  pokemonName: string
): string[] {
  const spawns = getSpawnsForPokemon(data, pokemonName);
  const biomeSet = new Set<string>();

  for (const spawn of spawns) {
    for (const biome of spawn.conditions.biomes || []) {
      biomeSet.add(biome);
    }
  }

  return Array.from(biomeSet).sort();
}

// Get detailed spawn info for display
export function getSpawnDetails(spawn: SpawnEntry): Record<string, string> {
  const details: Record<string, string> = {
    'Bucket': spawn.bucket,
    'Weight': spawn.weight.toString(),
    'Level Range': `${spawn.levelRange[0]}-${spawn.levelRange[1]}`,
    'Position': spawn.positionType
  };

  const cond = spawn.conditions;

  if (cond.timeRange) {
    details['Time'] = cond.timeRange;
  }

  if (cond.isRaining !== undefined) {
    details['Rain'] = cond.isRaining ? 'Required' : 'Not allowed';
  }

  if (cond.isThundering !== undefined) {
    details['Thunder'] = cond.isThundering ? 'Required' : 'Not allowed';
  }

  if (cond.minLight !== undefined || cond.maxLight !== undefined) {
    details['Light Level'] = `${cond.minLight ?? 0}-${cond.maxLight ?? 15}`;
  }

  if (cond.minSkyLight !== undefined || cond.maxSkyLight !== undefined) {
    details['Sky Light'] = `${cond.minSkyLight ?? 0}-${cond.maxSkyLight ?? 15}`;
  }

  if (cond.canSeeSky !== undefined) {
    details['Sky Visibility'] = cond.canSeeSky ? 'Must see sky' : 'Must not see sky';
  }

  if (cond.minY !== undefined || cond.maxY !== undefined) {
    details['Y Level'] = `${cond.minY ?? '-64'} to ${cond.maxY ?? '320'}`;
  }

  if (cond.neededNearbyBlocks && cond.neededNearbyBlocks.length > 0) {
    details['Nearby Blocks'] = cond.neededNearbyBlocks.join(', ');
  }

  if (cond.neededBaseBlocks && cond.neededBaseBlocks.length > 0) {
    details['Base Blocks'] = cond.neededBaseBlocks.join(', ');
  }

  return details;
}
