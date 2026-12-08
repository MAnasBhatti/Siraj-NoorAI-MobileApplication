import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MANIFEST_FILE = path.join(__dirname, '..', 'output', 'stories-manifest.json');
const STORIES_INDEX_DIR = path.join(__dirname, '..', 'output', 'stories-index');

const urduTitlesMap = {
  "hazrat-ayub-as": "حضرت ایوب علیہ السلام کا صبر",
  "hazrat-ibrahim-and-fire": "حضرت ابراہیم علیہ السلام اور آگ",
  "hazrat-ibrahim-s-construction-of-kaaba-and-hajj": "تعمیرِ کعبہ اور پہلے حج کی دعوت",
  "hazrat-ibrahim-s-journey-to-arab": "حضرت ابراہیم علیہ السلام کا عرب کا سفر",
  "hazrat-khizar": "حضرت موسیٰ اور حضرت خضر کا سفر",
  "hazrat-musa-as-1-and-kind-hearted-queen": "رحمدل ملکہ",
  "hazrat-musa-as-2-journey-to-madyan": "حضرت موسیٰ علیہ السلام کا مدین کا سفر",
  "hazrat-musa-as-3-and-koh-e-toor": "حضرت موسیٰ علیہ السلام اور کوہِ طور",
  "hazrat-musa-as-4-and-firoun": "ظالم بادشاہ کا انجام",
  "hazrat-shoaib-as": "حضرت شعیب علیہ السلام اور زلزلہ",
  "hazrat-suleman-as-and-ants-valley": "حضرت سلیمان علیہ السلام اور چیونٹیوں کی وادی",
  "hazrat-suleman-as-and-jinn": "حضرت سلیمان علیہ السلام اور جنات",
  "hazrat-suleman-as-and-malika-saba": "حضرت سلیمان علیہ السلام اور ملکہ سبا",
  "hazrat-uzair-as": "حضرت عزیر علیہ السلام کا واقعہ",
  "hazrat-yousaf-and-brothers-p1": "حضرت یوسف علیہ السلام اور ان کے بھائی",
  "hazrat-yousaf-and-prisoners-p2": "قید کے ساتھی اور بادشاہ کا خواب",
  "hazrat-yousaf-p3-reality-of-dream": "حضرت یوسف علیہ السلام کے خواب کی تعبیر",
  "hazrat-yunus-as": "حضرت یونس علیہ السلام اور مچھلی",
  "hazrat-zulqarnain": "حضرت ذوالقرنین کا واقعہ",
  "story-of-hazrat-hood": "حضرت ہود علیہ السلام کی کہانی",
  "story-of-hazrat-nooh-as": "کشتی اور حضرت نوح علیہ السلام",
  "story-of-hazrat-saleh-as": "اونٹنی اور قومِ ثمود",
  "story-of-hazrat-zakariya-as": "حضرت زکریا علیہ السلام کی کہانی",
  "story-of-two-gardens": "دو باغات کی کہانی",
  "taloot-and-hazrat-daood": "طالوت اور حضرت داؤد علیہ السلام",
  "": "دو باغات کی کہانی"
};

async function updateStoryTitles() {
  console.log("Updating story titles and trimming fullText...");

  // Update stories-manifest.json
  if (await fs.pathExists(MANIFEST_FILE)) {
    const manifest = await fs.readJson(MANIFEST_FILE);
    let updatedManifestCount = 0;

    for (const story of manifest) {
      const slugKey = story.slug || "";
      if (urduTitlesMap[slugKey]) {
        story.urduTitle = urduTitlesMap[slugKey];
        updatedManifestCount++;
      }
    }

    await fs.writeJson(MANIFEST_FILE, manifest, { spaces: 2 });
    console.log(`✅ Updated ${updatedManifestCount} entries in stories-manifest.json`);
  }

  // Update stories-index/*.json
  if (await fs.pathExists(STORIES_INDEX_DIR)) {
    const files = await fs.readdir(STORIES_INDEX_DIR);
    let updatedFilesCount = 0;

    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(STORIES_INDEX_DIR, file);
        const storyData = await fs.readJson(filePath);
        const slugKey = storyData.slug || "";

        if (urduTitlesMap[slugKey]) {
          storyData.urduTitle = urduTitlesMap[slugKey];
        }

        // Clean fullText if it starts with title text before 'پیارے'
        if (storyData.fullText) {
          const idx = storyData.fullText.indexOf("پیارے");
          if (idx > 0 && idx < 120) {
            storyData.fullText = storyData.fullText.substring(idx).trim();
          }
        }

        await fs.writeJson(filePath, storyData, { spaces: 2 });
        updatedFilesCount++;
      }
    }

    console.log(`✅ Updated ${updatedFilesCount} individual story files in stories-index/`);
  }

  console.log("🎉 Story titles update complete!");
}

updateStoryTitles().catch(err => {
  console.error("Error updating story titles:", err);
});
