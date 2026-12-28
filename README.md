# لوحتي

لوحة مشاريع شخصية (PWA) كتتزاد على الشاشة الرئيسية ديال التيليفون.

- `index.html` — التطبيق كامل (بلا frameworks).
- `data/state.json` — اللي كيتكتب من Instinct: المشاريع، الأسئلة، التحديثات، التحدي.
- `data/live.json` — كيتولد أوتوماتيك كل ساعة من `scripts/fetch.mjs`.
- `.github/workflows/refresh.yml` — الـAction اللي كيشغل السكريبت ويدير commit.

ما كاين حتى شي سر فالريبو. التوكنات كتجي من GitHub Secrets.
