# STATE — لوحتي (lawhati-4k7q)

آخر تحديث: 2026-12-28 18:20Z

## شنو خدام (متحقق)

- `data/live.json` كيتولد من `scripts/fetch.mjs` داخل GitHub Actions.
- **كل push** على `main` كيبدل `scripts/**` ولا `data/state.json` كيشغل `refresh` — متحقق 4 مرات.
- `workflow_dispatch` كيخدم — متحقق.
- Pages كينشر بوحدو من بعد كل push (build + deploy success).

## الـcron: ميت

`5 * * * *` مسجل، الوركفلو `state=active`، ولكن `actions/runs?event=schedule` كيرجع **0**.
ضربات فاتو بلا حتى run: 16:05Z · 17:05Z · 18:05Z · 19:05Z.

نفس الأعراض على نفس الحساب: `slot-runner` فـ`zekaa-pipeline` (كل 30 دقيقة) ما عندو حتى schedule run،
و`selfrun` عندو جوج فـ37 دقيقة. وتعليق مكتوب فـ`slot-runner.yml` كيقول «GitHub's cron arrives late».

**القرار:** معتمدين على push + `state.json`، ماشي على الـcron. ما غاديش نعاود نحاول نصلحو.

## باش تجدد الداتا دابا

بدّل `updated_at` (ولا شي حاجة) فـ`data/state.json` ودير commit — الـpush كيشغل `refresh` وكيعاود ينشر.

## البانير ديال الداتا القديمة

التطبيق كيبين «البيانات ديال يوتيوب قديمة» إلا فاتت **3 سوايع** على `generated_at`.
- متحقق: داتا عندها 4 سوايع → البانير كيبان.
- متحقق: داتا جديدة → بلا بانير.

## أسرار

ما كاين حتى شي توكن فالريبو. `GH_READ_TOKEN` كيجي من GitHub Secrets.
