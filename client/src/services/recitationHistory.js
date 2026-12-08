import { supabase } from '../supabase/supabaseClient';

/**
 * Recitation history persistence (Phase 2).
 *
 * Writes graded PracticeRecitation attempts to two Supabase tables:
 *   recitation_attempts  - one row per graded attempt
 *   recitation_mistakes  - one row per incorrect word in that attempt
 * (see supabase/migrations/20261203_recitation_history.sql)
 *
 * Every function in this module is fail-silent: it never throws, so a
 * history problem can never break the child's result screen or block
 * the reading flow. Reads return [] / empty stats on error (including
 * when the migration has not been run yet).
 */

const isWordCorrect = (w) => (w.matched !== undefined ? w.matched : w.correct);

/**
 * Save one graded attempt and its incorrect words.
 * Fire-and-forget: callers should not await this in a way that delays UI.
 *
 * @param {Object} params
 * @param {string} params.userId
 * @param {number} params.surahNumber
 * @param {number} params.ayahNumber
 * @param {number} params.score - 0..100 accuracy score from the AI engine
 * @param {Array}  params.words - per-word results ({ word, correct/matched, issue, letter, note })
 * @param {boolean} [params.peeked] - true if Hide & Recite peek was used for this attempt
 */
export const saveRecitationAttempt = async ({ userId, surahNumber, ayahNumber, score, words, peeked = false }) => {
  try {
    if (!userId || !Array.isArray(words) || words.length === 0) return;

    const totalWords = words.length;
    const correctWords = words.filter(isWordCorrect).length;

    const { data: attempt, error: attemptError } = await supabase
      .from('recitation_attempts')
      .insert({
        user_id: userId,
        surah_number: surahNumber,
        ayah_number: ayahNumber,
        score: typeof score === 'number' ? Math.round(score) : 0,
        total_words: totalWords,
        correct_words: correctWords,
        peeked: !!peeked,
      })
      .select('id')
      .single();

    if (attemptError) throw attemptError;

    const mistakes = words
      .filter((w) => !isWordCorrect(w))
      .map((w) => ({
        attempt_id: attempt.id,
        user_id: userId,
        word: w.word,
        issue: w.issue || 'incorrect',
        letter: w.letter || null,
        note: w.note || null,
      }));

    if (mistakes.length > 0) {
      const { error: mistakesError } = await supabase
        .from('recitation_mistakes')
        .insert(mistakes);
      if (mistakesError) throw mistakesError;
    }
  } catch (err) {
    // Silent by design — history is a bonus, never a blocker.
    console.warn('[recitationHistory] Failed to save attempt (non-blocking):', err?.message || err);
  }
};

/**
 * Fetch the most recent graded attempts for a user.
 * @returns {Promise<Array>} attempts, newest first ([] on error)
 */
export const getRecitationAttempts = async (userId, limit = 50) => {
  try {
    if (!userId) return [];
    const { data, error } = await supabase
      .from('recitation_attempts')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn('[recitationHistory] Failed to load attempts:', err?.message || err);
    return [];
  }
};

/**
 * Aggregate a user's mistakes into "weak spot" stats.
 * Aggregation is done client-side over the most recent mistakes so no
 * database views/RPCs are required.
 *
 * @returns {Promise<{totalMistakes:number, byIssue:Array<{issue:string,count:number}>, byLetter:Array<{letter:string,count:number}>}>}
 */
export const getMistakeStats = async (userId, limit = 1000) => {
  const empty = { totalMistakes: 0, byIssue: [], byLetter: [] };
  try {
    if (!userId) return empty;
    const { data, error } = await supabase
      .from('recitation_mistakes')
      .select('issue, letter')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    if (error) throw error;

    const rows = data || [];
    const issueCounts = new Map();
    const letterCounts = new Map();
    for (const row of rows) {
      const issue = row.issue || 'incorrect';
      issueCounts.set(issue, (issueCounts.get(issue) || 0) + 1);
      if (row.letter) {
        letterCounts.set(row.letter, (letterCounts.get(row.letter) || 0) + 1);
      }
    }

    const toSortedArray = (map, key) =>
      [...map.entries()]
        .map(([value, count]) => ({ [key]: value, count }))
        .sort((a, b) => b.count - a.count);

    return {
      totalMistakes: rows.length,
      byIssue: toSortedArray(issueCounts, 'issue'),
      byLetter: toSortedArray(letterCounts, 'letter'),
    };
  } catch (err) {
    console.warn('[recitationHistory] Failed to load mistake stats:', err?.message || err);
    return empty;
  }
};
