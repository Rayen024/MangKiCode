const mockStorage = new Map();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key) => (mockStorage.has(key) ? mockStorage.get(key) : null)),
    setItem: jest.fn(async (key, val) => {
      mockStorage.set(key, val);
    }),
    removeItem: jest.fn(async (key) => {
      mockStorage.delete(key);
    }),
  },
}));

const mockAuthUser = { current: { id: 'user-1' } };
const mockModuleRemoteRow = { current: null };
const mockProfileXp = { current: 0 };
const mockModuleUpsertSpy = jest.fn(async () => ({ error: null }));
const mockProfileUpdateSpy = jest.fn(async () => ({ error: null }));

jest.mock('../src/services/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(async () => ({ data: { user: mockAuthUser.current } })),
    },
    from: jest.fn((table) => {
      if (table === 'user_module_progress') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: mockModuleRemoteRow.current,
                error: null,
              }),
            }),
          }),
          upsert: mockModuleUpsertSpy,
        };
      }
      if (table === 'profiles') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({
                data: { xp: mockProfileXp.current },
                error: null,
              }),
            }),
          }),
          update: (payload) => ({
            eq: async () => mockProfileUpdateSpy(payload),
          }),
        };
      }
      if (table === 'user_game_progress' || table === 'lesson_progress') {
        return {
          select: () => ({
            eq: async () => ({ data: [], error: null }),
          }),
          upsert: async () => ({ error: null }),
        };
      }
      return {
        select: () => ({ eq: async () => ({ data: [], error: null }) }),
      };
    }),
  },
}));

const {
  markAllLessonsCompleted,
  saveExerciseResult,
  loadBelajarProgress,
  resetBelajarProgressMemory,
} = require('../src/services/belajarProgressService');
const { getUserAdventureStats } = require('../src/services/progressService');
const { resetGameProgressMemory, saveLevelStars } = require('../src/utils/gameProgress');

describe('Module Progress & Profile Stats Persistence', () => {
  beforeEach(() => {
    mockStorage.clear();
    mockAuthUser.current = { id: 'user-1' };
    mockModuleRemoteRow.current = null;
    mockProfileXp.current = 0;
    mockModuleUpsertSpy.mockClear();
    mockProfileUpdateSpy.mockClear();
    resetBelajarProgressMemory();
    resetGameProgressMemory();
  });

  it('menyimpan progres modul 1 yang sudah selesai ke profil (9 pelajaran, 3 bintang modul, 50 XP)', async () => {
    await markAllLessonsCompleted('modul-1');
    await saveExerciseResult('modul-1', 9, 4, 4);

    // Simulasi app restart / reload
    resetBelajarProgressMemory();

    const stats = await getUserAdventureStats('user-1');
    expect(stats.completedLessonsCount).toBe(9);
    expect(stats.completedModulesCount).toBe(1);
    expect(stats.moduleStars).toBe(3);
    expect(stats.earnedModuleXp).toBe(50);
    expect(stats.totalStars).toBe(3);
    expect(mockModuleUpsertSpy).toHaveBeenCalled();
    expect(mockProfileUpdateSpy).toHaveBeenCalledWith({ xp: 50 });
  });

  it('menggabungkan bintang permainan (6) dan bintang modul (3) di profil', async () => {
    await saveLevelStars(1, 3);
    await saveLevelStars(2, 3);
    await markAllLessonsCompleted('modul-1');
    await saveExerciseResult('modul-1', 9, 4, 4);

    resetBelajarProgressMemory();
    resetGameProgressMemory();

    const stats = await getUserAdventureStats('user-1');
    expect(stats.gameStars).toBe(6);
    expect(stats.moduleStars).toBe(3);
    expect(stats.totalStars).toBe(9);
    expect(stats.completedLessonsCount).toBe(9);
  });

  it('memigrasikan progres belajar lama (@mangkicode_belajar_progress_v1) ke akun user saat ini', async () => {
    mockStorage.set(
      '@mangkicode_belajar_progress_v1',
      JSON.stringify({
        completedLessons: ['p-1-1', 'p-1-2'],
        completedExerciseSets: {},
        lastPosition: { 'modul-1': { lessonIndex: 1, pageIndex: 0 } },
      })
    );

    const progress = await loadBelajarProgress('user-1');
    expect(progress.completedLessons).toEqual(['p-1-1', 'p-1-2']);
    expect(mockStorage.has('@mangkicode_belajar_progress_v1')).toBe(false);
    expect(mockStorage.has('@mangkicode_belajar_progress_v1_user-1')).toBe(true);
  });
});
