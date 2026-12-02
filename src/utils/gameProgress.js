import { supabase } from '../services/supabase';

// Adapter AsyncStorage dengan fallback in-memory untuk test environment
let AsyncStorageInstance;
try {
  AsyncStorageInstance = require('@react-native-async-storage/async-storage');
  if (AsyncStorageInstance && AsyncStorageInstance.default) {
    AsyncStorageInstance = AsyncStorageInstance.default;
  }
} catch (_) {
  const store = new Map();
  AsyncStorageInstance = {
    getItem: async (key) => store.get(key) || null,
    setItem: async (key, value) => {
      store.set(key, value);
      return null;
    },
    removeItem: async (key) => {
      store.delete(key);
      return null;
    },
  };
}

const STORAGE_KEY_PREFIX = '@mangkicode_game_progress_v1_';

let levelStarsStore = {};
let syncedRemoteStars = {};
let currentUserKey = null;

function getStorageKey(userId) {
  return `${STORAGE_KEY_PREFIX}${userId || 'guest'}`;
}

function ensureUserScope(userId) {
  const nextKey = userId || 'guest';
  if (currentUserKey !== nextKey) {
    levelStarsStore = {};
    syncedRemoteStars = {};
    currentUserKey = nextKey;
    return true;
  }
  return false;
}

async function loadLocalStars(userId) {
  try {
    const raw = await AsyncStorageInstance.getItem(getStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    console.warn('Gagal memuat progres game lokal:', err.message);
    return {};
  }
}

async function persistLocalStars(userId, starsMap) {
  try {
    await AsyncStorageInstance.setItem(
      getStorageKey(userId),
      JSON.stringify(starsMap)
    );
  } catch (err) {
    console.warn('Gagal menyimpan progres game lokal:', err.message);
  }
}

export function getLevelStarsMap() {
  return { ...levelStarsStore };
}

export function getTotalStars() {
  return Object.values(levelStarsStore).reduce((sum, s) => sum + (Number(s) || 0), 0);
}

export function getUnlockedMaxLevel(totalLevels = 6) {
  const completedIds = Object.keys(levelStarsStore)
    .filter((id) => Number(levelStarsStore[id]) > 0)
    .map(Number);
  if (completedIds.length === 0) return 1;
  const highestCompleted = Math.max(...completedIds);
  return Math.min(highestCompleted + 1, totalLevels);
}

export function resetGameProgressMemory() {
  levelStarsStore = {};
  syncedRemoteStars = {};
  currentUserKey = null;
}

/**
 * Menyinkronkan progres bintang permainan dari penyimpanan lokal (AsyncStorage)
 * dan Supabase (`user_game_progress`), menggabungkan nilai bintang terbaik.
 */
export async function syncGameProgressFromSupabase(userIdOverride = null) {
  try {
    let userId = userIdOverride;
    if (!userId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      userId = user?.id || null;
    }

    ensureUserScope(userId);

    // 1. Muat cache lokal user agar bintang tidak pernah hilang walau offline / tabel belum siap
    const localMap = await loadLocalStars(userId);
    const mergedMap = { ...levelStarsStore };

    Object.entries(localMap).forEach(([lvlId, stars]) => {
      const numStars = Number(stars) || 0;
      if (numStars > 0) {
        mergedMap[lvlId] = Math.max(mergedMap[lvlId] || 0, numStars);
      }
    });

    levelStarsStore = mergedMap;

    if (!userId) {
      return getLevelStarsMap();
    }

    // 2. Ambil progres dari Supabase dan gabungkan (tidak menimpa bintang lokal yang lebih tinggi)
    const { data, error } = await supabase
      .from('user_game_progress')
      .select('level_id, stars')
      .eq('user_id', userId);

    if (error) {
      console.warn('Gagal mengambil progres dari Supabase:', error.message);
      return getLevelStarsMap();
    }

    const remoteMap = {};
    (data || []).forEach((row) => {
      remoteMap[row.level_id] = Number(row.stars) || 0;
      mergedMap[row.level_id] = Math.max(
        mergedMap[row.level_id] || 0,
        Number(row.stars) || 0
      );
    });

    syncedRemoteStars = remoteMap;
    levelStarsStore = mergedMap;
    await persistLocalStars(userId, mergedMap);

    // 3. Jika ada bintang lokal yang belum tersinkron ke Supabase, kirimkan ke Supabase
    const pendingUpserts = Object.entries(mergedMap)
      .filter(([lvlId, stars]) => Number(stars) > (remoteMap[lvlId] || 0))
      .map(([lvlId, stars]) => ({
        user_id: userId,
        level_id: Number(lvlId),
        stars: Number(stars),
        updated_at: new Date().toISOString(),
      }));

    if (pendingUpserts.length > 0) {
      const { error: syncErr } = await supabase
        .from('user_game_progress')
        .upsert(pendingUpserts, { onConflict: 'user_id,level_id' });

      if (!syncErr) {
        pendingUpserts.forEach((item) => {
          syncedRemoteStars[item.level_id] = item.stars;
        });
      }
    }

    return getLevelStarsMap();
  } catch (err) {
    console.warn('Error syncGameProgressFromSupabase:', err.message);
    return getLevelStarsMap();
  }
}

/**
 * Menyimpan perolehan bintang untuk sebuah level ke memori, AsyncStorage, dan Supabase.
 */
export async function saveLevelStars(levelId, starsEarned) {
  const numericStars = Math.max(0, Math.min(3, Number(starsEarned) || 0));

  let userId = null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id || null;
  } catch (_) {}

  const scopeChanged = ensureUserScope(userId);
  if (scopeChanged || Object.keys(levelStarsStore).length === 0) {
    const localMap = await loadLocalStars(userId);
    Object.entries(localMap).forEach(([lvlId, stars]) => {
      levelStarsStore[lvlId] = Math.max(levelStarsStore[lvlId] || 0, Number(stars) || 0);
    });
  }

  const prevStars = levelStarsStore[levelId] || 0;
  const bestStars = Math.max(prevStars, numericStars);

  levelStarsStore[levelId] = bestStars;
  await persistLocalStars(userId, levelStarsStore);

  if (!userId) return getLevelStarsMap();

  const remoteStars = syncedRemoteStars[levelId] || 0;
  if (bestStars <= remoteStars) {
    return getLevelStarsMap();
  }

  try {
    const { error } = await supabase.from('user_game_progress').upsert(
      {
        user_id: userId,
        level_id: Number(levelId),
        stars: bestStars,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,level_id' }
    );

    if (error) {
      console.warn('Gagal menyimpan bintang ke Supabase:', error.message);
    } else {
      syncedRemoteStars[levelId] = bestStars;
    }
  } catch (err) {
    console.warn('Error saveLevelStars:', err.message);
  }

  return getLevelStarsMap();
}
