import { supabase } from './supabase';
import { getTotalStars, syncGameProgressFromSupabase } from '../utils/gameProgress';
import { MODUL_BELAJAR } from '../data/modulBelajar';
import { isModuleCompleted, loadBelajarProgress } from './belajarProgressService';

/**
 * Mengambil profil user saat ini dari Supabase profiles table
 */
export async function getUserProfile(userId) {
  try {
    if (!userId) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, avatar_url, xp, streak, last_active_date')
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  } catch (err) {
    console.warn('getUserProfile error:', err.message);
    return null;
  }
}

/**
 * Mengambil daftar lesson_id yang telah diselesaikan oleh user
 */
export async function getUserCompletedLessons(userId) {
  try {
    if (!userId) return [];

    const { data, error } = await supabase
      .from('lesson_progress')
      .select('lesson_id, completed_at')
      .eq('user_id', userId);

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn('getUserCompletedLessons error:', err.message);
    return [];
  }
}

/**
 * Menghitung jumlah bintang, pelajaran selesai, dan XP modul yang terkumpul.
 * Menggabungkan progres permainan (game), progres modul belajar, dan tabel lesson_progress.
 */
export async function getUserAdventureStats(userId) {
  try {
    const [, belajarProgress] = await Promise.all([
      syncGameProgressFromSupabase(userId),
      loadBelajarProgress(userId),
    ]);

    const gameStars = getTotalStars();
    const belajarCompletedLessons = Array.isArray(belajarProgress?.completedLessons)
      ? belajarProgress.completedLessons.length
      : 0;
    const completedModulesCount = MODUL_BELAJAR.filter((m) =>
      isModuleCompleted(m, belajarProgress)
    ).length;
    const moduleStars = completedModulesCount * 3;
    const earnedModuleXp = completedModulesCount * 50;

    if (!userId) {
      return {
        totalStars: gameStars + moduleStars,
        completedLessonsCount: belajarCompletedLessons,
        completedModulesCount,
        gameStars,
        moduleStars,
        earnedModuleXp,
      };
    }

    const { data: progress } = await supabase
      .from('lesson_progress')
      .select('lesson_id')
      .eq('user_id', userId);

    const supabaseLessonsCount = progress?.length || 0;
    const completedLessonsCount = Math.max(supabaseLessonsCount, belajarCompletedLessons);
    const totalStars = gameStars + moduleStars + supabaseLessonsCount;

    return {
      totalStars,
      completedLessonsCount,
      completedModulesCount,
      gameStars,
      moduleStars,
      earnedModuleXp,
    };
  } catch (err) {
    const fallbackStars = getTotalStars();
    return {
      totalStars: fallbackStars,
      completedLessonsCount: 0,
      completedModulesCount: 0,
      gameStars: fallbackStars,
      moduleStars: 0,
      earnedModuleXp: 0,
    };
  }
}
