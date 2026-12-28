# لوحتي

لوحة مشاريع شخصية (PWA) كتتزاد على الشاشة الرئيسية ديال التيليفون.

- `index.html` — التطبيق كامل (بلا frameworks).
- `data/state.json` — اللي كيتكتب من Instinct: المشاريع، الأسئلة، التحديثات، التحدي.
- `data/live.json` — كيتولد أوتوماتيك كل ساعة من `scripts/fetch.mjs`.
- `.github/workflows/refresh.yml` — الـAction اللي كيشغل السكريبت ويدير commit.

ما كاين حتى شي سر فالريبو. التوكنات كتجي من GitHub Secrets.

## كيفاش كيتحدث `data/state.json`

Instinct كيبدل غير هاد الملف (المشاريع، الأسئلة، التحديثات، التحدي) وكيدير commit.
GitHub Pages كيعاود ينشر بوحدو من بعد الـpush — ما كاين حتى شي build خاص.

- `data/live.json` ما كتحتاجش تمسها: الـAction كيعمرها كل ساعة (cron `5 * * * *`).
- التوكن كيتجاب من الـvault، ما كيتكتبش فالريبو ولا فالوركفلو.
