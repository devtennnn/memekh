import type { Category, MemeCardData, MemeTemplate, SiteStats } from "@/types/database";

/**
 * DEMO CONTENT. Used ONLY when Supabase is not configured (local preview).
 * Every item is flagged `isDemo` and rendered with a visible DEMO badge. None of it is real.
 */
const now = Date.now();
const ago = (h: number) => new Date(now - h * 3600_000).toISOString();

export const BUILTIN_CATEGORIES: Category[] = [
  ["daily-life", "Daily Life", "ជីវិតប្រចាំថ្ងៃ"],
  ["school", "School & Study", "សាលា និងការសិក្សា"],
  ["work", "Work & Money", "ការងារ និងលុយ"],
  ["food", "Food", "អាហារ"],
  ["gaming", "Gaming", "ហ្គេម"],
  ["love", "Love & Friends", "ស្នេហា និងមិត្តភក្តិ"],
  ["khmer-culture", "Khmer Culture", "វប្បធម៌ខ្មែរ"],
  ["reactions", "Reactions", "ប្រតិកម្ម"],
].map(([slug, name, nameKm]) => ({
  id: `builtin-${slug}`,
  slug,
  name,
  name_km: nameKm,
  description: "",
  created_at: ago(1000),
}));

const T = (slug: string, title: string, file: string, cat: string, language: "km" | "en"): MemeTemplate => ({
  id: `builtin-${slug}`,
  title,
  image_url: `/templates/${file}.svg`,
  category_id: `builtin-${cat}`,
  language,
  is_active: true,
  created_at: ago(1000),
});

/** Built-in starter templates (original artwork shipped in /public/templates). */
export const BUILTIN_TEMPLATES: MemeTemplate[] = [
  T("surprised", "Surprised Face", "surprised-face", "reactions", "en"),
  T("yes-no", "Yes / No", "yes-no", "daily-life", "en"),
  T("cat", "Sleepy Cat", "sleepy-cat", "daily-life", "en"),
  T("brain", "Brain Levels", "brain-levels", "school", "en"),
  T("sweat", "Sweating", "sweaty", "work", "km"),
  T("chili", "Angry Chili", "angry-chili", "food", "km"),
  T("tuktuk", "Tuk-tuk Ride", "tuktuk", "khmer-culture", "km"),
  T("podium", "Hot Take Podium", "podium", "daily-life", "km"),
  T("lime", "Blank Lime", "blank-lime", "reactions", "km"),
  T("purple", "Blank Purple", "blank-purple", "reactions", "en"),
];

const D = (
  n: number, title: string, file: string, cat: string, catName: string, catKm: string,
  language: "km" | "en", hours: number, likes: number, laughs: number, comments: number, views: number,
): MemeCardData => ({
  id: `demo-${n}`,
  user_id: "demo-user",
  title,
  image_url: `/templates/${file}.svg`,
  thumbnail_url: null,
  category_id: null,
  language,
  views,
  created_at: ago(hours),
  username: "demo_creator",
  display_name: "Demo Creator",
  avatar_url: null,
  category_slug: cat,
  category_name: catName,
  category_name_km: catKm,
  like_count: likes,
  laugh_count: laughs,
  comment_count: comments,
  score: 0,
  isDemo: true,
});

export const DEMO_MEMES: MemeCardData[] = [
  D(1, "When the exam is today but you thought it was tomorrow", "surprised-face", "school", "School & Study", "សាលា និងការសិក្សា", "en", 2, 41, 28, 6, 320),
  D(2, "ម៉ូតូឡានក្រុង ម៉ោងប្រញាប់ ជួបភ្លៀងទៀត", "tuktuk", "khmer-culture", "Khmer Culture", "វប្បធម៌ខ្មែរ", "km", 5, 36, 30, 9, 410),
  D(3, "Me choosing between sleep and 'one more episode'", "sleepy-cat", "daily-life", "Daily Life", "ជីវិតប្រចាំថ្ងៃ", "en", 9, 22, 18, 3, 190),
  D(4, "ម្ទេសខ្មែរ ប្រាប់ថា 'មិនហឹរទេ'", "angry-chili", "food", "Food", "អាហារ", "km", 14, 55, 47, 12, 640),
  D(5, "Salary day vs. day 25 of the month", "yes-no", "work", "Work & Money", "ការងារ និងលុយ", "en", 20, 30, 21, 5, 270),
  D(6, "កាលណាគ្រូប្រាប់ថា 'ប្រលងលើកក្រោយងាយ'", "sweaty", "school", "School & Study", "សាលា និងការសិក្សា", "km", 30, 19, 25, 4, 230),
  D(7, "Galaxy brain: just restart the Wi-Fi", "brain-levels", "daily-life", "Daily Life", "ជីវិតប្រចាំថ្ងៃ", "en", 48, 33, 12, 2, 150),
  D(8, "ការយល់ឃើញខុស: 'ខ្ញុំនឹងដេកមុន ១០ យប់'", "podium", "daily-life", "Daily Life", "ជីវិតប្រចាំថ្ងៃ", "km", 70, 15, 20, 3, 120),
].map((m) => ({ ...m, score: (3 * (m.like_count + m.laugh_count) + 5 * m.comment_count + 0.2 * m.views) / Math.pow((Date.now() - new Date(m.created_at).getTime()) / 3600000 + 2, 1.5) }));

export const DEMO_STATS: SiteStats = { members: 1280, memes: 4210, comments: 9800, reactions: 52300 };
