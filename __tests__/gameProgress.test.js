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
const mockRemoteRows = { current: [] };
const mockRemoteError = { current: null };
const mockUpsertError = { current: null };
const mockUpsertSpy = jest.fn(async () => ({ error: mockUpsertError.current }));

jest.mock('../src/services/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn(async () => ({ data: { user: mockAuthUser.current } })),
    },
    from: jest.fn((table) => {
      if (table === 'user_game_progress') {
        return {
          select: () => ({
            eq: async () => ({
              data: mockRemoteRows.current,
              error: mockRemoteError.current,
            }),
          }),
          upsert: mockUpsertSpy,
        };
      }
      if (table === 'lesson_progress') {
        return {
          select: () => ({
            eq: async () => ({
              data: [],
              error: null,
            }),
          }),
        };
      }
      return {
        select: () => ({ eq: async () => ({ data: [], error: null }) }),
      };
    }),
  },
}));

const {
  getTotalStars,
  getLevelStarsMap,
  resetGameProgressMemory,
  saveLevelStars,
  syncGameProgressFromSupabase,
} = require('../src/utils/gameProgress');
const { getUserAdventureStats } = require('../src/services/progressService');

describe('Game Progress & Profile Stars Sync', () => {
  beforeEach(() => {
    mockStorage.clear();
    mockAuthUser.current = { id: 'user-1' };
    mockRemoteRows.current = [];
    mockRemoteError.current = null;
    mockUpsertError.current = null;
    mockUpsertSpy.mockClear();
    resetGameProgressMemory();
  });

  it('menyimpan 6 bintang dari permainan dan menampilkannya di getUserAdventureStats walau tabel Supabase belum tersedia', async () => {
    mockUpsertError.current = { message: 'relation "user_game_progress" does not exist' };
    mockRemoteError.current = { message: 'relation "user_game_progress" does not exist' };

    await saveLevelStars(1, 3);
    await saveLevelStars(2, 3);

    expect(getTotalStars()).toBe(6);

    // Simulasi restart aplikasi (memori direset)
    resetGameProgressMemory();
    expect(getTotalStars()).toBe(0);

    // Profile / Dashboard memanggil getUserAdventureStats
    const stats = await getUserAdventureStats('user-1');
    expect(stats.gameStars).toBe(6);
    expect(stats.totalStars).toBe(6);
    expect(stats.completedLessonsCount).toBe(0);
  });

  it('menggabungkan progres lokal dengan Supabase tanpa menimpa bintang yang lebih tinggi dan menyinkronkan ke atas', async () => {
    mockUpsertError.current = { message: 'offline' };
    await saveLevelStars(1, 3);
    await saveLevelStars(2, 3);

    // Sekarang online dan Supabase hanya punya level 1 (2 bintang) dan level 3 (1 bintang)
    mockUpsertError.current = null;
    mockRemoteRows.current = [
      { level_id: 1, stars: 2 },
      { level_id: 3, stars: 1 },
    ];
    resetGameProgressMemory();

    await syncGameProgressFromSupabase('user-1');

    expect(getLevelStarsMap()).toEqual({ 1: 3, 2: 3, 3: 1 });
    expect(getTotalStars()).toBe(7);
    expect(mockUpsertSpy).toHaveBeenCalledTimes(3); // 2 saat save offline (gagal) + 1 batch sync
  });

  it('memisahkan penyimpanan bintang antar akun user yang berbeda', async () => {
    await saveLevelStars(1, 3);
    await saveLevelStars(2, 3);
    expect(getTotalStars()).toBe(6);

    mockAuthUser.current = { id: 'user-2' };
    const statsUser2 = await getUserAdventureStats('user-2');
    expect(statsUser2.totalStars).toBe(0);
  });
});
