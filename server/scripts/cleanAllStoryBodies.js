import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const STORIES_INDEX_DIR = path.join(__dirname, '..', 'output', 'stories-index');

async function cleanAllStoryBodies() {
  console.log("Refining title prefix removal for all story body texts...");

  const files = await fs.readdir(STORIES_INDEX_DIR);

  for (const file of files) {
    if (file.endsWith('.json') && file !== '.json') {
      const filePath = path.join(STORIES_INDEX_DIR, file);
      const storyData = await fs.readJson(filePath);

      if (storyData.fullText) {
        let text = storyData.fullText;

        const prefixesToRemove = [
          "حضرت ابراہیم علیہ السلام کی کہانی",
          "چیونٹی کی وادی حضرت سلیمان علیہ السلام",
          "حضرت سلیمان علیہ السلام اور جنات",
          "ملکہ سبا حضرت سلیمان علیہ السلام",
          "حضرت عزیر اور گدھا",
          "ذوالقرنین اور آہنی دیوار",
          "حضرت زکریا علیہ السلام کی دُعا"
        ];

        prefixesToRemove.forEach(p => {
          if (text.startsWith(p)) {
            text = text.substring(p.length).trim();
          }
        });

        storyData.fullText = text.trim();
        await fs.writeJson(filePath, storyData, { spaces: 2 });
      }
    }
  }

  console.log("✅ Final body text cleanup complete.");
}

cleanAllStoryBodies().catch(err => {
  console.error("Error refining story bodies:", err);
});
