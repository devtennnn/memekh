-- Seed: categories, starter templates (original artwork in /public/templates) and site settings.
-- Safe to re-run. Contains NO fake users, memes or statistics.
insert into public.categories (name, name_km, slug, description) values
  ('Daily Life',     'ជីវិតប្រចាំថ្ងៃ', 'daily-life',    'Relatable everyday moments'),
  ('School & Study', 'សាលា និងការសិក្សា', 'school',        'Exams, homework and campus life'),
  ('Work & Money',   'ការងារ និងលុយ',    'work',          'Office life, salary day and side hustles'),
  ('Food',           'អាហារ',            'food',          'Street food, noodles and spicy things'),
  ('Gaming',         'ហ្គេម',            'gaming',        'Mobile and PC gaming moments'),
  ('Love & Friends', 'ស្នេហា និងមិត្តភក្តិ', 'love',          'Crushes, besties and drama'),
  ('Khmer Culture',  'វប្បធម៌ខ្មែរ',     'khmer-culture', 'Traditions, festivals and everything Cambodian'),
  ('Reactions',      'ប្រតិកម្ម',         'reactions',     'Faces for every mood')
on conflict (slug) do nothing;

insert into public.meme_templates (title, image_url, category_id, language)
select t.title, t.url, c.id, t.lang::public.content_lang
from (values
  ('Surprised Face',   '/templates/surprised-face.svg', 'reactions',     'en'),
  ('Yes / No',         '/templates/yes-no.svg',         'daily-life',    'en'),
  ('Sleepy Cat',       '/templates/sleepy-cat.svg',     'daily-life',    'en'),
  ('Brain Levels',     '/templates/brain-levels.svg',   'school',        'en'),
  ('Sweating',         '/templates/sweaty.svg',         'work',          'km'),
  ('Angry Chili',      '/templates/angry-chili.svg',    'food',          'km'),
  ('Tuk-tuk Ride',     '/templates/tuktuk.svg',         'khmer-culture', 'km'),
  ('Hot Take Podium',  '/templates/podium.svg',         'daily-life',    'km'),
  ('Blank Lime',       '/templates/blank-lime.svg',     'reactions',     'km'),
  ('Blank Purple',     '/templates/blank-purple.svg',   'reactions',     'en')
) as t(title, url, slug, lang)
join public.categories c on c.slug = t.slug
where not exists (select 1 from public.meme_templates x where x.image_url = t.url);

insert into public.site_settings (key, value) values
  ('announcement',    '{"km":"","en":""}'),
  ('publishing_open', 'true'),
  ('registration_open', 'true')
on conflict (key) do nothing;
