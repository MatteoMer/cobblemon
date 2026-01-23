import type { SpawnConditions, EnvironmentConfig } from '@/types/spawn';

// Check if a time range condition is met
export function checkTimeCondition(
  conditionTime: string | undefined,
  envTime: 'day' | 'night' | 'any'
): boolean {
  if (!conditionTime) return true;
  if (envTime === 'any') return true;

  // Cobblemon time ranges
  // day = 1000-13000 ticks
  // night = 13000-23000 ticks
  // dawn = 23000-1000 ticks
  // dusk = 12000-14000 ticks
  // morning = 6000-12000 ticks
  // afternoon = 12000-18000 ticks
  // midnight = 18000-6000 ticks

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

// Check if weather conditions are met
export function checkWeatherCondition(
  isRaining: boolean | undefined,
  isThundering: boolean | undefined,
  envWeather: 'clear' | 'rain' | 'thunder' | 'any'
): boolean {
  if (envWeather === 'any') return true;

  if (envWeather === 'clear') {
    if (isRaining === true) return false;
    if (isThundering === true) return false;
  }

  if (envWeather === 'rain') {
    if (isRaining === false) return false;
    if (isThundering === true) return false;
  }

  if (envWeather === 'thunder') {
    if (isThundering === false) return false;
  }

  return true;
}

// Check if light level conditions are met
export function checkLightCondition(
  minLight: number | undefined,
  maxLight: number | undefined,
  envLight: number | null
): boolean {
  if (envLight === null) return true;

  if (minLight !== undefined && envLight < minLight) return false;
  if (maxLight !== undefined && envLight > maxLight) return false;

  return true;
}

// Check if sky light conditions are met
export function checkSkyLightCondition(
  minSkyLight: number | undefined,
  maxSkyLight: number | undefined,
  envSkyLight: number | null
): boolean {
  if (envSkyLight === null) return true;

  if (minSkyLight !== undefined && envSkyLight < minSkyLight) return false;
  if (maxSkyLight !== undefined && envSkyLight > maxSkyLight) return false;

  return true;
}

// Check if can see sky condition is met
export function checkCanSeeSkyCondition(
  canSeeSky: boolean | undefined,
  envCanSeeSky: boolean | null
): boolean {
  if (envCanSeeSky === null) return true;
  if (canSeeSky === undefined) return true;

  return canSeeSky === envCanSeeSky;
}

// Check if Y level condition is met
export function checkYLevelCondition(
  minY: number | undefined,
  maxY: number | undefined,
  envY: number | null
): boolean {
  if (envY === null) return true;

  if (minY !== undefined && envY < minY) return false;
  if (maxY !== undefined && envY > maxY) return false;

  return true;
}

// Check if nearby blocks condition is met
export function checkNearbyBlocksCondition(
  neededNearbyBlocks: string[] | undefined,
  envNearbyBlocks: string[]
): boolean {
  if (!neededNearbyBlocks || neededNearbyBlocks.length === 0) return true;
  if (envNearbyBlocks.length === 0) return true; // When we don't specify, assume it can be met

  // Check if any of the needed blocks is present (OR condition)
  return neededNearbyBlocks.some(needed =>
    envNearbyBlocks.some(env =>
      env === needed || needed.startsWith('#') // Tags are harder to check, assume met
    )
  );
}

// Check if base blocks condition is met
export function checkBaseBlocksCondition(
  neededBaseBlocks: string[] | undefined,
  envBaseBlocks: string[]
): boolean {
  if (!neededBaseBlocks || neededBaseBlocks.length === 0) return true;
  if (envBaseBlocks.length === 0) return true; // When we don't specify, assume it can be met

  // Check if any of the needed blocks is present (OR condition)
  return neededBaseBlocks.some(needed =>
    envBaseBlocks.some(env =>
      env === needed || needed.startsWith('#')
    )
  );
}

// Check if a biome matches the target biome (considering tags)
export function checkBiomeMatch(
  conditionBiomes: string[] | undefined,
  targetBiome: string,
  biomeTags: Record<string, string[]>
): boolean {
  if (!conditionBiomes || conditionBiomes.length === 0) return true;

  for (const conditionBiome of conditionBiomes) {
    // Direct match
    if (conditionBiome === targetBiome) return true;

    // Tag match - check if target biome is in the tag
    if (conditionBiome.startsWith('#')) {
      const tagBiomes = biomeTags[conditionBiome] || [];
      if (tagBiomes.includes(targetBiome)) return true;

      // Also check if target itself is a tag reference
      if (targetBiome.startsWith('#') && conditionBiome === targetBiome) return true;
    }

    // If target is a tag, check if condition biome is in that tag
    if (targetBiome.startsWith('#')) {
      const targetTagBiomes = biomeTags[targetBiome] || [];
      if (targetTagBiomes.includes(conditionBiome)) return true;
    }
  }

  return false;
}

// Main function to check if all conditions are met
export function checkConditionsMet(
  conditions: SpawnConditions,
  env: EnvironmentConfig,
  targetBiome: string,
  biomeTags: Record<string, string[]>
): boolean {
  // Check biome
  if (!checkBiomeMatch(conditions.biomes, targetBiome, biomeTags)) {
    return false;
  }

  // Check time
  if (!checkTimeCondition(conditions.timeRange, env.timeOfDay)) {
    return false;
  }

  // Check weather
  if (!checkWeatherCondition(conditions.isRaining, conditions.isThundering, env.weather)) {
    return false;
  }

  // Check light
  if (!checkLightCondition(conditions.minLight, conditions.maxLight, env.lightLevel)) {
    return false;
  }

  // Check sky light
  if (!checkSkyLightCondition(conditions.minSkyLight, conditions.maxSkyLight, env.skyLight)) {
    return false;
  }

  // Check can see sky
  if (!checkCanSeeSkyCondition(conditions.canSeeSky, env.canSeeSky)) {
    return false;
  }

  // Check Y level
  if (!checkYLevelCondition(conditions.minY, conditions.maxY, env.yLevel)) {
    return false;
  }

  // Check nearby blocks
  if (!checkNearbyBlocksCondition(conditions.neededNearbyBlocks, env.nearbyBlocks)) {
    return false;
  }

  // Check base blocks
  if (!checkBaseBlocksCondition(conditions.neededBaseBlocks, env.baseBlocks)) {
    return false;
  }

  return true;
}

// Check if anticonditions would block the spawn
export function checkAnticonditionsBlock(
  anticonditions: SpawnConditions,
  env: EnvironmentConfig,
  targetBiome: string,
  biomeTags: Record<string, string[]>
): boolean {
  // If anticonditions are met, the spawn is blocked

  // Check biome anticondition
  if (anticonditions.biomes && anticonditions.biomes.length > 0) {
    if (checkBiomeMatch(anticonditions.biomes, targetBiome, biomeTags)) {
      return true; // Blocked by biome anticondition
    }
  }

  // For other anticonditions, if they are set and matched, the spawn is blocked
  if (anticonditions.timeRange) {
    if (checkTimeCondition(anticonditions.timeRange, env.timeOfDay)) {
      // The anticondition time matches our env, so it blocks
      if (env.timeOfDay !== 'any') {
        return true;
      }
    }
  }

  if (anticonditions.isRaining !== undefined || anticonditions.isThundering !== undefined) {
    if (checkWeatherCondition(anticonditions.isRaining, anticonditions.isThundering, env.weather)) {
      if (env.weather !== 'any') {
        return true;
      }
    }
  }

  // For blocks, if we have the anticondition blocks, spawn is blocked
  if (anticonditions.neededNearbyBlocks && anticonditions.neededNearbyBlocks.length > 0) {
    if (env.nearbyBlocks.length > 0) {
      const hasAntiBlock = anticonditions.neededNearbyBlocks.some(anti =>
        env.nearbyBlocks.includes(anti)
      );
      if (hasAntiBlock) return true;
    }
  }

  if (anticonditions.neededBaseBlocks && anticonditions.neededBaseBlocks.length > 0) {
    if (env.baseBlocks.length > 0) {
      const hasAntiBlock = anticonditions.neededBaseBlocks.some(anti =>
        env.baseBlocks.includes(anti)
      );
      if (hasAntiBlock) return true;
    }
  }

  return false;
}

// Check if a spawn can spawn with given environment
export function canSpawn(
  conditions: SpawnConditions,
  anticonditions: SpawnConditions,
  env: EnvironmentConfig,
  targetBiome: string,
  biomeTags: Record<string, string[]>
): boolean {
  // First check if conditions are met
  if (!checkConditionsMet(conditions, env, targetBiome, biomeTags)) {
    return false;
  }

  // Then check if anticonditions would block
  if (checkAnticonditionsBlock(anticonditions, env, targetBiome, biomeTags)) {
    return false;
  }

  return true;
}

// Get a human-readable description of why a spawn is blocked
export function getBlockReason(
  conditions: SpawnConditions,
  anticonditions: SpawnConditions,
  env: EnvironmentConfig,
  targetBiome: string,
  biomeTags: Record<string, string[]>
): string | null {
  // Check conditions
  if (!checkBiomeMatch(conditions.biomes, targetBiome, biomeTags)) {
    return 'Wrong biome';
  }

  if (!checkTimeCondition(conditions.timeRange, env.timeOfDay)) {
    return `Requires ${conditions.timeRange} time`;
  }

  if (!checkWeatherCondition(conditions.isRaining, conditions.isThundering, env.weather)) {
    if (conditions.isThundering) return 'Requires thunderstorm';
    if (conditions.isRaining) return 'Requires rain';
    if (conditions.isRaining === false) return 'Requires no rain';
    return 'Wrong weather';
  }

  if (!checkLightCondition(conditions.minLight, conditions.maxLight, env.lightLevel)) {
    return `Requires light level ${conditions.minLight ?? 0}-${conditions.maxLight ?? 15}`;
  }

  if (!checkSkyLightCondition(conditions.minSkyLight, conditions.maxSkyLight, env.skyLight)) {
    return `Requires sky light ${conditions.minSkyLight ?? 0}-${conditions.maxSkyLight ?? 15}`;
  }

  if (!checkCanSeeSkyCondition(conditions.canSeeSky, env.canSeeSky)) {
    return conditions.canSeeSky ? 'Must see sky' : 'Must not see sky';
  }

  if (!checkYLevelCondition(conditions.minY, conditions.maxY, env.yLevel)) {
    return `Requires Y level ${conditions.minY ?? 'any'}-${conditions.maxY ?? 'any'}`;
  }

  if (!checkNearbyBlocksCondition(conditions.neededNearbyBlocks, env.nearbyBlocks)) {
    return `Requires nearby blocks: ${conditions.neededNearbyBlocks?.join(', ')}`;
  }

  if (!checkBaseBlocksCondition(conditions.neededBaseBlocks, env.baseBlocks)) {
    return `Requires base blocks: ${conditions.neededBaseBlocks?.join(', ')}`;
  }

  // Check anticonditions
  if (checkAnticonditionsBlock(anticonditions, env, targetBiome, biomeTags)) {
    if (anticonditions.biomes && checkBiomeMatch(anticonditions.biomes, targetBiome, biomeTags)) {
      return 'Excluded from this biome';
    }
    return 'Blocked by anticonditions';
  }

  return null;
}
