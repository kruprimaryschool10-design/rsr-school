# ការដាក់វេបសាយលើ GitHub និងភ្ជាប់ Database

- **GitHub Pages** បង្ហាញវេបសាយ។
- **Supabase** រក្សាទុកទិន្នន័យ និងគណនីចូល។

## ១. រៀបចំ Supabase (ធ្វើម្តងគត់)

1. ចូល [supabase.com/dashboard](https://supabase.com/dashboard) រួចបង្កើត project ឈ្មោះ `rsr-school` ក្នុង region **Singapore**។
2. ចូល **Authentication → Users → Add user → Create new user**៖
   - Email: `ysotheany_rsr123@staff.rsr-school.local`
   - Password: លេខសម្ងាត់ថ្មីរបស់អ្នក យ៉ាងតិច ៨ តួ
   - បើក **Auto Confirm User**
3. ចូល **SQL Editor** ចម្លងអត្ថបទទាំងអស់ពី `supabase/schema.sql` ដាក់ចូល រួចចុច **Run**។ លទ្ធផលត្រូវបង្ហាញ `OK - ready to use`។
4. ចូល **Authentication → Sign In / Providers** រួចបិទ **Allow new users to sign up**។
5. ចូល **Project Settings → API Keys** ចម្លង **Project URL** និង **Publishable key** ដាក់ក្នុងឯកសារ `.env.production`។

> ហាមដាក់ **Secret key** ឬ **service_role** ក្នុងកូដ ឬលើ GitHub។

## ២. ដាក់លើ GitHub

1. បង្កើត repository ឈ្មោះ `rsr-school` ប្រភេទ **Public**។
2. ចូល **Settings → Pages → Source** រួចជ្រើស **GitHub Actions**។
3. ផ្ញើកូដទៅ branch `main`។ វេបសាយនឹងដំឡើងដោយស្វ័យប្រវត្តិ ហើយបើកតាម `https://USERNAME.github.io/rsr-school/`។

## ៣. ចូលប្រើលើកដំបូង

1. ចូលដោយ username `ysotheany_rsr123` និងលេខសម្ងាត់ដែលអ្នកបានបង្កើតក្នុង Supabase។
2. ប្តូរទៅ Developer រួចចូល **ការកំណត់ → ស្ដារទិន្នន័យពី Backup** ដើម្បីដាក់ទិន្នន័យចាស់ចូល។
3. ចូល **គ្រូបង្រៀន & គណនី** ហើយដាក់លេខសម្ងាត់ថ្មីឱ្យនាយក និងគ្រូម្នាក់ៗ។

## ៤. ការថែទាំ

- ទាញយក **Backup** រៀងរាល់សប្តាហ៍។ កុំផ្ញើវាឱ្យអ្នកដទៃ។
- Supabase ឥតគិតថ្លៃអាចផ្អាក បើគ្មានអ្នកប្រើប្រហែល ១ សប្តាហ៍។ ចូល dashboard រួចចុច **Restore / Resume** ដើម្បីបើកវិញ។
- ទិន្នន័យដែលលុបក្នុងវេបសាយ នៅមានក្នុងតារាង `app_data` (`deleted = true`) ដូច្នេះអាចយកមកវិញបាន។
