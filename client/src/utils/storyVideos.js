// Mapping of story slugs to video files in public/Quranic Stories/
export const STORY_VIDEO_MAP = {
  "hazrat-ayub-as": "/Quranic Stories/Hazrat Ayub As.mp4",
  "hazrat-ibrahim-and-fire": "/Quranic Stories/Hazrat Ibrahim As 01.mp4",
  "hazrat-ibrahim-s-journey-to-arab": "/Quranic Stories/Hazrat Ibrahim As 02.mp4",
  "hazrat-ibrahim-s-construction-of-kaaba-and-hajj": "/Quranic Stories/Hazrat Ibrahim As 03.mp4",
  "hazrat-khizar": "/Quranic Stories/Hazrat Khizar As.mp4",
  "hazrat-musa-as-1-and-kind-hearted-queen": "/Quranic Stories/Hazrat Musa As P1.mp4",
  "hazrat-musa-as-2-journey-to-madyan": "/Quranic Stories/Hazrat Musa A.S P2.mp4",
  "hazrat-musa-as-3-and-koh-e-toor": "/Quranic Stories/Hazrat Musa As P3.mp4",
  "hazrat-musa-as-4-and-firoun": "/Quranic Stories/Hazrat Musa As P4.mp4",
  "hazrat-shoaib-as": "/Quranic Stories/Hazrat Shoaib As.mp4",
  "hazrat-suleman-as-and-ants-valley": "/Quranic Stories/Hazrat Suleman 01.mp4",
  "hazrat-suleman-as-and-jinn": "/Quranic Stories/Hazrat Suleman As 02.mp4",
  "hazrat-suleman-as-and-malika-saba": "/Quranic Stories/Hazrat Suleman As 03.mp4",
  "hazrat-uzair-as": "/Quranic Stories/Hazrat Uzair As.mp4",
  "hazrat-yousaf-and-brothers-p1": "/Quranic Stories/Hazrat Yousuf As 01.mp4",
  "hazrat-yousaf-and-prisoners-p2": "/Quranic Stories/Hazrat Yousaf As P2.mp4",
  "hazrat-yousaf-p3-reality-of-dream": "/Quranic Stories/Hazrat Yousuf As P3.mp4",
  "hazrat-yunus-as": "/Quranic Stories/Hazrat Yunus As.mp4",
  "hazrat-zulqarnain": "/Quranic Stories/Hazrat Zulqarnain.mp4",
  "people-of-cave": "/Quranic Stories/People Of Cave.mp4",
  "qaroon-s-teasure": "/Quranic Stories/Qaroon Treasures.mp4",
  "story-of-hazrat-hood": "/Quranic Stories/Hazrat Hood As.mp4",
  "story-of-hazrat-nooh-as": "/Quranic Stories/Hazrat Nooh As.mp4",
  "story-of-hazrat-saleh-as": "/Quranic Stories/Hazrat Saleh As.mp4",
  "story-of-hazrat-zakariya-as": "/Quranic Stories/Hazrat Zakriya A.S.mp4",
  "story-of-two-gardens": "/Quranic Stories/Story Of Two Gardens.mp4",
  "taloot-and-hazrat-daood": "/Quranic Stories/Taloot & Hazrat Daood.mp4",
  "hakeem-luqman-s-advice": "/Quranic Stories/Hakeem Luqman's Advice.mp4",
  "hazrat-esa-s-miracles": "/Quranic Stories/Hazrat Esa As.mp4"
};

/**
 * Returns the video URL for a given story object or slug.
 * Returns null if no video is available for that story.
 */
export function getStoryVideoUrl(story) {
  if (!story) return null;
  
  if (typeof story === 'string') {
    return STORY_VIDEO_MAP[story] || null;
  }
  
  // 1. Direct slug lookup
  if (story.slug && STORY_VIDEO_MAP[story.slug]) {
    return STORY_VIDEO_MAP[story.slug];
  }

  // 2. Direct ID lookup if defined
  if (story.id && STORY_VIDEO_MAP[story.id]) {
    return STORY_VIDEO_MAP[story.id];
  }

  // 3. Fallback fuzzy title matching
  const title = (story.englishTitle || story.title || "").toLowerCase();
  for (const [key, videoPath] of Object.entries(STORY_VIDEO_MAP)) {
    const keyClean = key.replace(/-/g, " ");
    if (title.length > 3 && (title.includes(keyClean) || keyClean.includes(title))) {
      return videoPath;
    }
  }

  return null;
}
