// Core spawn condition types
export interface SpawnConditions {
  biomes?: string[];
  timeRange?: 'day' | 'night' | 'dawn' | 'dusk' | 'morning' | 'afternoon' | 'midnight' | string;
  minLight?: number;
  maxLight?: number;
  minSkyLight?: number;
  maxSkyLight?: number;
  canSeeSky?: boolean;
  isRaining?: boolean;
  isThundering?: boolean;
  moonPhase?: number;
  minY?: number;
  maxY?: number;
  neededNearbyBlocks?: string[];
  neededBaseBlocks?: string[];
  structures?: string[];
}

// Weight multiplier with conditions
export interface WeightMultiplier {
  multiplier: number;
  condition: SpawnConditions;
}

// Raw spawn entry from JSON files
export interface RawSpawnEntry {
  id: string;
  pokemon: string;
  presets?: string[];
  type: string;
  spawnablePositionType: string;
  bucket: 'common' | 'uncommon' | 'rare' | 'ultra-rare';
  level: string;
  weight: number;
  weightMultiplier?: WeightMultiplier;
  condition?: SpawnConditions;
  anticondition?: SpawnConditions;
}

// Raw spawn file structure
export interface RawSpawnFile {
  enabled: boolean;
  neededInstalledMods?: string[];
  neededUninstalledMods?: string[];
  spawns: RawSpawnEntry[];
}

// Preset file structure
export interface PresetFile {
  condition?: SpawnConditions;
  anticondition?: SpawnConditions;
}

// Processed spawn entry with resolved conditions
export interface SpawnEntry {
  id: string;
  pokemon: string;
  displayName: string;
  bucket: 'common' | 'uncommon' | 'rare' | 'ultra-rare';
  weight: number;
  levelRange: [number, number];
  positionType: string;
  conditions: SpawnConditions;
  anticonditions: SpawnConditions;
  weightMultiplier?: WeightMultiplier;
  sourceFile: string;
}

// Bucket weights for spawn selection
export const BUCKET_WEIGHTS = {
  'common': 94.3,
  'uncommon': 5.0,
  'rare': 0.5,
  'ultra-rare': 0.2
} as const;

// User-controllable environment configuration
export interface EnvironmentConfig {
  timeOfDay: 'day' | 'night' | 'any';
  weather: 'clear' | 'rain' | 'thunder' | 'any';
  lightLevel: number | null; // 0-15, null = any
  skyLight: number | null; // 0-15, null = any
  canSeeSky: boolean | null; // true, false, or null = any
  yLevel: number | null;
  nearbyBlocks: string[];
  baseBlocks: string[];
}

// Default environment (no restrictions)
export const DEFAULT_ENV: EnvironmentConfig = {
  timeOfDay: 'any',
  weather: 'any',
  lightLevel: null,
  skyLight: null,
  canSeeSky: null,
  yLevel: null,
  nearbyBlocks: [],
  baseBlocks: []
};

// Optimization result
export interface OptimizationResult {
  targetSpawn: SpawnEntry;
  optimalConfig: EnvironmentConfig;
  competitors: CompetitorInfo[];
  baselineRate: number;
  optimizedRate: number;
  improvement: number;
  recommendations: Recommendation[];
}

// Competitor information
export interface CompetitorInfo {
  spawn: SpawnEntry;
  blocked: boolean;
  blockReason?: string;
  weight: number;
}

// Recommendation for improving spawn rate
export interface Recommendation {
  type: 'time' | 'weather' | 'light' | 'sky' | 'blocks' | 'base';
  description: string;
  impact: 'high' | 'medium' | 'low';
  details: string;
}

// Biome tag resolution
export interface BiomeTag {
  name: string;
  biomes: string[];
}

// Processed data structure for the website
export interface ProcessedSpawnData {
  spawns: SpawnEntry[];
  biomes: string[];
  biomeTags: Record<string, string[]>;
  pokemon: string[];
  presets: Record<string, PresetFile>;
}
