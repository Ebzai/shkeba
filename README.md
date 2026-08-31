# الشكبة (Shkeba) - Monorepo

مشروع لعبة الورق التقليدية الليبية "الشكبة" بنظام متعدد الحزم (Monorepo) قائم على تقنيات TypeScript الحديثة وفصل الاهتمامات.

## هيكل المشروع (Architecture Overview)

```
/
├── apps/
│   ├── web/               # تطبيق الويب (Next.js, React, TypeScript)
│   └── game-server/       # خادم اللعبة (Node.js, TypeScript)
├── packages/
│   ├── game-engine/       # محرك وقوانين اللعبة المستقل (Pure TypeScript)
│   └── protocol/          # بروتوكول العقود والأنواع المشتركة (Shared Types & Contracts)
├── supabase/
│   └── migrations/        # ملفات ترحيل قاعدة البيانات (Database Migrations)
├── docs/
│   ├── rules-v1.md        # مرجع قوانين اللعبة
│   ├── architecture.md    # توثيق البنية الهندسية وتدفق البيانات
│   └── decisions.md       # سجل القرارات المعمارية
├── package.json           # إعدادات الـ Workspaces
└── tsconfig.json          # إعدادات TypeScript الأساسية
```

## المتطلبات (Prerequisites)

- **Node.js**: إصدار `v20+` أو `v22+`
- **npm**: إصدار `v10+` (المدمج مع Node.js)

## التثبيت والتشغيل المحلي (Local Setup)

1. **تثبيت الاعتماديات لجميع الحزم والتطبيقات**:
   ```bash
   npm install
   ```

2. **التحقق من صحة الأنواع (Type Checking)**:
   ```bash
   npm run typecheck
   ```

3. **بناء الحزم والتطبيقات (Build)**:
   ```bash
   npm run build
   ```

4. **تشغيل تطبيق الويب (Next.js)**:
   ```bash
   npm run dev:web
   ```
   سيكون متاحاً على الرابط: `http://localhost:3000`

5. **تشغيل خادم اللعبة (Game Server)**:
   ```bash
   npm run dev:server
   ```
   سيعمل الخادم محلياً على المنفذ المخصص له.

## المرحلة الحالية (Current Phase)

- **PHASE 1 (الهيكل الأساسي)**: تم تجهيز بنية المشروع، وربط الـ Workspaces، وإعداد TypeScript، وكتابة التوثيق الأساسي دون أي Game Logic أو Socket.IO أو قواعد بيانات.
