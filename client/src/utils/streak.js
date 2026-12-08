import { updateUserProfile } from '../services/profile';

/**
 * Automatically calculates, updates, and syncs daily activity streak.
 * @param {Object} user - Supabase auth user object
 * @param {Object} profile - User profile object
 * @param {Function} refreshProfileFn - Context refresh function
 */
export const checkAndUpdateStreak = async (user, profile, refreshProfileFn) => {
  if (!user) return;

  try {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    const localLastActive = localStorage.getItem(`lastActiveDate_${user.id}`);
    const lastActiveDate = profile?.lastActiveDate || localLastActive;

    // If already active today, do nothing
    if (lastActiveDate === today) {
      return;
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const localStreak = Number(localStorage.getItem(`userStreak_${user.id}`) || 0);
    const currentStreak = Math.max(profile?.streak || 0, localStreak);

    let newStreak = 1;
    if (lastActiveDate === yesterdayStr) {
      newStreak = currentStreak + 1; // Maintained streak!
    } else if (!lastActiveDate) {
      newStreak = Math.max(1, currentStreak); // First activity or initialization
    }

    // Store in localStorage immediately for zero-lag UI
    localStorage.setItem(`lastActiveDate_${user.id}`, today);
    localStorage.setItem(`userStreak_${user.id}`, newStreak.toString());

    // Sync to Supabase database
    await updateUserProfile(user.id, {
      streak: newStreak,
      lastActiveDate: today
    });

    if (refreshProfileFn) {
      refreshProfileFn();
    }
  } catch (err) {
    console.error("Failed to update streak:", err);
  }
};
