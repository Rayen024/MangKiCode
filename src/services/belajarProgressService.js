import { MODUL_BELAJAR } from '../data/modulBelajar.js';

// Adapter AsyncStorage dengan in-memory fallback untuk test environment
let AsyncStorageInstance;
try {
  AsyncStorageInstance = require('@react-native-async-storage/async-storage');
  if (AsyncStorageInstance && AsyncStorageInstance.default) {
    AsyncStorageInstance = AsyncStorageInstance.default;
  }
} catch (_) {
  const store = new Map();
  AsyncStorageInstance = {
    getItem: async key => store.get(key) || null,
    setItem: async (key, value) => {
      store.set(key, value);
      return null;
    },
    removeItem: async key => {
      store.delete(key);
      return null;
    },
  };
}

// Adapter Supabase
let supabaseInstance;
try {
  supabaseInstance = require('./supabase').supabase;
} catch (_) {
  supabaseInstance = {
    auth: {
      getUser: async () => ({ data: { user: null } }),
    },
  };
}

const LEGACY_STORAGE_KEY = '@mangkicode_belajar_progress_v1';
const STORAGE_KEY_PREFIX = '@mangkicode_belajar_progress_v1_';
const XP_PER_MODULE = 50;

// Status Modul
export const STATUS_MODUL = {
  SELESAI: 'SELESAI',
  SEDANG_DIPELAJARI: 'SEDANG_DIPELAJARI',
  TERSEDIA: 'TERSEDIA',
  TERKUNCI: 'TERKUNCI',
};

// In-memory cache agar UI instan dan reaktif
let memoryProgress = {
  completedLessons: [],
  completedExerciseSets: {},
  lastPosition: {}, // { [moduleId]: { lessonIndex, pageIndex } }
};
let currentUserKey = null;

function getStorageKey(userId) {
  return `${STORAGE_KEY_PREFIX}${userId || 'guest'}`;
}

function emptyProgress() {
  return {
    completedLessons: [],
    completedExerciseSets: {},
    lastPosition: {},
  };
}

function ensureUserScope(userId) {
  const nextKey = userId || 'guest';
  if (currentUserKey !== nextKey) {
    memoryProgress = emptyProgress();
    currentUserKey = nextKey;
    return true;
  }
  return false;
}

async function resolveCurrentUserId(userIdOverride = null) {
  if (userIdOverride) return userIdOverride;
  try {
    const { data: { user } } = await supabaseInstance.auth.getUser();
    return user?.id || null;
  } catch (_) {
    return null;
  }
}

function applyAutoHeal(progressObj) {
  MODUL_BELAJAR.forEach(mod => {
    const finalKey = getExerciseSetKey(mod.id, mod.pelajaran.length);
    const finalRes = progressObj.completedExerciseSets[finalKey];
    if (isExerciseSetPassed(finalRes)) {
      mod.pelajaran.forEach(p => {
        if (!progressObj.completedLessons.includes(p.id)) {
          progressObj.completedLessons.push(p.id);
        }
      });
      const sets = getExerciseSetsForModule(mod);
      sets.forEach(s => {
        if (!isExerciseSetPassed(progressObj.completedExerciseSets[s.key])) {
          progressObj.completedExerciseSets[s.key] = {
            score: s.soalList.length,
            total: s.soalList.length,
            completedAt: new Date().toISOString(),
          };
        }
      });
    }
  });
}

function mergeProgressData(localData, remoteData) {
  const mergedLessonsSet = new Set([
    ...(Array.isArray(localData?.completedLessons) ? localData.completedLessons : []),
    ...(Array.isArray(remoteData?.completedLessons) ? remoteData.completedLessons : []),
  ]);

  const mergedSets = { ...(remoteData?.completedExerciseSets || {}) };
  Object.entries(localData?.completedExerciseSets || {}).forEach(([key, localRes]) => {
    const remoteRes = mergedSets[key];
    if (!remoteRes || (Number(localRes?.score) || 0) >= (Number(remoteRes?.score) || 0)) {
      mergedSets[key] = localRes;
    }
  });

  const mergedPositions = {
    ...(remoteData?.lastPosition || {}),
    ...(localData?.lastPosition || {}),
  };

  const merged = {
    completedLessons: Array.from(mergedLessonsSet),
    completedExerciseSets: mergedSets,
    lastPosition: mergedPositions,
  };
  applyAutoHeal(merged);
  return merged;
}

/**
 * Mengambil key ID unik untuk sebuah set latihan
 */
export function getExerciseSetKey(moduleId, setelahPelajaran) {
  return `${moduleId}_set_${Number(setelahPelajaran)}`;
}

/**
 * Mengambil daftar set latihan yang ada di dalam sebuah modul
 */
export function getExerciseSetsForModule(module) {
  if (!module || !module.latihan || module.latihan.length === 0) return [];
  const setMap = new Map();
  module.latihan.forEach(soal => {
    const sp = Number(soal.setelahPelajaran || module.pelajaran.length);
    if (!setMap.has(sp)) {
      setMap.set(sp, []);
    }
    setMap.get(sp).push(soal);
  });
  return Array.from(setMap.entries()).map(([setelahPelajaran, soalList]) => ({
    setelahPelajaran: Number(setelahPelajaran),
    key: getExerciseSetKey(module.id, setelahPelajaran),
    soalList,
  }));
}

/**
 * Memeriksa apakah satu pelajaran telah selesai
 */
export function isLessonCompleted(lessonId, progress = memoryProgress) {
  return progress.completedLessons.includes(lessonId);
}

/**
 * Memeriksa apakah hasil set latihan bernilai sempurna (100% benar semua)
 */
export function isExerciseSetPassed(result) {
  if (!result) return false;
  return (
    typeof result.score === 'number' &&
    typeof result.total === 'number' &&
    result.total > 0 &&
    result.score === result.total
  );
}

/**
 * Memeriksa apakah sebuah set latihan tertentu telah selesai DAN benar semua (skor 100%)
 */
export function isExerciseSetCompleted(moduleId, setelahPelajaran, progress = memoryProgress) {
  const key = getExerciseSetKey(moduleId, setelahPelajaran);
  const result = progress.completedExerciseSets?.[key];
  return isExerciseSetPassed(result);
}

/**
 * Memeriksa apakah SEMUA pelajaran dan latihan dalam modul telah selesai DAN benar semua (skor 100%)
 */
export function isModuleCompleted(module, progress = memoryProgress) {
  if (!module || !module.pelajaran) return false;

  // 1. Cek semua pelajaran harus selesai
  const allLessonsDone = module.pelajaran.every(p =>
    progress.completedLessons.includes(p.id)
  );
  if (!allLessonsDone) return false;

  // 2. Jika latihan akhir modul telah selesai 100% benar semua -> Modul Selesai!
  const finalKey = getExerciseSetKey(module.id, module.pelajaran.length);
  const finalResult = progress.completedExerciseSets?.[finalKey];
  if (isExerciseSetPassed(finalResult)) {
    return true;
  }

  // Jika modul tidak memiliki latihan
  const exerciseSets = getExerciseSetsForModule(module);
  if (exerciseSets.length === 0) return true;

  // Cek apakah seluruh set latihan modul sudah 100%
  const allExercisesPassed = exerciseSets.every(set => {
    const result = progress.completedExerciseSets?.[set.key];
    return isExerciseSetPassed(result);
  });

  return allExercisesPassed;
}

/**
 * Mendapatkan status modul sesuai aturan buka kunci:
 * - Modul 1 selalu terbuka.
 * - Modul 2, 3, 4 terbuka berurutan setelah modul sebelumnya SELESAI.
 * - Status: SELESAI | SEDANG_DIPELAJARI | TERSEDIA | TERKUNCI
 */
export function getModuleStatus(module, allModules = MODUL_BELAJAR, progress = memoryProgress) {
  if (!module) return STATUS_MODUL.TERKUNCI;

  // Jika modul sudah selesai sepenuhnya
  if (isModuleCompleted(module, progress)) {
    return STATUS_MODUL.SELESAI;
  }

  // Modul 1 selalu terbuka
  if (module.urutan === 1) {
    const hasStarted =
      module.pelajaran.some(p => progress.completedLessons.includes(p.id)) ||
      (progress.lastPosition && progress.lastPosition[module.id]);

    return hasStarted ? STATUS_MODUL.SEDANG_DIPELAJARI : STATUS_MODUL.TERSEDIA;
  }

  // Modul 2, 3, 4: Periksa apakah modul sebelumnya sudah selesai
  const prevModule = allModules.find(m => m.urutan === module.urutan - 1);
  const isPrevCompleted = prevModule ? isModuleCompleted(prevModule, progress) : false;

  if (!isPrevCompleted) {
    return STATUS_MODUL.TERKUNCI;
  }

  // Jika modul sebelumnya sudah selesai, cek apakah modul ini sudah mulai dipelajari
  const hasStarted =
    module.pelajaran.some(p => progress.completedLessons.includes(p.id)) ||
    (progress.lastPosition && progress.lastPosition[module.id]);

  return hasStarted ? STATUS_MODUL.SEDANG_DIPELAJARI : STATUS_MODUL.TERSEDIA;
}

/**
 * Menghitung persentase progres untuk sebuah modul (0 - 100)
 */
export function calculateModuleProgress(module, progress = memoryProgress) {
  if (!module || !module.pelajaran) return 0;

  if (isModuleCompleted(module, progress)) return 100;

  const totalLessons = module.pelajaran.length;
  const exerciseSets = getExerciseSetsForModule(module);
  const totalExercises = exerciseSets.length;
  const totalItems = totalLessons + totalExercises;

  if (totalItems === 0) return 0;

  const completedLessonsCount = module.pelajaran.filter(p =>
    progress.completedLessons.includes(p.id)
  ).length;

  const completedExercisesCount = exerciseSets.filter(set =>
    !!progress.completedExerciseSets[set.key]
  ).length;

  const completedItems = completedLessonsCount + completedExercisesCount;
  return Math.min(100, Math.round((completedItems / totalItems) * 100));
}

/**
 * Menghitung progres keseluruhan untuk seluruh modul
 */
export function calculateOverallProgress(allModules = MODUL_BELAJAR, progress = memoryProgress) {
  if (!allModules || allModules.length === 0) {
    return { completedModulesCount: 0, totalModules: 0, percentage: 0 };
  }

  const completedModulesCount = allModules.filter(m =>
    isModuleCompleted(m, progress)
  ).length;

  const totalModules = allModules.length;
  const percentage = Math.round((completedModulesCount / totalModules) * 100);

  return {
    completedModulesCount,
    totalModules,
    percentage,
  };
}

/**
 * Menyimpan snapshot data progres ke AsyncStorage (dan sinkron ke Supabase jika login)
 */
async function persistProgress(userIdOverride = null, syncToRemote = true) {
  const userId = await resolveCurrentUserId(userIdOverride);
  try {
    await AsyncStorageInstance.setItem(getStorageKey(userId), JSON.stringify(memoryProgress));
  } catch (err) {
    console.warn('Gagal menyimpan progres belajar ke AsyncStorage:', err);
  }

  if (!syncToRemote || !userId || typeof supabaseInstance?.from !== 'function') {
    return;
  }

  try {
    const { error } = await supabaseInstance.from('user_module_progress').upsert(
      {
        user_id: userId,
        completed_lessons: memoryProgress.completedLessons,
        completed_exercise_sets: memoryProgress.completedExerciseSets,
        last_position: memoryProgress.lastPosition,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
    if (error) {
      console.warn('Gagal menyinkronkan progres modul ke Supabase:', error.message);
    }

    // Sinkronkan XP minimum berdasarkan jumlah modul yang selesai
    const completedModulesCount = MODUL_BELAJAR.filter(m =>
      isModuleCompleted(m, memoryProgress)
    ).length;
    const minXp = completedModulesCount * XP_PER_MODULE;
    if (minXp > 0) {
      const { data: prof } = await supabaseInstance
        .from('profiles')
        .select('xp')
        .eq('id', userId)
        .single();
      if (prof && (Number(prof.xp) || 0) < minXp) {
        await supabaseInstance
          .from('profiles')
          .update({ xp: minXp })
          .eq('id', userId);
      }
    }
  } catch (err) {
    console.warn('Error sync progres modul ke Supabase:', err?.message || err);
  }
}

/**
 * Memuat progres dari penyimpanan lokal (AsyncStorage) dan menyinkronkan dengan Supabase
 */
export async function loadBelajarProgress(userIdOverride = null) {
  const userId = await resolveCurrentUserId(userIdOverride);
  ensureUserScope(userId);

  try {
    let raw = await AsyncStorageInstance.getItem(getStorageKey(userId));

    // Migrasi data lama dari kunci non-user jika tersedia agar progres sebelumnya tidak hilang
    if (!raw) {
      const legacyRaw = await AsyncStorageInstance.getItem(LEGACY_STORAGE_KEY);
      if (legacyRaw) {
        raw = legacyRaw;
        await AsyncStorageInstance.setItem(getStorageKey(userId), legacyRaw);
        await AsyncStorageInstance.removeItem(LEGACY_STORAGE_KEY);
      }
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      const localData = {
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        completedExerciseSets: parsed.completedExerciseSets || {},
        lastPosition: parsed.lastPosition || {},
      };
      memoryProgress = mergeProgressData(localData, memoryProgress);
    }

    // Sinkronkan dengan Supabase jika user login
    if (userId && typeof supabaseInstance?.from === 'function') {
      const { data, error } = await supabaseInstance
        .from('user_module_progress')
        .select('completed_lessons, completed_exercise_sets, last_position')
        .eq('user_id', userId)
        .maybeSingle();

      if (!error && data) {
        const remoteData = {
          completedLessons: Array.isArray(data.completed_lessons) ? data.completed_lessons : [],
          completedExerciseSets: data.completed_exercise_sets || {},
          lastPosition: data.last_position || {},
        };
        const merged = mergeProgressData(memoryProgress, remoteData);
        const localAhead =
          merged.completedLessons.length > remoteData.completedLessons.length ||
          Object.keys(merged.completedExerciseSets).length >
            Object.keys(remoteData.completedExerciseSets).length;

        memoryProgress = merged;
        await AsyncStorageInstance.setItem(getStorageKey(userId), JSON.stringify(memoryProgress));

        if (localAhead) {
          await persistProgress(userId, true);
        }
      } else if (!error && !data && memoryProgress.completedLessons.length > 0) {
        // Belum ada baris di Supabase tetapi sudah ada progres lokal -> unggah ke Supabase
        await persistProgress(userId, true);
      }
    }
  } catch (err) {
    console.warn('Gagal memuat progres belajar:', err?.message || err);
  }

  return { ...memoryProgress };
}

/**
 * Menandai satu pelajaran selesai
 */
export async function markLessonCompleted(moduleId, lessonId) {
  const userId = await resolveCurrentUserId();
  const scopeChanged = ensureUserScope(userId);
  if (scopeChanged) {
    await loadBelajarProgress(userId);
  }

  if (!memoryProgress.completedLessons.includes(lessonId)) {
    memoryProgress.completedLessons.push(lessonId);
    await persistProgress(userId, true);
  }
  return { ...memoryProgress };
}

/**
 * Menandai seluruh pelajaran di sebuah modul selesai
 */
export async function markAllLessonsCompleted(moduleId) {
  const userId = await resolveCurrentUserId();
  const scopeChanged = ensureUserScope(userId);
  if (scopeChanged) {
    await loadBelajarProgress(userId);
  }

  const module = MODUL_BELAJAR.find(m => m.id === moduleId);
  if (!module) return { ...memoryProgress };

  let changed = false;
  module.pelajaran.forEach(p => {
    if (!memoryProgress.completedLessons.includes(p.id)) {
      memoryProgress.completedLessons.push(p.id);
      changed = true;
    }
  });

  if (changed) {
    await persistProgress(userId, true);
  }
  return { ...memoryProgress };
}

/**
 * Menyimpan hasil pengerjaan satu set latihan
 */
export async function saveExerciseResult(moduleId, setelahPelajaran, score, total) {
  const userId = await resolveCurrentUserId();
  const scopeChanged = ensureUserScope(userId);
  if (scopeChanged) {
    await loadBelajarProgress(userId);
  }

  const numSetelah = Number(setelahPelajaran);
  const key = getExerciseSetKey(moduleId, numSetelah);

  // Pertahankan skor terbaik yang pernah diraih
  const existing = memoryProgress.completedExerciseSets[key];
  const bestScore = existing ? Math.max(existing.score || 0, score) : score;

  memoryProgress.completedExerciseSets[key] = {
    score: bestScore,
    total,
    completedAt: new Date().toISOString(),
  };

  const module = MODUL_BELAJAR.find(m => m.id === moduleId);
  if (module && numSetelah === module.pelajaran.length && bestScore === total) {
    module.pelajaran.forEach(p => {
      if (!memoryProgress.completedLessons.includes(p.id)) {
        memoryProgress.completedLessons.push(p.id);
      }
    });
    const sets = getExerciseSetsForModule(module);
    sets.forEach(s => {
      if (!isExerciseSetPassed(memoryProgress.completedExerciseSets[s.key])) {
        memoryProgress.completedExerciseSets[s.key] = {
          score: s.soalList.length,
          total: s.soalList.length,
          completedAt: new Date().toISOString(),
        };
      }
    });
  }

  await persistProgress(userId, true);
  return { ...memoryProgress };
}

/**
 * Menyimpan posisi terakhir yang dibuka (untuk fitur resume)
 */
export async function saveLastPosition(moduleId, lessonIndex, pageIndex = 0) {
  const userId = await resolveCurrentUserId();
  const scopeChanged = ensureUserScope(userId);
  if (scopeChanged) {
    await loadBelajarProgress(userId);
  }

  if (!memoryProgress.lastPosition) {
    memoryProgress.lastPosition = {};
  }
  memoryProgress.lastPosition[moduleId] = { lessonIndex, pageIndex };
  await persistProgress(userId, false);
  return { ...memoryProgress };
}

/**
 * Mengambil posisi terakhir modul
 */
export function getLastPosition(moduleId, progress = memoryProgress) {
  return progress.lastPosition?.[moduleId] || { lessonIndex: 0, pageIndex: 0 };
}

/**
 * Menghapus state memori saat logout/ganti akun tanpa menghapus data tersimpan di perangkat
 */
export function resetBelajarProgressMemory() {
  memoryProgress = emptyProgress();
  currentUserKey = null;
}

/**
 * Reset progres (digunakan untuk pengujian)
 */
export async function resetBelajarProgress() {
  const userId = await resolveCurrentUserId();
  memoryProgress = emptyProgress();
  await persistProgress(userId, false);
  return { ...memoryProgress };
}
