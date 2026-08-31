# بنية النظام الهندسية (System Architecture)

تعتمد بنية مشروع لعبة "الشكبة" على نموذج متعدد الحزم (Monorepo) لفصل الاهتمامات بين واجهة المستخدم، بروتوكول الاتصال، خادم إدارة الغرف والجلسات، محرك القوانين المستقل، وطبقة الحفظ والاسترجاع (Supabase Persistence & Recovery).

## مخطط تدفق البيانات والتحكم (Data & Control Flow)

```
┌────────────────────────────────────────┐
│          Next.js (Web Client)          │
│            [apps/web]                  │
└───────────────────┬────────────────────┘
                    │
                    │  (1. Socket.IO Handshake + Supabase JWT Auth)
                    ▼
┌────────────────────────────────────────┐
│          Node.js Game Server           │
│         [apps/game-server]             │
│    (Room & Session Orchestration)      │
└───────────────┬────────────────┬───────┘
                │                │
(2. Invoke Pure │                │ (3. Persist Authoritative State
    State Func) │                │     BEFORE broadcasting)
                ▼                ▼
┌────────────────────────┐  ┌────────────────────────────────────────┐
│      Game Engine       │  │          Supabase PostgreSQL           │
│ [packages/game-engine] │  │  (Profiles, Rooms, Matches, Snapshots) │
│ (Pure State Machine)   │  │        [Strict RLS Policies]           │
└────────────────────────┘  └────────────────────────────────────────┘
```

---

## المكونات الرئيسية (Core Components)

### 1. `apps/web` (Next.js Client)
- واجهة المستخدم التفاعلية للعبة.
- تعرض حالة اللعبة الخاصة بكل لاعب (`PlayerView`) وتستقبل مدخلات اللاعب (إلقاء كرت، طلب حركة).
- لا تحتوي إطلاقاً على منطق اللعبة (Game Logic) لمنع أي تلاعب أو غش، وتعمل كـ Dumb/Presentational Client.

### 2. `packages/protocol` (Shared Contracts)
- الحزمة المسؤولة عن تعريف العقود والأنواع المشتركة (Data Transfer Objects - DTOs) بين السيرفر والواجهة.
- تضمن التوافق النوعي (Type-Safety) الكامل عند إرسال واستقبال الرسائل والتحقق عبر Zod Schemas.

### 3. `apps/game-server` (Authoritative Server)
- خادم Node.js مسؤول عن مصادقة اللاعبين عبر Supabase Auth، إدارة الغرف (Rooms)، استقبال الحركات، واستدعاء محرك اللعبة.
- يعتبر المصدر الموثوق الوحيد لحالة اللعبة الحية (Authoritative Game State).
- ينفذ قاعدة الأمان الصارمة: **الحفظ قبل البث (Persistence Before Broadcast)**.

### 4. `packages/game-engine` (Pure Game Engine)
- محرك مستقل تماماً (Pure Deterministic Engine) بدون أي اعتمادات على الشبكة أو قواعد البيانات أو واجهات المستخدم.
- يستقبل الحالة الحالية + الحركة المطلوبة، ويُرجع الحالة الجديدة أو خطأ الحركة.

### 5. `supabase/migrations` (Data Persistence & Schema)
- بنية الجداول وقواعد الأمان RLS والفهارس المتقدمة في PostgreSQL.

---

## بنية قاعدة البيانات (Database Schema - Phase 5)

تتكون قاعدة البيانات في Supabase من 6 جداول رئيسية مهيكلة لضمان التكاملية والأداء:

1. **`public.profiles`**:
   - ترتبط بـ `auth.users(id)` بنظام Cascading Delete.
   - تخزن اسم المستخدم الفريد وتاريخ الإنشاء والتحديث.
2. **`public.rooms`**:
   - تخزن معلومات الغرف، كود الغرفة (`room_code` 6 أحرف)، المضيف، وحالة الغرفة (`lobby`, `in_match`, `paused`, `abandoned`, `closed`).
3. **`public.room_players`**:
   - تدير أعضاء الغرف ومقاعدهم (0..3) وفرقهم (0..1) مع قيد `CHECK (team = seat % 2)` وقيود فريدة على المقعد داخل الغرفة.
4. **`public.matches`**:
   - تسجل المباراة، رقم الغرفة، الحالة، إصدار القوانين (`rules_version`)، الهدف (`target_score >= 61`)، والإصدار الحالي للحالة (`current_state_version`).
5. **`public.match_snapshots`**:
   - تسجل كل لقطة موثوقة لحالة اللعبة (`serialized_state` jsonb) بعد كل حركة مع قيد فريد `(match_id, state_version)`.
   - لا تمنح أي صلاحيات وصول لعملاء المتصفح المباشرين لحماية الأوراق الخاصة للاعبين الآخرين.
6. **`public.round_results`**:
   - توثق تفاصيل النتائج التفصيلية لكل جولة منتهية (`round_score_breakdown` jsonb).

---

## تدفق الحفظ والاسترجاع (Persistence & Recovery Flows)

### 1. تدفق الحفظ (Persistence Flow):
1. يستقبل السيرفر حركة `playCard` من اللاعب صاحب الدور.
2. يقوم المحرك النقي بحساب `nextState` و `events`.
3. يستدعي السيرفر `matchRepository.saveMatchSnapshot(matchId, nextState)`.
4. **فقط إذا نجح الحفظ في قاعدة البيانات**:
   - يتم تحديث الذاكرة `room.gameState`.
   - يتم بث الأحداث وحالات الواجهة المشتقة `PlayerView` لكل لاعب.
5. **إذا فشل الحفظ**:
   - يتم إلغاء الحركة وإرجاع خطأ للعميل دون تعديل الذاكرة ودون بث أي بيانات.

### 2. تدفق الاسترجاع والتعافي (Recovery Flow):
1. عند إعادة تشغيل السيرفر أو طلب استعادة جلسة:
2. يستعلم `RecoveryService` عن آخر Snapshot للمباراة (`ORDER BY state_version DESC LIMIT 1`).
3. يتحقق من تطابق `rulesVersion` مع قوانين المحرك (`1.0.0`) وسلامة فضاء البطاقات الـ 40.
4. يتحقق من خاصية التزايد الرتيب (`stateVersion` لا يستعيد لقطة أقدم فوق حالة أحدث).
5. تُستعاد حالة المباراة ويُستأنف اللعب بسلاسة.

---

## نموذج المصادقة والأمان (Auth & RLS Model)

1. **Supabase Auth**: المصدر الوحيد للهوية هو معرّف المستخدم `sub` المستخرج من الـ JWT الموقع.
2. **عزل السيرفر**: يتم تخزين مفتاح `service_role` فقط في الخادم `apps/game-server` عبر متغيرات البيئة ويُمنع نهائياً تسريبه إلى الواجهة أو المتصفح.
3. **سياسات RLS**:
   - تفعيل RLS على جميع الجداول الستة في `public schema`.
   - منع قراءة `match_snapshots` عبر المتصفح لمنع الغش وكشف أوراق الخصوم.
   - حصر تعديل المقاعد والنتائج والحركات على Game Server الموثوق.
