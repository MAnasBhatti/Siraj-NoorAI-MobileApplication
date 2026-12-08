import fs from 'fs-extra';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MANIFEST_FILE = path.join(__dirname, '..', 'output', 'stories-manifest.json');
const STORIES_INDEX_DIR = path.join(__dirname, '..', 'output', 'stories-index');

const moralLessonsMap = {
  "hazrat-ayub-as": "پیارے بچو! اس کہانی سے ہمیں یہ سبق ملتا ہے کہ اللہ تعالیٰ اپنے بندوں کی آزمائش لیتا ہے۔ جو انسان ہر حال میں صبر اور شکر ادا کرتا ہے، اللہ تعالیٰ اسے دنیا اور آخرت میں بہترین اجر سے نوازتا ہے۔",
  "hazrat-ibrahim-and-fire": "پیارے بچو! اس واقعے سے سبق ملتا ہے کہ جو شخص اللہ تعالیٰ پر کامل ایمان اور توکل رکھتا ہے، اللہ تعالیٰ ہر مشکل اور آگ جیسی سختی کو بھی اس کے لیے سلامتی اور سکون میں بدل دیتا ہے۔",
  "hazrat-ibrahim-s-construction-of-kaaba-and-hajj": "پیارے بچو! اس کہانی سے سبق ملتا ہے کہ اللہ تعالیٰ کے حکم پر کی جانے والی قربانی اور نیک کام ہمیشہ قائم رہتے ہیں اور اللہ کی خوشنودی کا سبب بنتے ہیں۔",
  "hazrat-ibrahim-s-journey-to-arab": "پیارے بچو! سچی ہدایت کا راستہ وہی ہے جو اللہ تعالیٰ دکھاتا ہے۔ اگر ہم غلط راستوں کو چھوڑ کر اللہ تعالیٰ کے بتائے ہوئے سیدھے راستے پر چلیں گے تو ہماری دنیا اور آخرت سنور جائے گی۔",
  "hazrat-khizar": "پیارے بچو! علم کا اصل سرچشمہ صرف اللہ کی ذات ہے۔ انسان کتنا ہی علم حاصل کر لے، اسے ہمیشہ عاجزی اختیار کرنی چاہیے اور نئی باتیں سیکھنے کی کوشش کرنی چاہیے۔",
  "hazrat-musa-as-1-and-kind-hearted-queen": "پیارے بچو! جب انسان کسی بھی مصیبت میں صرف اللہ تعالیٰ پر پورا بھروسہ رکھتا ہے، تو اللہ تعالیٰ ناممکن کو بھی ممکن بنا کر اس کی حفاظت فرماتا ہے۔",
  "hazrat-musa-as-2-journey-to-madyan": "پیارے بچو! اگر ہم سے کوئی غلطی ہو جائے تو فوراً اللہ سے معافی مانگنی چاہیے۔ اللہ سچے دل سے توبہ کرنے والوں کو معاف کرتا ہے اور صبر و سچائی کی راہ دکھاتا ہے۔",
  "hazrat-musa-as-3-and-koh-e-toor": "پیارے بچو! اللہ تعالیٰ کے احکامات کو سچے دل سے ماننا اور ان پر عمل کرنا ہی سچی کامیابی اور ہدایت کا واحد راستہ ہے۔",
  "hazrat-musa-as-4-and-firoun": "پیارے بچو! تکبر، غرور اور ظلم کا انجام ہمیشہ تباہی ہوتا ہے۔ اللہ تعالیٰ ہمیشہ حق اور سچائی کا ساتھ دینے والوں کو فتح اور نجات عطا فرماتا ہے۔",
  "hazrat-shoaib-as": "پیارے بچو! کاروبار اور لین دین میں ایمانداری اور ناپ تول پورا رکھنا مومن کی نشانی ہے۔ دنیاوی فائدے کے لیے اللہ کی بندگی اور اخلاقی اصولوں کو کبھی نہیں بھولنا چاہیے۔",
  "hazrat-suleman-as-and-ants-valley": "پیارے بچو! اللہ کی ہر چھوٹی بڑی مخلوق کا احترام کرنا چاہیے اور اللہ کی ہر نعمت پر شکر ادا کرنا چاہیے، کیونکہ اصل عزت اور قدرت صرف اللہ کے پاس ہے۔",
  "hazrat-suleman-as-and-jinn": "پیارے بچو! اللہ تعالیٰ جسے چاہے حکومت اور طاقت عطا فرماتا ہے، لیکن اصل عظمت طاقت کے باوجود اللہ کے سامنے عاجزی اختیار کرنے میں ہے۔",
  "hazrat-suleman-as-and-malika-saba": "پیارے بچو! حق اور سچائی کا پیغام ملنے پر سرِ تسلیمِ خم کر دینا ہی دانشمندی ہے۔ تکبر چھوڑ کر اللہ کی طرف رجوع کرنا ہی کامیابی ہے۔",
  "hazrat-uzair-as": "پیارے بچو! اللہ تعالیٰ ہر چیز پر قادر ہے اور موت کے بعد دوبارہ زندہ کرنا اس کے لیے بے حد آسان ہے۔ ہمیں اللہ تعالیٰ کی حکمت اور قدرت پر کامل یقین رکھنا چاہیے۔",
  "hazrat-yousaf-p3-reality-of-dream": "پیارے بچو! مشکل ترین حالات میں بھی صبر اور پاک دمانی کا دامن نہیں چھوڑنا چاہیے۔ اللہ تعالیٰ صابرین کو ایسی عظیم عزت و سرفرازی عطا کرتا ہے جس کا انسان گمان بھی نہیں کر سکتا۔",
  "hazrat-yousaf-and-brothers-p1": "پیارے بچو! حسد اور کینہ انسان کو تباہی اور گناہ کی طرف لے جاتے ہیں۔ ہمیں اپنے بھائیوں اور دوستوں کے لیے دل صاف رکھنا چاہیے اور محبت سے رہنا چاہیے۔",
  "hazrat-yousaf-and-prisoners-p2": "پیارے بچو! سچی عزت اور مقام اچھے اخلاق، ایمانداری اور فرائض کی ادائیگی سے ملتا ہے۔ قید و بند کی مشکل میں بھی اللہ پر یقین انسان کو بہترین رہنما بناتا ہے۔",
  "hazrat-yunus-as": "پیارے بچو! جب انسان سے کوئی بھول ہو جائے تو فوراً اپنے رب کے حضور عاجزی کے ساتھ توبہ کرنی چاہیے۔ اللہ تعالیٰ توبہ کرنے والوں کو ہر اندھیرے اور مصیبت سے نکال لیتا ہے۔",
  "hazrat-zulqarnain": "پیارے بچو! انسان کی اصل عزت اس کے مال و طاقت سے نہیں بلکہ اس کے نیک کردار، انصاف اور عاجزی سے ہوتی ہے۔ اپنی ہر کامیابی کا شکر اللہ ہی کو ادا کرنا چاہیے۔",
  "story-of-hazrat-hood": "پیارے بچو! غرور، تکبر اور نعمتوں کی ناشکری قوموں کی بربادی کا سبب بنتی ہے۔ ہمیں اللہ کی ہر نعمت کا شکر ادا کرنا چاہیے اور اس کے بتائے ہوئے راستے پر چلنا چاہیے۔",
  "story-of-hazrat-nooh-as": "پیارے بچو! مشکلات اور لوگوں کے مذاق کی پروا کیے بغیر سچائی پر قائم رہنا چاہیے۔ جو لوگ اللہ کے حکم کی پیروی کرتے ہیں، اللہ انہیں ہر طوفان سے محفوظ رکھتا ہے۔",
  "story-of-hazrat-saleh-as": "پیارے بچو! اللہ کی نشانیوں کا احترام کرنا چاہیے اور سرکشی سے بچنا چاہیے۔ دنیا کی عارضی طاقت و دولت پر کبھی غرور نہیں کرنا چاہیے۔",
  "story-of-hazrat-zakariya-as": "پیارے بچو! اللہ کی رحمت اور دعا کی قبولیت سے کبھی ناامید نہیں ہونا چاہیے۔ جو بندے سچے دل سے دعا مانگتے ہیں، اللہ تعالیٰ ان کی ہر ناممکن خواہش پوری فرماتا ہے۔",
  "story-of-two-gardens": "پیارے بچو! اپنی مال و دولت یا باغات پر کبھی غرور نہیں کرنا چاہیے۔ ہر نعمت پر 'ماشاء اللہ' کہنا چاہیے اور یاد رکھنا چاہیے کہ عطا کرنے والی ذات صرف اللہ کی ہے۔",
  "taloot-and-hazrat-daood": "پیارے بچو! کامیابی کے لیے صرف ظاہری طاقت یا تعداد کافی نہیں ہوتی، بلکہ ایمانداری، شجاعت اور اللہ پر توکل سب سے بڑی طاقت ہے۔",
  "": "پیارے بچو! دنیا کی فانی نعمتوں پر اترانے کی بجائے آخرت کی تیاری کرنی چاہیے۔ حقیقی دولت وہ ہے جو انسان میں شکر اور عاجزی پیدا کرے۔"
};

async function updateMoralLessons() {
  console.log("Updating moral lessons across all stories...");

  // Update stories-manifest.json
  if (await fs.pathExists(MANIFEST_FILE)) {
    const manifest = await fs.readJson(MANIFEST_FILE);
    let updatedManifestCount = 0;

    for (const story of manifest) {
      const slugKey = story.slug || "";
      if (moralLessonsMap[slugKey]) {
        story.moralLesson = moralLessonsMap[slugKey];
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

        if (moralLessonsMap[slugKey]) {
          storyData.moralLesson = moralLessonsMap[slugKey];
          await fs.writeJson(filePath, storyData, { spaces: 2 });
          updatedFilesCount++;
        }
      }
    }

    console.log(`✅ Updated ${updatedFilesCount} individual story files in stories-index/`);
  }

  console.log("🎉 Moral lessons enhancement complete!");
}

updateMoralLessons().catch(err => {
  console.error("Error updating moral lessons:", err);
});
