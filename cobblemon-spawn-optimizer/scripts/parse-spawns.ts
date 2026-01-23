import * as fs from 'fs';
import * as path from 'path';
import type {
  RawSpawnFile,
  RawSpawnEntry,
  SpawnEntry,
  SpawnConditions,
  PresetFile,
  ProcessedSpawnData
} from '../types/spawn';

// Paths relative to project root
const COBBLEMON_SRC = path.join(__dirname, '../../cobblemon-aca-src/common/src/main/resources/data/cobblemon');
const SPAWN_POOL_DIR = path.join(COBBLEMON_SRC, 'spawn_pool_world');
const PRESET_DIR = path.join(COBBLEMON_SRC, 'spawn_detail_presets');
const BIOME_TAGS_DIR = path.join(COBBLEMON_SRC, 'tags/worldgen/biome');
const OUTPUT_DIR = path.join(__dirname, '../public/data');

// Capitalize Pokemon name for display
function formatPokemonName(pokemon: string): string {
  // Remove any attributes like "region_bias=alola"
  const baseName = pokemon.split(' ')[0];
  return baseName.charAt(0).toUpperCase() + baseName.slice(1);
}

// Parse level range string like "5-33" to [5, 33]
function parseLevelRange(level: string): [number, number] {
  const parts = level.split('-').map(Number);
  return [parts[0], parts[1] || parts[0]];
}

// Load all preset files
function loadPresets(): Record<string, PresetFile> {
  const presets: Record<string, PresetFile> = {};

  if (!fs.existsSync(PRESET_DIR)) {
    console.warn(`Preset directory not found: ${PRESET_DIR}`);
    return presets;
  }

  const files = fs.readdirSync(PRESET_DIR).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const name = path.basename(file, '.json');
    const content = fs.readFileSync(path.join(PRESET_DIR, file), 'utf-8');
    try {
      presets[name] = JSON.parse(content);
    } catch (e) {
      console.warn(`Failed to parse preset ${file}:`, e);
    }
  }

  console.log(`Loaded ${Object.keys(presets).length} presets`);
  return presets;
}

// Load biome tag files
function loadBiomeTags(): Record<string, string[]> {
  const tags: Record<string, string[]> = {};

  if (!fs.existsSync(BIOME_TAGS_DIR)) {
    console.warn(`Biome tags directory not found: ${BIOME_TAGS_DIR}`);
    return tags;
  }

  const files = fs.readdirSync(BIOME_TAGS_DIR).filter(f => f.endsWith('.json'));

  for (const file of files) {
    const tagName = `#cobblemon:${path.basename(file, '.json')}`;
    const content = fs.readFileSync(path.join(BIOME_TAGS_DIR, file), 'utf-8');
    try {
      const data = JSON.parse(content);
      const biomes: string[] = [];

      for (const value of data.values || []) {
        if (typeof value === 'string') {
          biomes.push(value);
        } else if (typeof value === 'object' && value.id) {
          biomes.push(value.id);
        }
      }

      tags[tagName] = biomes;
    } catch (e) {
      console.warn(`Failed to parse biome tag ${file}:`, e);
    }
  }

  console.log(`Loaded ${Object.keys(tags).length} biome tags`);
  return tags;
}

// Merge conditions from presets into spawn entry
function mergeConditions(
  base: SpawnConditions | undefined,
  preset: SpawnConditions | undefined
): SpawnConditions {
  if (!preset) return base || {};
  if (!base) return preset;

  const merged: SpawnConditions = { ...base };

  // For arrays, merge them
  if (preset.biomes) {
    merged.biomes = [...(base.biomes || []), ...preset.biomes];
  }
  if (preset.neededNearbyBlocks) {
    merged.neededNearbyBlocks = [...(base.neededNearbyBlocks || []), ...preset.neededNearbyBlocks];
  }
  if (preset.neededBaseBlocks) {
    merged.neededBaseBlocks = [...(base.neededBaseBlocks || []), ...preset.neededBaseBlocks];
  }
  if (preset.structures) {
    merged.structures = [...(base.structures || []), ...preset.structures];
  }

  // For scalars, preset takes precedence if not set
  if (preset.timeRange !== undefined && merged.timeRange === undefined) {
    merged.timeRange = preset.timeRange;
  }
  if (preset.minLight !== undefined && merged.minLight === undefined) {
    merged.minLight = preset.minLight;
  }
  if (preset.maxLight !== undefined && merged.maxLight === undefined) {
    merged.maxLight = preset.maxLight;
  }
  if (preset.minSkyLight !== undefined && merged.minSkyLight === undefined) {
    merged.minSkyLight = preset.minSkyLight;
  }
  if (preset.maxSkyLight !== undefined && merged.maxSkyLight === undefined) {
    merged.maxSkyLight = preset.maxSkyLight;
  }
  if (preset.canSeeSky !== undefined && merged.canSeeSky === undefined) {
    merged.canSeeSky = preset.canSeeSky;
  }
  if (preset.isRaining !== undefined && merged.isRaining === undefined) {
    merged.isRaining = preset.isRaining;
  }
  if (preset.isThundering !== undefined && merged.isThundering === undefined) {
    merged.isThundering = preset.isThundering;
  }
  if (preset.moonPhase !== undefined && merged.moonPhase === undefined) {
    merged.moonPhase = preset.moonPhase;
  }
  if (preset.minY !== undefined && merged.minY === undefined) {
    merged.minY = preset.minY;
  }
  if (preset.maxY !== undefined && merged.maxY === undefined) {
    merged.maxY = preset.maxY;
  }

  return merged;
}

// Process a raw spawn entry with presets applied
function processSpawnEntry(
  raw: RawSpawnEntry,
  presets: Record<string, PresetFile>,
  sourceFile: string
): SpawnEntry {
  // Start with base conditions
  let conditions = raw.condition || {};
  let anticonditions = raw.anticondition || {};

  // Apply presets
  if (raw.presets) {
    for (const presetName of raw.presets) {
      const preset = presets[presetName];
      if (preset) {
        conditions = mergeConditions(conditions, preset.condition);
        anticonditions = mergeConditions(anticonditions, preset.anticondition);
      }
    }
  }

  return {
    id: raw.id,
    pokemon: raw.pokemon.split(' ')[0].toLowerCase(),
    displayName: formatPokemonName(raw.pokemon),
    bucket: raw.bucket,
    weight: raw.weight,
    levelRange: parseLevelRange(raw.level),
    positionType: raw.spawnablePositionType,
    conditions,
    anticonditions,
    weightMultiplier: raw.weightMultiplier,
    sourceFile
  };
}

// Parse all spawn files
function parseSpawnFiles(presets: Record<string, PresetFile>): SpawnEntry[] {
  const spawns: SpawnEntry[] = [];

  if (!fs.existsSync(SPAWN_POOL_DIR)) {
    console.error(`Spawn pool directory not found: ${SPAWN_POOL_DIR}`);
    return spawns;
  }

  const files = fs.readdirSync(SPAWN_POOL_DIR).filter(f => f.endsWith('.json'));
  console.log(`Found ${files.length} spawn files`);

  for (const file of files) {
    const filePath = path.join(SPAWN_POOL_DIR, file);
    const content = fs.readFileSync(filePath, 'utf-8');

    try {
      const data: RawSpawnFile = JSON.parse(content);

      // Skip disabled entries or those requiring mods
      if (!data.enabled) continue;
      if (data.neededInstalledMods && data.neededInstalledMods.length > 0) continue;

      for (const rawSpawn of data.spawns) {
        if (rawSpawn.type === 'pokemon') {
          const processed = processSpawnEntry(rawSpawn, presets, file);
          spawns.push(processed);
        }
      }
    } catch (e) {
      console.warn(`Failed to parse spawn file ${file}:`, e);
    }
  }

  console.log(`Processed ${spawns.length} spawn entries`);
  return spawns;
}

// Extract unique biomes from all spawns
function extractBiomes(spawns: SpawnEntry[], biomeTags: Record<string, string[]>): string[] {
  const biomeSet = new Set<string>();

  for (const spawn of spawns) {
    // Collect biomes from conditions
    for (const biome of spawn.conditions.biomes || []) {
      if (biome.startsWith('#')) {
        // It's a tag - add the tag itself for reference
        biomeSet.add(biome);
      } else {
        biomeSet.add(biome);
      }
    }
    // Also from anticonditions
    for (const biome of spawn.anticonditions.biomes || []) {
      if (biome.startsWith('#')) {
        biomeSet.add(biome);
      } else {
        biomeSet.add(biome);
      }
    }
  }

  return Array.from(biomeSet).sort();
}

// Extract unique Pokemon names
function extractPokemon(spawns: SpawnEntry[]): string[] {
  const pokemonSet = new Set<string>();

  for (const spawn of spawns) {
    pokemonSet.add(spawn.pokemon);
  }

  return Array.from(pokemonSet).sort();
}

// Main function
function main() {
  console.log('Starting spawn data processing...\n');

  // Load presets
  const presets = loadPresets();

  // Load biome tags
  const biomeTags = loadBiomeTags();

  // Parse spawn files
  const spawns = parseSpawnFiles(presets);

  // Extract unique values
  const biomes = extractBiomes(spawns, biomeTags);
  const pokemon = extractPokemon(spawns);

  console.log(`\nUnique biomes/tags: ${biomes.length}`);
  console.log(`Unique Pokemon: ${pokemon.length}`);

  // Create output data
  const outputData: ProcessedSpawnData = {
    spawns,
    biomes,
    biomeTags,
    pokemon,
    presets
  };

  // Ensure output directory exists
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  // Write output
  const outputPath = path.join(OUTPUT_DIR, 'spawns.json');
  fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2));
  console.log(`\nWrote output to ${outputPath}`);

  // Also write a minified version for production
  const minifiedPath = path.join(OUTPUT_DIR, 'spawns.min.json');
  fs.writeFileSync(minifiedPath, JSON.stringify(outputData));
  console.log(`Wrote minified output to ${minifiedPath}`);

  // Print some stats
  console.log('\n--- Statistics ---');
  console.log(`Total spawn entries: ${spawns.length}`);
  console.log(`Common: ${spawns.filter(s => s.bucket === 'common').length}`);
  console.log(`Uncommon: ${spawns.filter(s => s.bucket === 'uncommon').length}`);
  console.log(`Rare: ${spawns.filter(s => s.bucket === 'rare').length}`);
  console.log(`Ultra-rare: ${spawns.filter(s => s.bucket === 'ultra-rare').length}`);
}

main();
