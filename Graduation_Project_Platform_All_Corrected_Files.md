# الملف 1: Database Schema

## 1. نطاق المخطط ومصدر القرارات

هذا الملف يحدد مخطط قاعدة البيانات لمنصة مشاريع التخرج الجامعية وفق
وثيقة المتطلبات **الإصدار 1.3 بتاريخ 8 أكتوبر 2026**. المصدر يحدد
PostgreSQL، وJSONB، وRow-Level Locking، وRedis، وMaterialized Views،
والكيانات الأساسية، والمتطلبات FR-01 إلى FR-40 وقواعد العمل BR-01 إلى
BR-11.

قواعد هذا الملف:

- قاعدة البيانات المستهدفة: **PostgreSQL 16+ فقط**.
- تسمية الجداول والأعمدة: `snake_case` وبصيغة الجمع للجداول، بما يتوافق
  مع Laravel 11+ Eloquent conventions.
- المفتاح الأساسي: `bigint` auto-increment عبر PostgreSQL identity، ما
  لم يذكر خلاف ذلك.
- التواريخ: `timestamptz` حتى لا تفقد المنصة معلومات المنطقة الزمنية.
- الحقول الحرة المنظمة التي حددت الوثيقة أنها JSONB تستخدم `jsonb` فقط،
  خصوصاً `audit_logs.old_value` و`audit_logs.new_value`.
- لا يُفترض وجود مؤسسة ثانية؛ النطاق الحالي جامعة واحدة.
- لا توجد جداول لدور المناقش/اللجنة، أو Peer Evaluation، أو Rubric، أو
  تعدد الجامعات، لأنها خارج نطاق الإصدار 1.3.
- لا توجد جداول لرسائل البريد الإلكتروني أو WhatsApp أو SMS، لأن
  الإشعارات الخارجية خارج النطاق.

## 2. المجموعات والجداول

| المجموعة                 | الجداول                                                                                                                                       |
|--------------------------|-----------------------------------------------------------------------------------------------------------------------------------------------|
| أ. الهيكل الأكاديمي      | `faculties`, `departments`, `academic_terms`, `settings`                                                                                      |
| ب. المستخدمون والصلاحيات | `roles`, `permissions`, `role_permissions`, `users`, `preapproved_student_ids`                                                                |
| ج. المشرفون والمجالات    | `supervisor_profiles`, `tags`, `supervisor_profile_tag`, `supervisor_capacity_histories`                                                      |
| د. التسجيل والفرق        | `supervisor_registrations`, `waitlist`, `teams`, `team_members`, `team_invitations`                                                           |
| هـ. المراحل والتسليمات   | `stage_templates`, `stages`, `stage_deadline_extensions`, `submissions`, `submission_versions`, `submission_revision_requests`, `evaluations` |
| و. التواصل والاجتماعات   | `conversations`, `messages`, `meetings`, `meeting_minutes`                                                                                    |
| ز. الإشعارات             | `notifications`                                                                                                                               |
| ح. التدقيق               | `audit_logs`, `audit_logs_archive`                                                                                                            |

عدد الجداول المادية المقترح هنا: **29 جدولاً**. `Materialized Views`
الخاصة بالتقارير ليست جداول تطبيقية، لذلك توثق لاحقاً ككائنات قاعدة
بيانات مستقلة.

------------------------------------------------------------------------

# أ. الهيكل الأكاديمي

## 3. جدول `faculties`

يمثل الكليات داخل الجامعة المرجعية.

| اسم العمود   | النوع          | القيود                   | الوصف                  |
|--------------|----------------|--------------------------|------------------------|
| `id`         | `bigint`       | PK, identity             | المعرف الداخلي للكلية. |
| `name`       | `varchar(255)` | NOT NULL                 | اسم الكلية.            |
| `code`       | `varchar(50)`  | NOT NULL, UNIQUE         | رمز الكلية.            |
| `is_active`  | `boolean`      | NOT NULL, DEFAULT `true` | حالة الكلية.           |
| `created_at` | `timestamptz`  | NOT NULL                 | وقت الإنشاء.           |
| `updated_at` | `timestamptz`  | NOT NULL                 | وقت آخر تعديل.         |

### Indexes / Unique / Foreign Keys

- Primary Key: `pk_faculties` على `id`.
- Unique: `uq_faculties_code` على `code`.
- Index: `idx_faculties_is_active` على `is_active`.
- Foreign Keys: لا يوجد.

### ملاحظة تصميمية

وجود `code` منفصل عن الاسم يسمح باستخدام رمز ثابت في التقارير والاستيراد
دون الاعتماد على الاسم القابل للتغيير.

## 4. جدول `departments`

يمثل الأقسام التابعة للكليات.

| اسم العمود   | النوع          | القيود                   | الوصف                 |
|--------------|----------------|--------------------------|-----------------------|
| `id`         | `bigint`       | PK, identity             | المعرف الداخلي للقسم. |
| `faculty_id` | `bigint`       | NOT NULL, FK             | الكلية المالكة للقسم. |
| `name`       | `varchar(255)` | NOT NULL                 | اسم القسم.            |
| `code`       | `varchar(50)`  | NOT NULL                 | رمز القسم.            |
| `is_active`  | `boolean`      | NOT NULL, DEFAULT `true` | حالة القسم.           |
| `created_at` | `timestamptz`  | NOT NULL                 | وقت الإنشاء.          |
| `updated_at` | `timestamptz`  | NOT NULL                 | وقت آخر تعديل.        |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_departments_faculty_code` على (`faculty_id`, `code`).
- Index: `idx_departments_faculty_id` على `faculty_id`.
- FK: `faculty_id -> faculties.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

القيد الفريد مركب لأن رمز القسم يكون فريداً داخل الكلية، وليس بالضرورة
على مستوى الجامعة كلها وفق ما تثبته الوثيقة.

## 5. جدول `academic_terms`

يمثل الفترات الأكاديمية التي يديرها الأدمن، ويمكن للمنسق استخدامها لدورة
التسجيل والمشروع.

| اسم العمود   | النوع          | القيود                    | الوصف                  |
|--------------|----------------|---------------------------|------------------------|
| `id`         | `bigint`       | PK, identity              | معرف الفترة.           |
| `name`       | `varchar(255)` | NOT NULL                  | اسم الفترة الأكاديمية. |
| `starts_at`  | `timestamptz`  | NOT NULL                  | بداية الفترة.          |
| `ends_at`    | `timestamptz`  | NOT NULL                  | نهاية الفترة.          |
| `is_active`  | `boolean`      | NOT NULL, DEFAULT `false` | هل الفترة مفعلة؟       |
| `created_at` | `timestamptz`  | NOT NULL                  | وقت الإنشاء.           |
| `updated_at` | `timestamptz`  | NOT NULL                  | وقت التعديل.           |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_academic_terms_dates` على (`starts_at`, `ends_at`).
- Partial Unique Index: `uq_academic_terms_active` على ثابت واحد عندما
  `is_active = true` إذا كانت سياسة النظام تعتبر وجود فترة فعالة واحدة
  على مستوى الجامعة. **هذه النقطة تحتاج قراراً من المالك** لأن الوثيقة لا
  تنص صراحة على أن فترة واحدة فقط يمكن أن تكون فعالة.
- FK: لا يوجد.
- Check: `ends_at > starts_at`.

### ملاحظة تصميمية

تم الاحتفاظ بتاريخ البداية والنهاية لأن FR-36 يتطلب إدارة الفترات
الأكاديمية، ولأن التسجيل مرتبط بفترة مفتوحة/مغلقة.

## 5.1 جدول `academic_term_settings`

| اسم العمود                 | النوع         | القيود                | الوصف                                  |
|----------------------------|---------------|-----------------------|----------------------------------------|
| `id`                       | `bigint`      | PK, identity          | معرف إعدادات الفترة الأكاديمية.        |
| `academic_term_id`         | `bigint`      | NOT NULL, UNIQUE, FK  | الفترة الأكاديمية المرتبطة بالإعدادات. |
| `team_size`                | `integer`     | NOT NULL, DEFAULT `5` | حجم الفريق المعتمد للفترة.             |
| `registration_opens_at`    | `timestamptz` | NULL                  | بداية نافذة التسجيل.                   |
| `registration_closes_at`   | `timestamptz` | NULL                  | نهاية نافذة التسجيل.                   |
| `team_formation_opens_at`  | `timestamptz` | NULL                  | بداية نافذة تشكيل الفرق.               |
| `team_formation_closes_at` | `timestamptz` | NULL                  | نهاية نافذة تشكيل الفرق.               |
| `created_at`               | `timestamptz` | NOT NULL              | وقت الإنشاء.                           |
| `updated_at`               | `timestamptz` | NOT NULL              | وقت آخر تعديل.                         |

### قيود `academic_term_settings`

- `academic_term_id` مفتاح أجنبي فريد يشير إلى `academic_terms(id)`.
- `team_size > 0`.
- إذا كانت `registration_opens_at` و`registration_closes_at` غير NULL،
  فيجب أن تكون `registration_closes_at > registration_opens_at`.
- يجب أن يكون `team_size` من مضاعفات السعة لكل مشرف. هذا الشرط يُتحقق منه
  في التطبيق داخل المعاملة، وليس عبر `CHECK` في PostgreSQL. \## 6. جدول
  `settings`

إعدادات عامة يديرها الأدمن، ومنها حدود الملفات المذكورة في FR-21أ.

| اسم العمود    | النوع          | القيود           | الوصف                  |
|---------------|----------------|------------------|------------------------|
| `id`          | `bigint`       | PK, identity     | معرف الإعداد.          |
| `key`         | `varchar(150)` | NOT NULL, UNIQUE | مفتاح الإعداد.         |
| `value`       | `jsonb`        | NOT NULL         | قيمة الإعداد المهيكلة. |
| `description` | `text`         | NULL             | وصف إداري للإعداد.     |
| `created_at`  | `timestamptz`  | NOT NULL         | وقت الإنشاء.           |
| `updated_at`  | `timestamptz`  | NOT NULL         | وقت التعديل.           |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_settings_key` على `key`.
- Index: `idx_settings_key` على `key`، مع أن الـ UNIQUE يوفر index؛ لا
  حاجة إلى index إضافي منفصل.
- FK: لا يوجد.

### ملاحظة تصميمية

استخدام `jsonb` يسمح بتخزين قيم مختلفة النوع دون إنشاء أعمدة خاصة لكل
إعداد. لا يجب استخدامه لبيانات علائقية يمكن تمثيلها بقيد واضح.

------------------------------------------------------------------------

# ب. المستخدمون والصلاحيات

## 7. جدول `roles`

| اسم العمود     | النوع          | القيود           | الوصف                                                                         |
|----------------|----------------|------------------|-------------------------------------------------------------------------------|
| `id`           | `bigint`       | PK, identity     | معرف الدور.                                                                   |
| `name`         | `varchar(50)`  | NOT NULL, UNIQUE | اسم الدور مثل `student`, `team_leader`, `supervisor`, `coordinator`, `admin`. |
| `display_name` | `varchar(100)` | NOT NULL         | الاسم المعروض.                                                                |
| `created_at`   | `timestamptz`  | NOT NULL         | وقت الإنشاء.                                                                  |
| `updated_at`   | `timestamptz`  | NOT NULL         | وقت التعديل.                                                                  |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_roles_name` على `name`.
- FK: لا يوجد.

### ملاحظة تصميمية

الوثيقة تذكر الأدوار صراحة، كما أن المطلوب الإداري يتضمن تغيير الأدوار؛
لذلك تم فصل الدور في جدول مستقل بدلاً من hard-code داخل `users` فقط.

## 8. جدول `permissions`

| اسم العمود    | النوع          | القيود           | الوصف           |
|---------------|----------------|------------------|-----------------|
| `id`          | `bigint`       | PK, identity     | معرف الصلاحية.  |
| `name`        | `varchar(150)` | NOT NULL, UNIQUE | مفتاح الصلاحية. |
| `description` | `text`         | NULL             | وصف الصلاحية.   |
| `created_at`  | `timestamptz`  | NOT NULL         | وقت الإنشاء.    |
| `updated_at`  | `timestamptz`  | NOT NULL         | وقت التعديل.    |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_permissions_name` على `name`.
- FK: لا يوجد.

### ملاحظة تصميمية

الوثيقة تنص على صلاحيات تعتمد على الدور، لذلك تمثل الصلاحيات ككيانات
مستقلة حتى يمكن ربطها بالأدوار.

## 9. جدول `role_permissions`

| اسم العمود      | النوع         | القيود                  | الوصف      |
|-----------------|---------------|-------------------------|------------|
| `role_id`       | `bigint`      | PK جزء من composite, FK | الدور.     |
| `permission_id` | `bigint`      | PK جزء من composite, FK | الصلاحية.  |
| `created_at`    | `timestamptz` | NOT NULL                | وقت الربط. |

### Indexes / Unique / Foreign Keys

- Composite PK: (`role_id`, `permission_id`).
- FK: `role_id -> roles.id`, `ON DELETE CASCADE`.
- FK: `permission_id -> permissions.id`, `ON DELETE CASCADE`.
- Index: `idx_role_permissions_permission_id` على `permission_id`.

### ملاحظة تصميمية

جدول pivot قياسي لعلاقة many-to-many بين الأدوار والصلاحيات، وهو متوافق
مع Laravel `belongsToMany`.

## 9.1 PostgreSQL ENUM `submission_status`

``` sql
CREATE TYPE submission_status AS ENUM (
    'draft',
    'submitted',
    'locked',
    'revision_requested'
);
```

يستخدم العمود `submissions.status` هذا الـENUM بدلاً من `varchar(30)`.

## 9.2 PostgreSQL ENUM `evaluation_status`

``` sql
CREATE TYPE evaluation_status AS ENUM (
    'draft',
    'approved',
    'revised'
);
```

يستخدم العمود `evaluations.status` هذا الـENUM بدلاً من `varchar(30)`.
\## 10. PostgreSQL ENUM `user_status`

القيم المطلوبة من المتطلبات الحالية:

- `pending`
- `active`
- `suspended`
- `disabled`

## 11. PostgreSQL ENUM `user_role_scope`

للدلالة على الدور الوظيفي دون تكرار النصوص في الجداول. القيم:

- `student`
- `team_leader`
- `supervisor`
- `coordinator`
- `admin`

وجود `team_leader` كدور مستقل في المتطلبات المطلوبة للمصفوفة لا يعني أن
كل قائد يجب أن يكون حساباً منفصلاً عن الطالب؛ **هذا تعارض/غموض يحتاج
قراراً**: الوثيقة الأساسية تقول إن قائد الفريق يملك كل صلاحيات الطالب +
صلاحيات إضافية، ما قد يعني role ثابتاً أو role مشتقاً من عضوية الفريق.

## 12. جدول `users`

| اسم العمود          | النوع          | القيود                              | الوصف                                                     |
|---------------------|----------------|-------------------------------------|-----------------------------------------------------------|
| `id`                | `bigint`       | PK, identity                        | معرف المستخدم.                                            |
| `role_id`           | `bigint`       | NOT NULL, FK                        | الدور الأساسي.                                            |
| `faculty_id`        | `bigint`       | NOT NULL, FK                        | الكلية المرتبطة بالحساب.                                  |
| `department_id`     | `bigint`       | NULL, FK                            | القسم المرتبط بالحساب.                                    |
| `university_id`     | `varchar(100)` | NULL, UNIQUE جزئياً حسب نوع المستخدم | الرقم الجامعي/المعرف الجامعي.                             |
| `university_email`  | `varchar(255)` | NOT NULL, UNIQUE                    | البريد الجامعي.                                           |
| `name`              | `varchar(255)` | NOT NULL                            | الاسم الكامل.                                             |
| `password`          | `varchar(255)` | NOT NULL                            | كلمة المرور المشفرة بـ bcrypt/argon2.                     |
| `status`            | `user_status`  | NOT NULL, DEFAULT `pending`         | حالة الحساب.                                              |
| `email_verified_at` | `timestamptz`  | NULL                                | وقت التحقق، إن استُخدم تحقق البريد.                        |
| `last_login_at`     | `timestamptz`  | NULL                                | آخر دخول.                                                 |
| `last_activity_at`  | `timestamptz`  | NULL                                | آخر نشاط لتطبيق انتهاء الجلسة بعد 30 دقيقة من عدم النشاط. |
| `remember_token`    | `varchar(100)` | NULL                                | متوافق مع Laravel authentication عند الحاجة.              |
| `created_at`        | `timestamptz`  | NOT NULL                            | وقت الإنشاء.                                              |
| `updated_at`        | `timestamptz`  | NOT NULL                            | وقت التعديل.                                              |
| `deleted_at`        | `timestamptz`  | NULL                                | Soft Delete، عند الحاجة الإدارية.                         |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_users_university_email` على `university_email`.
- Partial Unique: `uq_users_university_id_active` على `university_id`
  WHERE `deleted_at IS NULL AND university_id IS NOT NULL`.
- Index: `idx_users_faculty_department` على (`faculty_id`,
  `department_id`).
- Index: `idx_users_role_status` على (`role_id`, `status`).
- Index: `idx_users_status` على `status`.
- FK: `role_id -> roles.id`, `ON DELETE RESTRICT`.
- FK: `faculty_id -> faculties.id`, `ON DELETE RESTRICT`.
- FK: `department_id -> departments.id`, `ON DELETE RESTRICT`.
- Check: `department_id IS NOT NULL` للحسابات التي يتطلب دورها ذلك لا
  يمكن التعبير عنه بالكامل بقيد ثابت دون منطق إضافي، لذلك يتحقق منه
  التطبيق.

### ملاحظة تصميمية

`users` يحمل بيانات الهوية والحساب فقط. بيانات المشرف الخاصة بالسعة
والوسوم معزولة في `supervisor_profiles`. هذا يمنع تضخم نموذج المستخدم
ويحافظ على فصل المسؤوليات.

### ملاحظة صريحة حول `users.role_id`

`users.role_id` يمثل الدور الأساسي فقط. دور `team_leader` حالة مشتقة من
`teams.leader_id`، ولا يُخزَّن كـrole مستقل في `users`.

## 13. جدول `preapproved_student_ids`

يمثل القائمة المسبقة التي يرفعها الأدمن للتحقق من أرقام الطلاب في FR-04أ
وFR-34.

| اسم العمود         | النوع          | القيود       | الوصف                          |
|--------------------|----------------|--------------|--------------------------------|
| `id`               | `bigint`       | PK, identity | معرف السجل.                    |
| `university_id`    | `varchar(100)` | NOT NULL     | الرقم الجامعي المسموح.         |
| `faculty_id`       | `bigint`       | NOT NULL, FK | الكلية.                        |
| `department_id`    | `bigint`       | NULL, FK     | القسم إن كان محدداً في القائمة. |
| `academic_term_id` | `bigint`       | NOT NULL, FK | الفترة التي تخص القائمة.       |
| `uploaded_by`      | `bigint`       | NOT NULL, FK | الأدمن الذي رفع القائمة.       |
| `created_at`       | `timestamptz`  | NOT NULL     | وقت الإدخال.                   |
| `updated_at`       | `timestamptz`  | NOT NULL     | وقت التعديل.                   |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_preapproved_student_ids_term_university` على
  (`academic_term_id`, `university_id`).
- Index: `idx_preapproved_student_ids_faculty_department` على
  (`faculty_id`, `department_id`).
- FK: `faculty_id -> faculties.id`, `ON DELETE RESTRICT`.
- FK: `department_id -> departments.id`, `ON DELETE RESTRICT`.
- FK: `academic_term_id -> academic_terms.id`, `ON DELETE RESTRICT`.
- FK: `uploaded_by -> users.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

ارتباط القائمة بالفترة الأكاديمية يحفظ صلاحية القائمة زمنياً ويمنع إعادة
استخدام رقم جامعي دون سياق الدورة.

------------------------------------------------------------------------

# ج. المشرفون والمجالات

## 14. جدول `supervisor_profiles`

| اسم العمود                   | النوع         | القيود                    | الوصف                  |
|------------------------------|---------------|---------------------------|------------------------|
| `id`                         | `bigint`      | PK, identity              | معرف ملف المشرف.       |
| `user_id`                    | `bigint`      | NOT NULL, UNIQUE, FK      | حساب المشرف.           |
| `capacity`                   | `integer`     | NOT NULL                  | السعة الكلية للطلاب.   |
| `bio`                        | `text`        | NULL                      | نبذة المشرف إن أدخلها. |
| `is_accepting_registrations` | `boolean`     | NOT NULL, DEFAULT `false` | هل يمكن التسجيل لديه؟  |
| `created_at`                 | `timestamptz` | NOT NULL                  | وقت الإنشاء.           |
| `updated_at`                 | `timestamptz` | NOT NULL                  | وقت التعديل.           |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_supervisor_profiles_user_id` على `user_id`.
- Index: `idx_supervisor_profiles_capacity_accepting` على
  (`is_accepting_registrations`, `capacity`).
- FK: `user_id -> users.id`, `ON DELETE RESTRICT`.
- Check: `capacity > 0`.
- تحقق إضافي على مستوى التطبيق/transaction: `capacity % team_size = 0`
  وفق BR-02 وFR-07؛ لأن `team_size` إعداد دوري وليس عموداً ثابتاً هنا.

### ملاحظة تصميمية

السعة ليست خاصية للمستخدم عامةً، بل خاصية للمشرف الأكاديمي؛ لذلك فصلت في
profile.

## 15. جدول `tags`

| اسم العمود   | النوع          | القيود           | الوصف             |
|--------------|----------------|------------------|-------------------|
| `id`         | `bigint`       | PK, identity     | معرف الوسم.       |
| `name`       | `varchar(100)` | NOT NULL, UNIQUE | اسم المجال/الوسم. |
| `created_at` | `timestamptz`  | NOT NULL         | وقت الإنشاء.      |
| `updated_at` | `timestamptz`  | NOT NULL         | وقت التعديل.      |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_tags_name` على `name`.
- FK: لا يوجد.

### ملاحظة تصميمية

FR-05 ينص على أن المشرف يكتب مجالاته كوسوم، وFR-06 يحتاج البحث والفلترة
بهذه الوسوم؛ لذا فصل الوسوم ككيانات قابلة لإعادة الاستخدام.

## 16. جدول `supervisor_profile_tag`

| اسم العمود              | النوع         | القيود                  | الوصف       |
|-------------------------|---------------|-------------------------|-------------|
| `supervisor_profile_id` | `bigint`      | PK جزء من composite, FK | ملف المشرف. |
| `tag_id`                | `bigint`      | PK جزء من composite, FK | الوسم.      |
| `created_at`            | `timestamptz` | NOT NULL                | وقت الربط.  |

### Indexes / Unique / Foreign Keys

- Composite PK: (`supervisor_profile_id`, `tag_id`).
- Index: `idx_supervisor_profile_tag_tag_id` على `tag_id`.
- FK: `supervisor_profile_id -> supervisor_profiles.id`,
  `ON DELETE CASCADE`.
- FK: `tag_id -> tags.id`, `ON DELETE CASCADE`.

### ملاحظة تصميمية

علاقة many-to-many تسمح للمشرف بأكثر من مجال، وتسمح بإعادة استخدام نفس
الوسم لعدة مشرفين.

## 17. جدول `supervisor_capacity_histories`

| اسم العمود              | النوع         | القيود       | الوصف                    |
|-------------------------|---------------|--------------|--------------------------|
| `id`                    | `bigint`      | PK, identity | معرف سجل التاريخ.        |
| `supervisor_profile_id` | `bigint`      | NOT NULL, FK | المشرف.                  |
| `old_capacity`          | `integer`     | NULL         | السعة السابقة.           |
| `new_capacity`          | `integer`     | NOT NULL     | السعة الجديدة.           |
| `changed_by`            | `bigint`      | NOT NULL, FK | المستخدم الذي غيّر السعة. |
| `created_at`            | `timestamptz` | NOT NULL     | وقت التغيير.             |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_supervisor_capacity_histories_supervisor_created` على
  (`supervisor_profile_id`, `created_at`).
- FK: `supervisor_profile_id -> supervisor_profiles.id`,
  `ON DELETE RESTRICT`.
- FK: `changed_by -> users.id`, `ON DELETE RESTRICT`.
- Check: `new_capacity > 0`.

### ملاحظة تصميمية

الوثيقة تذكر الكيان `SupervisorCapacityHistory` ضمن الكيانات الأساسية،
وهو مفيد لحفظ تاريخ تغير السعة دون الكتابة فوق التاريخ السابق.

------------------------------------------------------------------------

# د. التسجيل والفرق

## 18. PostgreSQL ENUM `registration_status`

القيم:

- `active`
- `cancelled`
- `completed`

## 19. جدول `supervisor_registrations`

| اسم العمود         | النوع                 | القيود                     | الوصف                    |
|--------------------|-----------------------|----------------------------|--------------------------|
| `id`               | `bigint`              | PK, identity               | معرف التسجيل.            |
| `student_id`       | `bigint`              | NOT NULL, FK               | الطالب.                  |
| `supervisor_id`    | `bigint`              | NOT NULL, FK               | المشرف.                  |
| `academic_term_id` | `bigint`              | NOT NULL, FK               | الفترة الأكاديمية.       |
| `status`           | `registration_status` | NOT NULL, DEFAULT `active` | حالة التسجيل.            |
| `registered_at`    | `timestamptz`         | NOT NULL                   | وقت التسجيل.             |
| `cancelled_at`     | `timestamptz`         | NULL                       | وقت الانسحاب من التسجيل. |
| `created_at`       | `timestamptz`         | NOT NULL                   | وقت الإنشاء.             |
| `updated_at`       | `timestamptz`         | NOT NULL                   | وقت التعديل.             |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Partial Unique: `uq_active_student_registration` على `student_id`
  WHERE `status = 'active'`.
- Unique: `uq_registration_student_supervisor_term` على (`student_id`,
  `supervisor_id`, `academic_term_id`).
- Index: `idx_registrations_supervisor_status` على (`supervisor_id`,
  `status`).
- Index: `idx_registrations_term_status` على (`academic_term_id`,
  `status`).
- FK: `student_id -> users.id`, `ON DELETE RESTRICT`.
- FK: `supervisor_id -> supervisor_profiles.id`, `ON DELETE RESTRICT`.
- FK: `academic_term_id -> academic_terms.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

FR-09 وBR-08 يفرضان منع الطالب من التسجيل لدى أكثر من مشرف في نفس الوقت.
Partial Unique Index يفرض ذلك على مستوى قاعدة البيانات، بينما
`SELECT supervisor_profiles.* FROM supervisor_profiles WHERE supervisor_profiles.id = :supervisor_profile_id FOR UPDATE`
على صف المشرف يمنع تجاوز السعة أثناء التسجيل المتزامن وفق FR-10أ.

## 20. PostgreSQL ENUM `waitlist_status`

القيم:

- `pending`
- `resolved`
- `cancelled`

## 21. جدول `waitlist`

يمثل حالة الانتظار/التعليق التي تحتاج معالجة المنسق، خصوصاً BR-11 وFR-15
وFR-37.

| اسم العمود         | النوع             | القيود                      | الوصف                                                     |
|--------------------|-------------------|-----------------------------|-----------------------------------------------------------|
| `id`               | `bigint`          | PK, identity                | معرف السجل.                                               |
| `student_id`       | `bigint`          | NOT NULL, FK                | الطالب.                                                   |
| `supervisor_id`    | `bigint`          | NOT NULL, FK                | المشرف الذي كان الطالب مسجلاً لديه.                        |
| `academic_term_id` | `bigint`          | NOT NULL, FK                | الفترة.                                                   |
| `reason`           | `varchar(100)`    | NOT NULL                    | سبب التعليق، مثل عدم الانضمام لفريق أو خروج من فريق مقفل. |
| `status`           | `waitlist_status` | NOT NULL, DEFAULT `pending` | حالة المعالجة.                                            |
| `created_at`       | `timestamptz`     | NOT NULL                    | وقت إنشاء الحالة.                                         |
| `resolved_at`      | `timestamptz`     | NULL                        | وقت الحل.                                                 |
| `resolved_by`      | `bigint`          | NULL, FK                    | المنسق الذي عالج الحالة.                                  |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Partial Unique: `uq_waitlist_pending_student_term` على (`student_id`,
  `academic_term_id`) WHERE `status = 'pending'`.
- Index: `idx_waitlist_supervisor_status` على (`supervisor_id`,
  `status`).
- Index: `idx_waitlist_status_created` على (`status`, `created_at`).
- FK: `student_id -> users.id`, `ON DELETE RESTRICT`.
- FK: `supervisor_id -> supervisor_profiles.id`, `ON DELETE RESTRICT`.
- FK: `academic_term_id -> academic_terms.id`, `ON DELETE RESTRICT`.
- FK: `resolved_by -> users.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

BR-11 يطلب حالة مستمرة “معلّق — بلا فريق” بلا مهلة قسرية ولا توزيع
تلقائي؛ لذلك يجب أن تكون الحالة قابلة للاستعلام والتقارير بشكل مستقل عن
عضوية الفريق.

## 22. PostgreSQL ENUM `team_status`

القيم:

- `forming`
- `locked`
- `closed`

## 23. جدول `teams`

| اسم العمود         | النوع          | القيود                      | الوصف                                      |
|--------------------|----------------|-----------------------------|--------------------------------------------|
| `id`               | `bigint`       | PK, identity                | معرف الفريق.                               |
| `academic_term_id` | `bigint`       | NOT NULL, FK                | الفترة الأكاديمية.                         |
| `supervisor_id`    | `bigint`       | NOT NULL, FK                | المشرف الحالي للفريق.                      |
| `leader_id`        | `bigint`       | NULL, FK                    | قائد الفريق.                               |
| `name`             | `varchar(255)` | NULL                        | اسم الفريق إن اختاره النظام/المستخدم.      |
| `team_size_limit`  | `integer`      | NOT NULL                    | حجم الفريق المحدد للدورة وقت إنشاء الفريق. |
| `status`           | `team_status`  | NOT NULL, DEFAULT `forming` | حالة الفريق.                               |
| `locked_at`        | `timestamptz`  | NULL                        | وقت القفل.                                 |
| `closed_at`        | `timestamptz`  | NULL                        | وقت الإغلاق.                               |
| `created_at`       | `timestamptz`  | NOT NULL                    | وقت الإنشاء.                               |
| `updated_at`       | `timestamptz`  | NOT NULL                    | وقت التعديل.                               |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_teams_supervisor_status` على (`supervisor_id`, `status`).
- Index: `idx_teams_term_status` على (`academic_term_id`, `status`).
- Index: `idx_teams_leader_id` على `leader_id`.
- FK: `academic_term_id -> academic_terms.id`, `ON DELETE RESTRICT`.
- FK: `supervisor_id -> supervisor_profiles.id`, `ON DELETE RESTRICT`.
- FK: `leader_id -> users.id`, `ON DELETE RESTRICT`.
- Check: `team_size_limit > 0`.

### ملاحظة تصميمية

حفظ `team_size_limit` داخل الفريق يثبت القاعدة التي كان الفريق يعمل
وفقها، ويمنع تغير إعداد الدورة لاحقاً من إعادة تفسير فريق قديم. القفل
التلقائي يتحقق بعد عد الأعضاء داخل transaction.

## 24. جدول `team_members`

| اسم العمود   | النوع         | القيود       | الوصف         |
|--------------|---------------|--------------|---------------|
| `id`         | `bigint`      | PK, identity | معرف العضوية. |
| `team_id`    | `bigint`      | NOT NULL, FK | الفريق.       |
| `student_id` | `bigint`      | NOT NULL, FK | الطالب.       |
| `joined_at`  | `timestamptz` | NOT NULL     | وقت الانضمام. |
| `left_at`    | `timestamptz` | NULL         | وقت الخروج.   |
| `created_at` | `timestamptz` | NOT NULL     | وقت الإنشاء.  |
| `updated_at` | `timestamptz` | NOT NULL     | وقت التعديل.  |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Partial Unique: `uq_active_team_member_student` على `student_id` WHERE
  `left_at IS NULL`.
- Partial Unique: `uq_active_team_member_team_student` على (`team_id`,
  `student_id`) WHERE `left_at IS NULL`.
- Index: `idx_team_members_team_active` على (`team_id`, `left_at`).
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.
- FK: `student_id -> users.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

استخدام `left_at` يحفظ تاريخ العضوية بدلاً من حذف الصف، وهو مهم لـ FR-37
وFR-39أ للحفاظ على التاريخ. يجب فحص المشرف قبل قبول العضوية للتأكد من
BR-01.

## 25. PostgreSQL ENUM `team_invitation_status`

القيم:

- `pending`
- `accepted`
- `rejected`
- `expired`
- `cancelled`

## 26. جدول `team_invitations`

| اسم العمود           | النوع                    | القيود                      | الوصف                         |
|----------------------|--------------------------|-----------------------------|-------------------------------|
| `id`                 | `bigint`                 | PK, identity                | معرف الدعوة.                  |
| `team_id`            | `bigint`                 | NOT NULL, FK                | الفريق.                       |
| `invited_student_id` | `bigint`                 | NOT NULL, FK                | الطالب المدعو.                |
| `invited_by`         | `bigint`                 | NOT NULL, FK                | قائد الفريق الذي أرسل الدعوة. |
| `status`             | `team_invitation_status` | NOT NULL, DEFAULT `pending` | حالة الدعوة.                  |
| `responded_at`       | `timestamptz`            | NULL                        | وقت الرد.                     |
| `created_at`         | `timestamptz`            | NOT NULL                    | وقت الدعوة.                   |
| `updated_at`         | `timestamptz`            | NOT NULL                    | وقت التعديل.                  |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Partial Unique: `uq_pending_team_invitation` على (`team_id`,
  `invited_student_id`) WHERE `status = 'pending'`.
- Index: `idx_team_invitations_student_status` على
  (`invited_student_id`, `status`).
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.
- FK: `invited_student_id -> users.id`, `ON DELETE RESTRICT`.
- FK: `invited_by -> users.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

حالة الدعوة مستقلة عن عضوية الفريق لأن قبول الدعوة يؤدي إلى إنشاء
`team_members` فقط بعد التحقق من أن الدعوة ما زالت صالحة وأن الفريق لم
يتجاوز سعته.

------------------------------------------------------------------------

# هـ. المراحل والتسليمات

## 27. PostgreSQL ENUM `evaluation_type`

القيم المحددة في FR-25:

- `pass_fail`
- `numeric`

## 28. جدول `stage_templates`

| اسم العمود         | النوع             | القيود                   | الوصف                          |
|--------------------|-------------------|--------------------------|--------------------------------|
| `id`               | `bigint`          | PK, identity             | معرف قالب المراحل.             |
| `faculty_id`       | `bigint`          | NOT NULL, FK             | الكلية التي يطبق عليها القالب. |
| `department_id`    | `bigint`          | NULL, FK                 | القسم إن كان القالب خاصاً بقسم. |
| `academic_term_id` | `bigint`          | NOT NULL, FK             | الفترة الأكاديمية.             |
| `name`             | `varchar(255)`    | NOT NULL                 | اسم القالب.                    |
| `evaluation_type`  | `evaluation_type` | NOT NULL                 | نوع التقييم المحدد للقالب.     |
| `is_active`        | `boolean`         | NOT NULL, DEFAULT `true` | حالة القالب.                   |
| `created_at`       | `timestamptz`     | NOT NULL                 | وقت الإنشاء.                   |
| `updated_at`       | `timestamptz`     | NOT NULL                 | وقت التعديل.                   |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_stage_templates_scope_term` على (`faculty_id`,
  `department_id`, `academic_term_id`).
- FK: `faculty_id -> faculties.id`, `ON DELETE RESTRICT`.
- FK: `department_id -> departments.id`, `ON DELETE RESTRICT`.
- FK: `academic_term_id -> academic_terms.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

FR-18 يطلب قوالب على مستوى الكلية/القسم، لذلك تم وضع النطاق الأكاديمي
على القالب بدلاً من ربط القالب بمشرف واحد.

## 29. جدول `stages`

يمثل نسخة تشغيلية من مرحلة قالب على فريق محدد.

| اسم العمود          | النوع             | القيود                    | الوصف                                |
|---------------------|-------------------|---------------------------|--------------------------------------|
| `id`                | `bigint`          | PK, identity              | معرف المرحلة.                        |
| `stage_template_id` | `bigint`          | NOT NULL, FK              | القالب الأصلي.                       |
| `team_id`           | `bigint`          | NOT NULL, FK              | الفريق الذي يطبق عليه.               |
| `name`              | `varchar(255)`    | NOT NULL                  | اسم المرحلة وقت التطبيق.             |
| `description`       | `text`            | NULL                      | وصف المرحلة.                         |
| `due_at`            | `timestamptz`     | NOT NULL                  | الموعد النهائي الحالي.               |
| `weight`            | `numeric(5,2)`    | NULL                      | وزن المرحلة عندما يستخدم تقييم رقمي. |
| `evaluation_type`   | `evaluation_type` | NOT NULL                  | نوع التقييم لهذه المرحلة.            |
| `is_locked`         | `boolean`         | NOT NULL, DEFAULT `false` | قفل المرحلة من استقبال نسخ جديدة.    |
| `locked_at`         | `timestamptz`     | NULL                      | وقت القفل.                           |
| `created_at`        | `timestamptz`     | NOT NULL                  | وقت الإنشاء.                         |
| `updated_at`        | `timestamptz`     | NOT NULL                  | وقت التعديل.                         |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_stages_template_team` على (`stage_template_id`, `team_id`)
  إذا كان لكل قالب نسخة واحدة لكل فريق. **هذه فرضية تنفيذية تحتاج تأكيداً
  من المالك إذا كان الفريق يمكن أن يحمل أكثر من نسخة من نفس القالب.**
- Index: `idx_stages_team_due` على (`team_id`, `due_at`).
- Index: `idx_stages_due_at` على `due_at` لدعم التنبيهات الخاصة
  بالمواعيد.
- FK: `stage_template_id -> stage_templates.id`, `ON DELETE RESTRICT`.
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.
- Check: `weight IS NULL OR (weight >= 0 AND weight <= 100)`.

### ملاحظة تصميمية

المرحلة التشغيلية يجب أن تحمل `due_at` الخاص بالفريق لأن FR-20أ يسمح
بتمديد الموعد لمرحلة معينة، ولأن تعديل قالب لاحقاً لا ينبغي أن يعيد كتابة
تاريخ مرحلة قيد التنفيذ دون قرار صريح.

## 30. جدول `stage_deadline_extensions`

| اسم العمود    | النوع         | القيود       | الوصف                   |
|---------------|---------------|--------------|-------------------------|
| `id`          | `bigint`      | PK, identity | معرف التمديد.           |
| `stage_id`    | `bigint`      | NOT NULL, FK | المرحلة.                |
| `old_due_at`  | `timestamptz` | NOT NULL     | الموعد السابق.          |
| `new_due_at`  | `timestamptz` | NOT NULL     | الموعد الجديد.          |
| `extended_by` | `bigint`      | NOT NULL, FK | المنسق الذي مدد الموعد. |
| `reason`      | `text`        | NULL         | سبب التمديد.            |
| `created_at`  | `timestamptz` | NOT NULL     | وقت التمديد.            |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_stage_deadline_extensions_stage_created` على (`stage_id`,
  `created_at`).
- FK: `stage_id -> stages.id`, `ON DELETE RESTRICT`.
- FK: `extended_by -> users.id`, `ON DELETE RESTRICT`.
- Check: `new_due_at > old_due_at`.

### ملاحظة تصميمية

FR-20أ يطلب تمديداً رسمياً؛ حفظ كل تمديد يحافظ على تاريخ التغييرات بدلاً من
الاكتفاء بالموعد الأخير.

## 31. جدول `submissions`

يمثل عملية التسليم المنطقية لمرحلة، بينما الملفات الفعلية والنسخ تحفظ في
`submission_versions`.

| اسم العمود     | النوع               | القيود                    | الوصف                                             |
|----------------|---------------------|---------------------------|---------------------------------------------------|
| `id`           | `bigint`            | PK, identity              | معرف التسليم.                                     |
| `stage_id`     | `bigint`            | NOT NULL, FK              | المرحلة.                                          |
| `team_id`      | `bigint`            | NOT NULL, FK              | الفريق.                                           |
| `submitted_by` | `bigint`            | NOT NULL, FK              | العضو الذي نفذ التسليم.                           |
| `status`       | `submission_status` | NOT NULL                  | حالة التسليم، مثل submitted/locked حسب سير العمل. |
| `submitted_at` | `timestamptz`       | NULL                      | وقت آخر تسليم.                                    |
| `is_late`      | `boolean`           | NOT NULL, DEFAULT `false` | هل التسليم متأخر؟                                 |
| `text_content` | `text`              | NULL                      | النص المسموح به داخل المنصة.                      |
| `external_url` | `text`              | NULL                      | الرابط الخارجي عند استخدامه.                      |
| `created_at`   | `timestamptz`       | NOT NULL                  | وقت الإنشاء.                                      |
| `updated_at`   | `timestamptz`       | NOT NULL                  | وقت التعديل.                                      |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_submissions_stage_team` على (`stage_id`, `team_id`).
- Index: `idx_submissions_team_stage` على (`team_id`, `stage_id`).
- Index: `idx_submissions_late` على `is_late`.
- FK: `stage_id -> stages.id`, `ON DELETE RESTRICT`.
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.
- FK: `submitted_by -> users.id`, `ON DELETE RESTRICT`.
- Check: لا يمكن أن يكون `text_content` و`external_url` ونسخة ملف كلها
  فارغة عند إنشاء تسليم فعلي؛ هذا يعتمد على نوع التسليم المحدد، والوثيقة
  لا تقدم enum صريحاً لنوع التسليم، لذلك يتحقق التطبيق.

### ملاحظة تصميمية

الفصل بين `submissions` و`submission_versions` ضروري لتنفيذ FR-22:
التسليم ككيان منطقي ثابت، والنسخ ككيانات قابلة للاستبدال بحد أقصى
نسختين.

## 32. PostgreSQL ENUM `submission_version_kind`

القيم:

- `original`
- `latest`

## 33. جدول `submission_versions`

| اسم العمود          | النوع                     | القيود       | الوصف                                                                     |
|---------------------|---------------------------|--------------|---------------------------------------------------------------------------|
| `id`                | `bigint`                  | PK, identity | معرف النسخة.                                                              |
| `submission_id`     | `bigint`                  | NOT NULL, FK | التسليم.                                                                  |
| `version_number`    | `smallint`                | NOT NULL     | رقم النسخة.                                                               |
| `kind`              | `submission_version_kind` | NOT NULL     | الأصلية أو الأخيرة.                                                       |
| `storage_disk`      | `varchar(50)`             | NOT NULL     | اسم disk المتوافق مع Laravel/S3.                                          |
| `storage_key`       | `text`                    | NOT NULL     | مفتاح object في S3-compatible storage.                                    |
| `original_filename` | `varchar(255)`            | NOT NULL     | الاسم الأصلي.                                                             |
| `mime_type`         | `varchar(150)`            | NOT NULL     | MIME type بعد التحقق.                                                     |
| `size_bytes`        | `bigint`                  | NOT NULL     | الحجم.                                                                    |
| `sha256`            | `char(64)`                | NULL         | بصمة الملف عند توفرها.                                                    |
| `created_by`        | `bigint`                  | NOT NULL, FK | المستخدم الذي رفع النسخة.                                                 |
| `created_at`        | `timestamptz`             | NOT NULL     | وقت الرفع.                                                                |
| `deleted_at`        | `timestamptz`             | NULL         | Soft Delete للـ metadata عند الحاجة؛ حذف object يتم عبر Queue وفق FR-22أ. |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_submission_versions_number` على (`submission_id`,
  `version_number`).
- Partial Unique: `uq_submission_versions_kind` على (`submission_id`,
  `kind`) WHERE `deleted_at IS NULL`.
- Index: `idx_submission_versions_submission_created` على
  (`submission_id`, `created_at`).
- FK: `submission_id -> submissions.id`, `ON DELETE RESTRICT`.
- FK: `created_by -> users.id`, `ON DELETE RESTRICT`.
- Check: `version_number IN (1,2)`.
- Check: `size_bytes > 0`.

### ملاحظة تصميمية

النسختان الأقصى منصوص عليهما صراحة في FR-22. لا تحذف قاعدة البيانات
metadata فوراً عند حذف object من S3؛ بل تسجل عملية الحذف في audit log وفق
FR-22أ.

## 34. PostgreSQL ENUM `revision_request_status`

القيم:

- `open`
- `resolved`
- `cancelled`

## 35. جدول `submission_revision_requests`

يمثل طلب التعديل الذي ينشئه المشرف وفق FR-23.

| اسم العمود      | النوع                     | القيود                   | الوصف                   |
|-----------------|---------------------------|--------------------------|-------------------------|
| `id`            | `bigint`                  | PK, identity             | معرف الطلب.             |
| `submission_id` | `bigint`                  | NOT NULL, FK             | التسليم المطلوب تعديله. |
| `requested_by`  | `bigint`                  | NOT NULL, FK             | المشرف.                 |
| `notes`         | `text`                    | NOT NULL                 | ملاحظات إلزامية.        |
| `status`        | `revision_request_status` | NOT NULL, DEFAULT `open` | حالة الطلب.             |
| `resolved_at`   | `timestamptz`             | NULL                     | وقت الحل.               |
| `created_at`    | `timestamptz`             | NOT NULL                 | وقت الطلب.              |
| `updated_at`    | `timestamptz`             | NOT NULL                 | وقت التعديل.            |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_revision_requests_submission_status` على (`submission_id`,
  `status`).
- Index: `idx_revision_requests_requested_by_created` على
  (`requested_by`, `created_at`).
- FK: `submission_id -> submissions.id`, `ON DELETE RESTRICT`.
- FK: `requested_by -> users.id`, `ON DELETE RESTRICT`.
- Check: `length(btrim(notes)) > 0`.

### ملاحظة تصميمية

عدد طلبات التعديل غير محدود حسب FR-23، لذلك لا يوجد unique يمنع وجود
طلبات متتابعة.

## 36. جدول `evaluations`

| اسم العمود      | النوع               | القيود       | الوصف                                    |
|-----------------|---------------------|--------------|------------------------------------------|
| `id`            | `bigint`            | PK, identity | معرف التقييم.                            |
| `stage_id`      | `bigint`            | NOT NULL, FK | المرحلة.                                 |
| `team_id`       | `bigint`            | NOT NULL, FK | الفريق.                                  |
| `evaluator_id`  | `bigint`            | NOT NULL, FK | المشرف الذي قيّم.                         |
| `status`        | `evaluation_status` | NOT NULL     | حالة التقييم، مثل draft/approved.        |
| `score_numeric` | `numeric(5,2)`      | NULL         | الدرجة 0–100 عند التقييم الرقمي.         |
| `pass_fail`     | `boolean`           | NULL         | نتيجة Pass/Fail عند نوع المرحلة المناسب. |
| `comments`      | `text`              | NULL         | ملاحظات المشرف.                          |
| `approved_at`   | `timestamptz`       | NULL         | وقت اعتماد التقييم.                      |
| `created_at`    | `timestamptz`       | NOT NULL     | وقت الإنشاء.                             |
| `updated_at`    | `timestamptz`       | NOT NULL     | وقت التعديل.                             |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_evaluations_stage_team` على (`stage_id`, `team_id`).
- Index: `idx_evaluations_evaluator_status` على (`evaluator_id`,
  `status`).
- Index: `idx_evaluations_team` على `team_id`.
- FK: `stage_id -> stages.id`, `ON DELETE RESTRICT`.
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.
- FK: `evaluator_id -> supervisor_profiles.id`, `ON DELETE RESTRICT`.
- Check: `score_numeric IS NULL OR score_numeric BETWEEN 0 AND 100`.
- Check: لا يسمح النظام بتعبئة `score_numeric` و`pass_fail` معاً؛ نوع
  المرحلة يحدد أي حقل يستخدم. التحقق يحتاج trigger أو التطبيق، والأفضل
  application validation مع check إضافي يعتمد على
  `stages.evaluation_type` غير المتاح مباشرة في CHECK عبر علاقة.

### ملاحظة تصميمية

لا توجد جداول Rubric أو Peer Evaluation لأنهما خارج نطاق الإصدار.
التقييم سجل واحد لكل فريق/مرحلة، والمشرف هو المقيم الوحيد وفق FR-24.

------------------------------------------------------------------------

# و. التواصل والاجتماعات

## 37. جدول `conversations`

| اسم العمود    | النوع         | القيود                     | الوصف                          |
|---------------|---------------|----------------------------|--------------------------------|
| `id`          | `bigint`      | PK, identity               | معرف القناة.                   |
| `team_id`     | `bigint`      | NOT NULL, UNIQUE, FK       | الفريق؛ قناة واحدة لكل فريق.   |
| `status`      | `varchar(30)` | NOT NULL, DEFAULT `active` | حالة القناة.                   |
| `archived_at` | `timestamptz` | NULL                       | وقت الأرشفة عند إغلاق المشروع. |
| `created_at`  | `timestamptz` | NOT NULL                   | وقت الإنشاء.                   |
| `updated_at`  | `timestamptz` | NOT NULL                   | وقت التعديل.                   |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_conversations_team_id` على `team_id`.
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.

### ملاحظة تصميمية

FR-27 ينص صراحة على قناة واحدة لكل فريق ولا توجد محادثات فردية، لذلك
العلاقة واحد-لواحد بين الفريق والقناة.

## 38. جدول `messages`

| اسم العمود        | النوع         | القيود       | الوصف                          |
|-------------------|---------------|--------------|--------------------------------|
| `id`              | `bigint`      | PK, identity | معرف الرسالة.                  |
| `conversation_id` | `bigint`      | NOT NULL, FK | القناة.                        |
| `sender_id`       | `bigint`      | NOT NULL, FK | المرسل.                        |
| `body`            | `text`        | NOT NULL     | نص الرسالة.                    |
| `created_at`      | `timestamptz` | NOT NULL     | وقت الإرسال.                   |
| `updated_at`      | `timestamptz` | NOT NULL     | وقت التعديل إن سمح به التطبيق. |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_messages_conversation_created` على (`conversation_id`,
  `created_at`).
- FK: `conversation_id -> conversations.id`, `ON DELETE RESTRICT`.
- FK: `sender_id -> users.id`, `ON DELETE RESTRICT`.
- Check: `length(btrim(body)) > 0`.

### ملاحظة تصميمية

محتوى الرسائل خاص بأعضاء الفريق والمشرف. FR-27أ يمنع المنسق والأدمن من
رؤية المحتوى؛ هذا شرط authorization وليس قيداً علائقياً.

## 39. PostgreSQL ENUM `meeting_status`

القيم:

- `scheduled`
- `cancelled`
- `completed`

## 40. جدول `meetings`

| اسم العمود      | النوع            | القيود                        | الوصف                          |
|-----------------|------------------|-------------------------------|--------------------------------|
| `id`            | `bigint`         | PK, identity                  | معرف الاجتماع.                 |
| `team_id`       | `bigint`         | NOT NULL, FK                  | الفريق.                        |
| `supervisor_id` | `bigint`         | NOT NULL, FK                  | المشرف الذي جدوله.             |
| `title`         | `varchar(255)`   | NOT NULL                      | عنوان الاجتماع.                |
| `starts_at`     | `timestamptz`    | NOT NULL                      | بداية الاجتماع.                |
| `ends_at`       | `timestamptz`    | NOT NULL                      | نهاية الاجتماع.                |
| `meeting_url`   | `text`           | NULL                          | الرابط الذي يضعه المشرف يدوياً. |
| `status`        | `meeting_status` | NOT NULL, DEFAULT `scheduled` | حالة الاجتماع.                 |
| `cancelled_at`  | `timestamptz`    | NULL                          | وقت الإلغاء.                   |
| `created_at`    | `timestamptz`    | NOT NULL                      | وقت الإنشاء.                   |
| `updated_at`    | `timestamptz`    | NOT NULL                      | وقت التعديل.                   |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_meetings_team_starts` على (`team_id`, `starts_at`).
- Index: `idx_meetings_supervisor_starts` على (`supervisor_id`,
  `starts_at`).
- FK: `team_id -> teams.id`, `ON DELETE RESTRICT`.
- FK: `supervisor_id -> supervisor_profiles.id`, `ON DELETE RESTRICT`.
- Check: `ends_at > starts_at`.

### ملاحظة تصميمية

لا يوجد حقل لتوليد رابط اجتماع تلقائياً لأن FR-28ج ينص على أن المشرف يلصق
الرابط يدوياً.

## 41. جدول `meeting_minutes`

| اسم العمود        | النوع         | القيود               | الوصف                    |
|-------------------|---------------|----------------------|--------------------------|
| `id`              | `bigint`      | PK, identity         | معرف المحضر.             |
| `meeting_id`      | `bigint`      | NOT NULL, UNIQUE, FK | الاجتماع.                |
| `author_id`       | `bigint`      | NOT NULL, FK         | قائد الفريق كاتب المحضر. |
| `content`         | `text`        | NOT NULL             | نص المحضر.               |
| `supervisor_note` | `text`        | NULL                 | ملاحظة المشرف.           |
| `created_at`      | `timestamptz` | NOT NULL             | وقت إنشاء المحضر.        |
| `updated_at`      | `timestamptz` | NOT NULL             | وقت آخر تعديل.           |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Unique: `uq_meeting_minutes_meeting_id` على `meeting_id`.
- Index: `idx_meeting_minutes_author` على `author_id`.
- FK: `meeting_id -> meetings.id`, `ON DELETE RESTRICT`.
- FK: `author_id -> users.id`, `ON DELETE RESTRICT`.
- Check: `length(btrim(content)) > 0`.

### ملاحظة تصميمية

FR-29ج يجعل المحضر نصياً فقط، لذلك لا توجد علاقة ملفات. صلاحية الكتابة
لقائد الفريق وحده، وتسجيل التعديلات يتم في `audit_logs` وفق FR-29ب
وBR-10.

------------------------------------------------------------------------

# ز. الإشعارات

## 42. جدول `notifications`

يمثل إشعارات Laravel داخل المنصة مع بيانات الترجمة المطلوبة في FR-32د.

| اسم العمود        | النوع          | القيود                   | الوصف                             |
|-------------------|----------------|--------------------------|-----------------------------------|
| `id`              | `uuid`         | PK                       | معرف الإشعار.                     |
| `user_id`         | `bigint`       | NOT NULL, FK             | المستلم.                          |
| `translation_key` | `varchar(255)` | NOT NULL                 | مفتاح الترجمة الذي يرسله Backend. |
| `variables`       | `jsonb`        | NOT NULL, DEFAULT `'{}'` | متغيرات الترجمة.                  |
| `read_at`         | `timestamptz`  | NULL                     | وقت القراءة.                      |
| `created_at`      | `timestamptz`  | NOT NULL                 | وقت الإشعار.                      |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_notifications_user_read_created` على (`user_id`,
  `read_at`, `created_at`).
- FK: `user_id -> users.id`, `ON DELETE CASCADE`.

### ملاحظة تصميمية

Laravel Notifications تستخدم معرفاً UUID عادةً، كما أن FR-32د يطلب
`translation_key + variables` بدلاً من نص جاهز. هذا يسمح لـ React/i18next
بترجمة الإشعار محلياً.

------------------------------------------------------------------------

# ح. التدقيق

## 43. جدول `audit_logs`

Append-only وفق FR-40أ.

| اسم العمود    | النوع          | القيود       | الوصف                                                     |
|---------------|----------------|--------------|-----------------------------------------------------------|
| `id`          | `bigint`       | PK, identity | معرف سجل التدقيق.                                         |
| `actor_id`    | `bigint`       | NULL, FK     | المستخدم الذي نفذ العملية؛ NULL للعمليات النظامية إن لزم. |
| `action`      | `varchar(150)` | NOT NULL     | اسم العملية.                                              |
| `entity_type` | `varchar(150)` | NOT NULL     | نوع الكيان.                                               |
| `entity_id`   | `varchar(100)` | NOT NULL     | معرف الكيان المستهدف.                                     |
| `old_value`   | `jsonb`        | NULL         | الحالة السابقة.                                           |
| `new_value`   | `jsonb`        | NULL         | الحالة الجديدة.                                           |
| `ip_address`  | `inet`         | NULL         | عنوان IP.                                                 |
| `user_agent`  | `text`         | NULL         | User Agent.                                               |
| `created_at`  | `timestamptz`  | NOT NULL     | وقت العملية.                                              |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_audit_logs_entity` على (`entity_type`, `entity_id`).
- Index: `idx_audit_logs_actor_created` على (`actor_id`, `created_at`).
- Index: `idx_audit_logs_created_at` على `created_at`.
- FK: `actor_id -> users.id`, `ON DELETE SET NULL`.
- لا يوجد Unique لأن عمليتين متطابقتين قد تحدثان في أوقات مختلفة.

### ملاحظة تصميمية

FR-40 يفرض Append-only ولا تعديل ولا حذف. يجب منع `UPDATE` و`DELETE`
للتطبيق على هذا الجدول، وليس الاكتفاء بثقة الـ ORM. عمليات الأرشفة
السنوية يجب أن تنتج نسخاً محفوظة في `audit_logs_archive` دون تعديل السجل
الأصلي قبل انقضاء سياسة الاحتفاظ.

## 44. جدول `audit_logs_archive`

جدول أرشيفي طويل الأجل لسجل التدقيق السنوي.

| اسم العمود    | النوع          | القيود   | الوصف                                       |
|---------------|----------------|----------|---------------------------------------------|
| `id`          | `bigint`       | PK       | معرف سجل الأرشيف، يحتفظ بمعرف السجل الأصلي. |
| `actor_id`    | `bigint`       | NULL     | معرف المنفذ وقت الأرشفة.                    |
| `action`      | `varchar(150)` | NOT NULL | العملية.                                    |
| `entity_type` | `varchar(150)` | NOT NULL | نوع الكيان.                                 |
| `entity_id`   | `varchar(100)` | NOT NULL | معرف الكيان.                                |
| `old_value`   | `jsonb`        | NULL     | الحالة السابقة.                             |
| `new_value`   | `jsonb`        | NULL     | الحالة الجديدة.                             |
| `ip_address`  | `inet`         | NULL     | IP.                                         |
| `user_agent`  | `text`         | NULL     | User Agent.                                 |
| `created_at`  | `timestamptz`  | NOT NULL | وقت العملية الأصلي.                         |
| `archived_at` | `timestamptz`  | NOT NULL | وقت الأرشفة.                                |

### Indexes / Unique / Foreign Keys

- PK: `id`.
- Index: `idx_audit_logs_archive_entity` على (`entity_type`,
  `entity_id`).
- Index: `idx_audit_logs_archive_created_at` على `created_at`.
- Index: `idx_audit_logs_archive_archived_at` على `archived_at`.
- لا FK إلى `users` حتى لا يصبح الأرشيف معتمداً على بقاء حساب المستخدم.

### ملاحظة تصميمية

الوثيقة تحدد أرشفة سنوية والاحتفاظ خمس سنوات على الأقل؛ فصل الأرشيف عن
الجدول التشغيلي يقلل حجم الاستعلامات اليومية دون فقد التاريخ.

------------------------------------------------------------------------

# 45. العلاقات الرئيسية في ERD

``` mermaid
erDiagram
    FACULTIES ||--o{ DEPARTMENTS : contains
    FACULTIES ||--o{ USERS : scopes
    DEPARTMENTS ||--o{ USERS : scopes
    ACADEMIC_TERMS ||--o{ PREAPPROVED_STUDENT_IDS : validates
    FACULTIES ||--o{ PREAPPROVED_STUDENT_IDS : scopes
    DEPARTMENTS ||--o{ PREAPPROVED_STUDENT_IDS : scopes
    USERS ||--o{ PREAPPROVED_STUDENT_IDS : uploads

    ROLES ||--o{ USERS : assigns
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : contains

    USERS ||--|| SUPERVISOR_PROFILES : has
    SUPERVISOR_PROFILES ||--o{ SUPERVISOR_PROFILE_TAG : uses
    TAGS ||--o{ SUPERVISOR_PROFILE_TAG : labels
    SUPERVISOR_PROFILES ||--o{ SUPERVISOR_CAPACITY_HISTORIES : changes
    USERS ||--o{ SUPERVISOR_CAPACITY_HISTORIES : changes

    USERS ||--o{ SUPERVISOR_REGISTRATIONS : registers
    SUPERVISOR_PROFILES ||--o{ SUPERVISOR_REGISTRATIONS : receives
    ACADEMIC_TERMS ||--o{ SUPERVISOR_REGISTRATIONS : scopes

    USERS ||--o{ WAITLIST : waits
    SUPERVISOR_PROFILES ||--o{ WAITLIST : relates
    ACADEMIC_TERMS ||--o{ WAITLIST : scopes
    USERS ||--o{ WAITLIST : resolves

    ACADEMIC_TERMS ||--o{ TEAMS : scopes
    SUPERVISOR_PROFILES ||--o{ TEAMS : supervises
    USERS ||--o{ TEAMS : leads
    TEAMS ||--o{ TEAM_MEMBERS : contains
    USERS ||--o{ TEAM_MEMBERS : joins
    TEAMS ||--o{ TEAM_INVITATIONS : sends
    USERS ||--o{ TEAM_INVITATIONS : receives
    USERS ||--o{ TEAM_INVITATIONS : sends_as_leader

    FACULTIES ||--o{ STAGE_TEMPLATES : owns
    DEPARTMENTS ||--o{ STAGE_TEMPLATES : scopes
    ACADEMIC_TERMS ||--o{ STAGE_TEMPLATES : scopes
    STAGE_TEMPLATES ||--o{ STAGES : instantiates
    TEAMS ||--o{ STAGES : receives
    STAGES ||--o{ STAGE_DEADLINE_EXTENSIONS : extends
    USERS ||--o{ STAGE_DEADLINE_EXTENSIONS : extends

    STAGES ||--o{ SUBMISSIONS : receives
    TEAMS ||--o{ SUBMISSIONS : owns
    USERS ||--o{ SUBMISSIONS : submits
    SUBMISSIONS ||--o{ SUBMISSION_VERSIONS : versions
    USERS ||--o{ SUBMISSION_VERSIONS : uploads
    SUBMISSIONS ||--o{ SUBMISSION_REVISION_REQUESTS : requests
    USERS ||--o{ SUBMISSION_REVISION_REQUESTS : requests_as_supervisor
    STAGES ||--o{ EVALUATIONS : evaluated
    TEAMS ||--o{ EVALUATIONS : receives
    SUPERVISOR_PROFILES ||--o{ EVALUATIONS : evaluates

    TEAMS ||--|| CONVERSATIONS : has
    CONVERSATIONS ||--o{ MESSAGES : contains
    USERS ||--o{ MESSAGES : sends
    TEAMS ||--o{ MEETINGS : has
    SUPERVISOR_PROFILES ||--o{ MEETINGS : schedules
    MEETINGS ||--|| MEETING_MINUTES : documented
    USERS ||--o{ MEETING_MINUTES : authors

    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ AUDIT_LOGS : acts
```

------------------------------------------------------------------------

# 46. Triggers

الوثيقة تحدد الحاجة إلى
`SELECT supervisor_profiles.* FROM supervisor_profiles WHERE supervisor_profiles.id = :supervisor_profile_id FOR UPDATE`
وAppend-only Audit Log، لكنها لا تحدد مجموعة triggers بعينها. لذلك لا
ينبغي اختراع business logic مخفي داخل triggers. المقترح المقيد
بالمتطلبات:

## 46.1 Trigger لمنع تعديل/حذف `audit_logs`

يجب أن يمنع `UPDATE` و`DELETE` على `audit_logs` في قاعدة البيانات نفسها،
بحيث لا يمكن لتطبيق Laravel تجاوز FR-40أ عن طريق الخطأ.

الـ trigger لا يغير البيانات؛ بل يرفع exception عند محاولة التعديل أو
الحذف.

## 46.2 قفل السعة

**لا يُنفذ تجاوز السعة كـ trigger.** FR-10أ يحدد صراحة أن التسجيل يتم
داخل transaction مع
`SELECT supervisor_profiles.* FROM supervisor_profiles WHERE supervisor_profiles.id = :supervisor_profile_id FOR UPDATE`
على صف المشرف ثم فحص السعة. لذلك يجب أن يبقى هذا السلوك في application
service/transaction وليس trigger غير موثق.

## 46.3 القفل التلقائي للفريق

FR-16 يفرض القفل عند اكتمال الحجم. يمكن تنفيذه في service transaction
بعد إضافة العضو. الوثيقة لا تطلب trigger، ولذلك لا يثبت هذا الملف
trigger خاصاً به.

------------------------------------------------------------------------

# 47. Partial Indexes

Partial indexes ضرورية لأن عدداً من القيود يتعلق بالحالات النشطة فقط:

| الجدول                     | الفهرس                               | الشرط                                              | سبب الاستخدام                                                     |
|----------------------------|--------------------------------------|----------------------------------------------------|-------------------------------------------------------------------|
| `users`                    | `uq_users_university_id_active`      | `deleted_at IS NULL AND university_id IS NOT NULL` | منع تكرار الهوية النشطة مع السماح بحفظ السجل المحذوف Soft Delete. |
| `supervisor_registrations` | `uq_active_student_registration`     | `status = 'active'`                                | تطبيق BR-08/FR-09 على التسجيل الفعال.                             |
| `waitlist`                 | `uq_waitlist_pending_student_term`   | `status = 'pending'`                               | منع تكرار حالة تعليق فعالة.                                       |
| `team_members`             | `uq_active_team_member_student`      | `left_at IS NULL`                                  | منع الطالب من عضوية فريقين فعالين.                                |
| `team_members`             | `uq_active_team_member_team_student` | `left_at IS NULL`                                  | منع تكرار العضوية داخل الفريق.                                    |
| `team_invitations`         | `uq_pending_team_invitation`         | `status = 'pending'`                               | منع الدعوة المعلقة المكررة.                                       |
| `submission_versions`      | `uq_submission_versions_kind`        | `deleted_at IS NULL`                               | منع وجود أكثر من original/latest فعال لنفس التسليم.               |

------------------------------------------------------------------------

# 48. Check Constraints

| الجدول                          | Check                                                      | الغرض                        |
|---------------------------------|------------------------------------------------------------|------------------------------|
| `academic_terms`                | `ends_at > starts_at`                                      | فترة زمنية صحيحة.            |
| `supervisor_profiles`           | `capacity > 0`                                             | السعة لا تكون صفرية/سالبة.   |
| `supervisor_capacity_histories` | `new_capacity > 0`                                         | تاريخ سعة صحيح.              |
| `teams`                         | `team_size_limit > 0`                                      | حجم فريق صحيح.               |
| `stages`                        | `weight IS NULL OR (weight >= 0 AND weight <= 100)`        | منع وزن خارج المجال.         |
| `stage_deadline_extensions`     | `new_due_at > old_due_at`                                  | التمديد فعلاً تمديد.          |
| `submission_versions`           | `version_number IN (1,2)`                                  | تطبيق FR-22.                 |
| `submission_versions`           | `size_bytes > 0`                                           | حجم ملف صالح.                |
| `submission_revision_requests`  | `length(btrim(notes)) > 0`                                 | ملاحظات طلب التعديل إلزامية. |
| `messages`                      | `length(btrim(body)) > 0`                                  | منع الرسائل الفارغة.         |
| `meetings`                      | `ends_at > starts_at`                                      | مدة اجتماع صحيحة.            |
| `meeting_minutes`               | `length(btrim(content)) > 0`                               | محضر غير فارغ.               |
| `evaluations`                   | `score_numeric IS NULL OR score_numeric BETWEEN 0 AND 100` | الدرجة الرقمية 0–100.        |

القواعد التي تعتمد على صفوف أخرى أو على حالة workflow لا يجب تحويلها إلى
`CHECK` بسيط؛ مثال ذلك سعة المشرف بالنسبة لحجم الفريق، وأن يكون عضو
الفريق مسجلاً لدى نفس المشرف، وأن يكون المقيم هو مشرف الفريق.

------------------------------------------------------------------------

# 49. PostgreSQL ENUM Types

الـ ENUMs المستخدمة في المخطط:

| ENUM                      | القيم                                                          |
|---------------------------|----------------------------------------------------------------|
| `user_status`             | `pending`, `active`, `suspended`, `disabled`                   |
| `user_role_scope`         | `student`, `team_leader`, `supervisor`, `coordinator`, `admin` |
| `registration_status`     | `active`, `cancelled`, `completed`                             |
| `waitlist_status`         | `pending`, `resolved`, `cancelled`                             |
| `team_status`             | `forming`, `locked`, `closed`                                  |
| `team_invitation_status`  | `pending`, `accepted`, `rejected`, `expired`, `cancelled`      |
| `evaluation_type`         | `pass_fail`, `numeric`                                         |
| `submission_version_kind` | `original`, `latest`                                           |
| `revision_request_status` | `open`, `resolved`, `cancelled`                                |
| `meeting_status`          | `scheduled`, `cancelled`, `completed`                          |

ملاحظة: بعض الحالات مثل `submission.status` و`evaluation.status` لم تحصل
على قائمة قيم رسمية في وثيقة المتطلبات، لذلك لم تُحوّل إلى PostgreSQL ENUM
حتى لا نخترع مجموعة قيم غير منصوص عليها.

------------------------------------------------------------------------

# 50. استراتيجية Soft Delete

## 50.1 `users`

يستخدم `deleted_at` للحسابات التي يسمح الأدمن بحذفها، مع بقاء التاريخ
المرتبط بها قابلاً للتدقيق. لا يعني Soft Delete حذف بياناتها الأكاديمية.

## 50.2 `submission_versions`

يمكن استخدام `deleted_at` على metadata عندما تستبدل نسخة قديمة، بينما
حذف object الحقيقي من S3 يتم بواسطة Redis Queue وفق FR-22أ. يجب ألا يؤدي
حذف object إلى فقدان سجل التدقيق.

## 50.3 الجداول الأكاديمية والتاريخية

لا تستخدم `ON DELETE CASCADE` لحذف التاريخ الأكاديمي. الجداول مثل
`teams`, `team_members`, `evaluations`, `meetings`, `meeting_minutes`,
`audit_logs` تحفظ التاريخ. حذف كيان مرتبط بتاريخ فعّال يجب أن يكون ممنوعاً
أو يمر بإجراء إداري موثق.

## 50.4 المشرف

FR-39 ينص على أن انسحاب المشرف لا يحذف الحساب بل يعلقه. لذلك **انسحاب
المشرف ليس Soft Delete**؛ الحالة تصبح `suspended` وتبقى البيانات.

------------------------------------------------------------------------

# 51. استراتيجية Audit Logging — Append-only

## 51.1 ما الذي يسجل؟

وفق FR-40:

- العمليات الأكاديمية.
- الدرجات.
- التسليمات.
- الحسابات.
- الفرق.
- تعديل المحاضر.
- عمليات التوزيع اليدوي.
- تغيير القائد.
- فك القفل.
- نقل الطالب/الفريق.
- تعديل قالب المرحلة عندما يقوم به المشرف.

## 51.2 شكل السجل

كل سجل يحتوي على:

- `actor_id`
- `action`
- `entity_type`
- `entity_id`
- `old_value` JSONB
- `new_value` JSONB
- `ip_address`
- `user_agent`
- `created_at`

## 51.3 Append-only

لا توجد عمليات UPDATE/DELETE من التطبيق. يضاف سجل جديد لكل تغيير. يجب
حماية الجدول أيضاً على مستوى PostgreSQL من UPDATE/DELETE.

## 51.4 الاحتفاظ والأرشفة

FR-40د يحدد الاحتفاظ لمدة **5 سنوات على الأقل** مع أرشفة سنوية. تم لذلك
توفير `audit_logs_archive` ككيان أرشيفي.

------------------------------------------------------------------------

# 52. استراتيجية JSONB

تستخدم `jsonb` فقط عندما تكون طبيعة البيانات ديناميكية أو عندما تنص
الوثيقة عليها:

| الحقل                          | السبب                                       |
|--------------------------------|---------------------------------------------|
| `settings.value`               | إعدادات عامة قد تختلف في النوع والبنية.     |
| `notifications.variables`      | متغيرات ترجمة تختلف حسب نوع الإشعار.        |
| `audit_logs.old_value`         | Snapshot مرن للقيمة السابقة لكيانات مختلفة. |
| `audit_logs.new_value`         | Snapshot مرن للقيمة الجديدة لكيانات مختلفة. |
| `audit_logs_archive.old_value` | الحفاظ على snapshot التاريخي.               |
| `audit_logs_archive.new_value` | الحفاظ على snapshot التاريخي.               |

لا تستخدم JSONB لتمثيل `faculty_id`, `department_id`, `team_id`,
`student_id` أو أي علاقة معروفة؛ العلاقات يجب أن تكون foreign keys
صريحة.

------------------------------------------------------------------------

# 53. استراتيجية الملفات والتخزين

وفق FR-21ب وFR-22أ:

- الملفات الفعلية لا تحفظ في PostgreSQL.
- PostgreSQL يحفظ metadata في `submission_versions`.
- التخزين الفعلي S3-compatible: AWS S3 أو DigitalOcean Spaces أو MinIO.
- الوصول للملفات عبر Signed URLs.
- الرفع يمكن أن يكون مباشرة إلى S3 عبر Signed URL.
- حذف object القديم يتم بواسطة Redis Queue في Background Job.
- لا Antivirus في الإصدار الحالي؛ ClamAV خيار لاحق اختياري.
- التحقق من الامتداد الحقيقي عبر Magic Bytes مطلوب.

حدود الملفات التي يجب أن تمثلها إعدادات `settings`:

| الفئة         |   الحد |
|---------------|-------:|
| PDF/Word/PPT  |  50 MB |
| ZIP/RAR       | 500 MB |
| MP4/MOV       |   1 GB |
| External URLs | بلا حد |

الأنواع المسموحة: `.pdf`, `.doc`, `.docx`, `.ppt`, `.pptx`, `.xls`,
`.xlsx`, `.zip`, `.rar`, `.mp4`, `.mov`, `.png`, `.jpg`, `.jpeg`.

الأنواع التنفيذية الممنوعة: `.exe`, `.bat`, `.sh`, `.js`, `.php`, `.py`
وأي ملف قابل للتنفيذ.

------------------------------------------------------------------------

# 54. التزامن والنزاهة

## تصميم قيود Concurrency

### التسجيل لدى المشرف

يُفتح transaction على مستوى PostgreSQL 16+، ثم يُقفل سجل
`supervisor_profiles` المرتبط بالمشرف المطلوب عبر:

``` sql
SELECT supervisor_profiles.*
FROM supervisor_profiles
WHERE supervisor_profiles.id = :supervisor_profile_id
FOR UPDATE;
```

بعد أخذ القفل تُحسب السعة المستخدمة داخل المعاملة، ثم يُرفض التسجيل إذا لم
تعد هناك سعة، وإلا يُنشأ `supervisor_registrations` ويُحدّث ما يلزم قبل
`COMMIT`. استخدام القفل يمنع معاملتين متزامنتين من حجز آخر مقعد نفسه.

### قبول دعوة الفريق

عند قبول `team_invitations` تُفتح معاملة ويُقفل سجل `teams` المعني:

``` sql
SELECT teams.*
FROM teams
WHERE teams.id = :team_id
FOR UPDATE;
```

بعد القفل يُعاد احتساب عدد أعضاء الفريق الفعالين، والتحقق من أن الفريق
غير مقفل وأن إضافة الطالب لا تتجاوز `team_size_limit`، ثم تُنشأ العضوية
وتُحدّث الدعوة ضمن المعاملة نفسها.

### Isolation Level

يُستخدم `READ COMMITTED` كـtransaction isolation level الافتراضي للعمليات
المذكورة، مع الاعتماد على row-level locking في نقاط التنافس.

### Retry Logic عند Deadlocks

إذا أعادت PostgreSQL خطأ deadlock transaction، يعاد تنفيذ المعاملة بعد
backoff محدود وبعدد محاولات محدد في طبقة التطبيق. لا تُعاد محاولة
العمليات غير القابلة للإعادة بشكل أعمى، ويجب أن تكون العملية داخل
transaction قابلة لإعادة التنفيذ دون إنشاء سجلات مكررة بفضل القيود
الفريدة.

## 54.1 التسجيل لدى المشرف

التدفق الإلزامي من FR-10أ:

1.  بدء PostgreSQL transaction.
2.  قفل صف `supervisor_profiles` الخاص بالمشرف بواسطة
    `SELECT supervisor_profiles.* FROM supervisor_profiles WHERE supervisor_profiles.id = :supervisor_profile_id FOR UPDATE`.
3.  فحص عدد التسجيلات الفعالة.
4.  فحص أن العدد أقل من `capacity`.
5.  فحص عدم وجود تسجيل فعال للطالب عبر partial unique constraint.
6.  إنشاء التسجيل.
7.  Commit.
8.  عند امتلاء السعة قبل حصول الطالب على القفل، يحصل الطالب على رسالة
    “المقاعد اكتملت” ولا يحدث تجاوز.

مستوى العزل المطلوب في الوثيقة: **READ COMMITTED**، وهو الافتراضي في
PostgreSQL.

عند حدوث Deadlock يجب أن يملك التطبيق Retry Logic لإعادة العملية.

## 54.2 تشكيل الفريق

عند قبول الدعوة أو التوزيع اليدوي:

- يجب التحقق من أن الطالب والمشرف والفريق في نفس السياق الأكاديمي
  المطلوب.
- يجب قفل صف الفريق عند تحديث عدد الأعضاء لتجنب تجاوز `team_size_limit`
  في الطلبات المتزامنة.
- إذا أصبح العدد مساوياً للحجم المحدد، ينتقل الفريق إلى `locked` داخل نفس
  transaction.
- لا يسمح لأي عملية لاحقة بإضافة عضو إلى فريق مقفل إلا عبر صلاحية المنسق
  عند فتح القفل استثنائياً.

## 54.3 FCFS للقيادة

FR-11 ينص على أن أول من يبادر يصبح قائد الفريق داخل transaction، ولا
يوجد أكثر من قائد واحد. يجب تنفيذ إنشاء/تثبيت `leader_id` داخل
transaction مع قفل صف الفريق.

------------------------------------------------------------------------

# 55. القيود التي لا يمكن تمثيلها بجدول/Foreign Key فقط

هذه قواعد workflow يجب أن تنفذ في Laravel Services/Policies/Gates مع
transactions:

1.  BR-01: أعضاء الفريق يجب أن يكونوا مسجلين لدى نفس المشرف.
2.  BR-02: السعة من مضاعفات حجم الفريق.
3.  BR-03: بعد القفل لا يتغير التكوين إلا بقرار المنسق.
4.  BR-04: التقييم للمشرف فقط.
5.  BR-07: فتح تشكيل الفرق للمشرف بعد بلوغ مضاعف كامل أو بموافقة المنسق.
6.  BR-09: تعديل قالب المرحلة بعد القفل يحتاج موافقة المنسق.
7.  BR-10: كل تعديل حساس يسجل في Audit Log.
8.  BR-11: لا توزيع تلقائي للطلاب المعلقين.
9.  FR-17د: نافذة تغيير المشرف بعد القفل يحددها المنسق، وبعدها يلزم قرار
    استثنائي.
10. FR-38: لا حذف مشرف لديه فرق نشطة.
11. FR-39: انسحاب المشرف يؤدي إلى تعليق الحساب ونقل الفرق يدوياً بواسطة
    المنسق.

------------------------------------------------------------------------

# 56. الفهارس المطلوبة للأداء والتقارير

التقارير في FR-30 قابلة للفلترة حسب القسم، المشرف، الفريق، والفترة. لذلك
الفهارس الأساسية يجب أن تخدم هذه الأبعاد:

| الاستعلام                               | الفهرس/الفهارس                                                       |
|-----------------------------------------|----------------------------------------------------------------------|
| الطلاب حسب الكلية والقسم والدور والحالة | `users(faculty_id, department_id, role_id, status)`                  |
| تسجيلات المشرف النشطة                   | `supervisor_registrations(supervisor_id, status)`                    |
| التسجيلات حسب الفترة                    | `supervisor_registrations(academic_term_id, status)`                 |
| الفرق حسب المشرف والحالة                | `teams(supervisor_id, status)`                                       |
| الفرق حسب الفترة والحالة                | `teams(academic_term_id, status)`                                    |
| أعضاء فريق محدد                         | `team_members(team_id, left_at)`                                     |
| الطلاب غير المنضمين                     | `waitlist(status, created_at)` و`waitlist(supervisor_id, status)`    |
| المراحل القادمة                         | `stages(due_at)` و`stages(team_id, due_at)`                          |
| التسليمات المتأخرة                      | `submissions(is_late)`                                               |
| التقييمات حسب المشرف                    | `evaluations(evaluator_id, status)`                                  |
| الرسائل                                 | `messages(conversation_id, created_at)`                              |
| الاجتماعات                              | `meetings(team_id, starts_at)` و`meetings(supervisor_id, starts_at)` |
| الإشعارات غير المقروءة                  | `notifications(user_id, read_at, created_at)`                        |
| التدقيق لكيان                           | `audit_logs(entity_type, entity_id)`                                 |
| التدقيق حسب المنفذ والزمن               | `audit_logs(actor_id, created_at)`                                   |
| التدقيق الزمني                          | `audit_logs(created_at)`                                             |

## 56.1 Materialized Views

FR-30ج يطلب Materialized Views أو Cache دوري. وبما أن الوثيقة تذكر
Materialized Views صراحة في الاعتبارات المعمارية، تعتمد بنية التقارير
على Views مادية لا تُعامل كجداول Laravel Models عادية.

الـ Views المقترحة، بأقل قدر من الافتراض:

- `mv_progress_reports`
- `mv_distribution_reports`
- `mv_performance_reports`
- `mv_activity_reports`

يجب أن تحتوي كل View على مفاتيح الفلترة المطلوبة في FR-30أ: `faculty`,
`department`, `supervisor`, `team`, `academic_term` عندما تكون متاحة من
العلاقات.

**تحتاج تفاصيل أعمدة كل Materialized View إلى قرار/تعريف تقرير رسمي من
المالك، لأن الوثيقة تحدد أنواع التقارير والفلاتر ولا تحدد أعمدة التقرير
الدقيقة.**

------------------------------------------------------------------------

# 57. تغطية FR-01 إلى FR-40 على مستوى قاعدة البيانات

| المتطلب     | تغطية المخطط                                                                    |
|-------------|---------------------------------------------------------------------------------|
| FR-01       | `users` مع university email/ID/password.                                        |
| FR-02       | `users.role_id`, `faculty_id`, `department_id`.                                 |
| FR-03       | FK scope + authorization في التطبيق، خصوصاً faculty/department scoping.          |
| FR-04       | `users.status`, `preapproved_student_ids`.                                      |
| FR-04أ      | `preapproved_student_ids` وربطها بالفترة/الكلية/القسم.                          |
| FR-04ب      | `uploaded_by` في القائمة المسبقة + صلاحية التطبيق.                              |
| FR-04ج      | لا يوجد جدول 2FA؛ المصادقة عبر Laravel Sanctum.                                 |
| FR-05       | `tags`, `supervisor_profile_tag`.                                               |
| FR-06       | فهارس tags + supervisor profile + registrations.                                |
| FR-07       | `supervisor_profiles.capacity` مع validation خارج FK.                           |
| FR-08       | `supervisor_registrations`.                                                     |
| FR-09       | Partial Unique على التسجيل الفعال.                                              |
| FR-10       | `academic_terms` + status + application validation.                             |
| FR-10أ      | transaction + `FOR UPDATE`، وليس constraint فقط.                                |
| FR-10ب      | tags + فهارس التسجيل والسعة.                                                    |
| FR-11       | `teams.leader_id` + transaction.                                                |
| FR-11أ      | `teams.leader_id` + `audit_logs`.                                               |
| FR-12       | `team_invitations` + تحقق registration/supervisor.                              |
| FR-13       | `team_invitation_status`.                                                       |
| FR-14       | `teams.team_size_limit`.                                                        |
| FR-15       | `waitlist` + manual allocation service.                                         |
| FR-15أ      | team size check داخل transaction.                                               |
| FR-15ب      | `audit_logs`.                                                                   |
| FR-15ج      | `waitlist` + notifications/scheduler.                                           |
| FR-15د      | `waitlist` وتقارير coordinator، ومنع submissions عبر authorization.             |
| FR-16       | `teams.status`, `locked_at`.                                                    |
| FR-16أ      | `team_status` + audit.                                                          |
| FR-17       | `teams.supervisor_id`, `team_members`, audit.                                   |
| FR-17أ      | `teams.status` + unlock operation، audit.                                       |
| FR-17ب      | authorization.                                                                  |
| FR-17ج      | teams index by supervisor/status.                                               |
| FR-17د      | `settings`/academic configuration + audit؛ تفاصيل نافذة الزمن تحتاج تعريفاً أدق. |
| FR-18       | `stage_templates`, `stages`.                                                    |
| FR-18أ      | audit.                                                                          |
| FR-18ب      | stage/template authorization.                                                   |
| FR-19       | `submissions`, `submission_versions`, `external_url`, `text_content`.           |
| FR-20       | `submitted_at`, `is_late`.                                                      |
| FR-20أ      | `stage_deadline_extensions`.                                                    |
| FR-21       | `settings` للحدود + `submission_versions` للmetadata.                           |
| FR-21أ      | `settings`.                                                                     |
| FR-21ب      | `storage_disk`, `storage_key`.                                                  |
| FR-21ج/د/هـ | validation/application layer؛ ليست قيود SQL كافية.                              |
| FR-22       | `submission_versions`, version 1/2.                                             |
| FR-22أ      | `storage_key` + audit metadata؛ التنفيذ عبر Redis Queue.                        |
| FR-23       | `submission_revision_requests`.                                                 |
| FR-23أ      | authorization، وكل metadata متاحة حسب الصلاحية.                                 |
| FR-23ب      | `stages.is_locked` + extension.                                                 |
| FR-24       | `evaluations.evaluator_id`.                                                     |
| FR-25       | `evaluation_type`, score/pass_fail.                                             |
| FR-25أ      | لا جدول Rubric.                                                                 |
| FR-25ب      | لا جداول Peer Evaluation.                                                       |
| FR-25ج      | `stages.weight` مع إعداد القالب.                                                |
| FR-25د      | الدرجة محفوظة في `evaluations`.                                                 |
| FR-26       | evaluations + team authorization.                                               |
| FR-27       | `conversations` one-to-one with team.                                           |
| FR-27أ      | محتوى الرسائل معزول بالauthorization.                                           |
| FR-27ب      | `conversations.archived_at`.                                                    |
| FR-28       | `meetings`.                                                                     |
| FR-28أ      | notifications + websocket خارج DB.                                              |
| FR-28ب      | meeting status/timestamps.                                                      |
| FR-28ج      | `meeting_url` يدوي.                                                             |
| FR-29       | `meeting_minutes`.                                                              |
| FR-29أ      | `supervisor_note`.                                                              |
| FR-29ب      | author_id + audit.                                                              |
| FR-29ج      | content text only.                                                              |
| FR-30       | Materialized Views + indexes.                                                   |
| FR-30أ      | indexes على filter dimensions.                                                  |
| FR-30ب      | views/queries المصدرية للتصدير.                                                 |
| FR-30ج      | Materialized Views.                                                             |
| FR-31       | بيانات evaluations والكيانات الأكاديمية. صيغة Excel/PDF في التطبيق.             |
| FR-31أ/ب/ج  | export layer؛ الدرجة numeric محفوظة 0–100.                                      |
| FR-32       | `notifications`.                                                                |
| FR-32أ      | persistence للإشعار + WebSocket خارج DB.                                        |
| FR-32ب      | notification delivery logic.                                                    |
| FR-32ج      | `translation_key` يمثل أنواع الإشعارات.                                         |
| FR-32د      | `translation_key`, `variables` JSONB.                                           |
| FR-33       | `faculties`, `departments`, `academic_terms`, `users`, `roles`.                 |
| FR-34       | `preapproved_student_ids`.                                                      |
| FR-35       | `settings`.                                                                     |
| FR-36       | `academic_terms`.                                                               |
| FR-37       | `team_members.left_at`, `waitlist`.                                             |
| FR-38       | FK RESTRICT + application guard قبل حذف supervisor.                             |
| FR-39       | `users.status=suspended`, teams retain history.                                 |
| FR-39أ      | عدم حذف التاريخ + Soft Delete/RESTRICT.                                         |
| FR-40       | `audit_logs`.                                                                   |
| FR-40أ      | Append-only protection.                                                         |
| FR-40ب      | جميع الحقول المطلوبة موجودة.                                                    |
| FR-40ج      | indexes على entity/actor/time.                                                  |
| FR-40د      | `audit_logs_archive` + retention policy.                                        |

------------------------------------------------------------------------

# 58. نقاط تحتاج قراراً من المالك

هذه النقاط لم تُحسم في وثيقة المتطلبات 1.3، لذلك لم يتم افتراض إجابة
نهائية لها:

1.  **هوية قائد الفريق كـ Role:** الوثيقة تذكر `student` و`team_leader`
    كدورين في قائمة الأدوار، لكنها تقول أيضاً إن قائد الفريق يملك كل
    صلاحيات الطالب + صلاحيات إضافية. يلزم تحديد هل `team_leader` role
    ثابت في `users` أم حالة مشتقة من `teams.leader_id`.
2.  **عدد الفترات الأكاديمية الفعالة:** لم تحدد الوثيقة هل يسمح بأكثر من
    `academic_term` فعال في الوقت نفسه.
3.  **Unique registration التاريخي:** تم فرض uniqueness تاريخي على
    (`student_id`, `supervisor_id`, `academic_term_id`) مع Partial
    Unique للحالة active؛ يلزم تأكيد ما إذا كان يسمح بإعادة التسجيل لنفس
    المشرف بعد الإلغاء داخل نفس الفترة.
4.  **تعريف حالات `submission.status`:** الوثيقة تحدد المتأخر والمقفل
    وطلب التعديل لكنها لا تقدم enum رسمي لكل حالات التسليم.
5.  **تعريف حالات `evaluation.status`:** الوثيقة تذكر الاعتماد لكنها لا
    تحدد القائمة الكاملة للحالات.
6.  **هل يمكن وجود أكثر من نسخة تشغيلية من `stage_template` للفريق؟** تم
    افتراض نسخة واحدة لكل قالب/فريق لأن الوثيقة لا تحدد versioning
    لقوالب المراحل.
7.  **معنى `weight`:** الوثيقة تقول إن الأوزان يحددها المنسق/المشرف
    وليست ثابتة، لكنها لا تحدد هل مجموع الأوزان يجب أن يساوي 100.
8.  **نافذة FR-17د لتغيير المشرف بعد القفل:** الوثيقة تقول إن المنسق
    يحدد الفترة، لكنها لا تحدد هل تكون بالساعات/الأيام أو بتاريخ بداية
    ونهاية مستقلين.
9.  **طريقة تخزين سبب الانتظار:** تم وضع `waitlist.reason` كنص محدود لأن
    الوثيقة لا تحدد enum رسمي لأسباب التعليق.
10. **التوزيع اليدوي:** الوثيقة لا تحدد إن كان النقل اليدوي ينشئ Team
    جديداً أو يضيف الطالب إلى فريق قائم أو يسمح بإجراءي الاثنين؛ المخطط
    يدعم الحالات عبر `teams`, `team_members`, و`waitlist` لكن workflow
    التفصيلي يحتاج قراراً.
11. **إدارة حذف المستخدم:** الوثيقة تسمح للأدمن بإدارة الحسابات والحذف،
    لكنها لا تحدد بدقة أي الأدوار/الحالات يمكن حذفها بعد وجود تاريخ
    أكاديمي. المخطط يتجه إلى Soft Delete وRESTRICT للحفاظ على التاريخ.
12. **جدول إعدادات الدورة:** الوثيقة تقول إن كل كلية تدير دورتها
    بإعداداتها الخاصة، وتذكر حجم الفريق وسعة المشرف ومواعيد التسجيل،
    لكنها لا تحدد كياناً صريحاً لكل هذه الإعدادات. لذلك لم تتم إضافة جدول
    `academic_term_settings` غير المذكور في الكيانات الأساسية؛
    `settings` يغطي الإعدادات العامة فقط، وتفاصيل إعدادات الدورة تحتاج
    قراراً قبل تثبيت schema النهائي.
13. **حقول التقارير:** FR-30 يحدد أنواع التقارير والفلاتر فقط، ولا يحدد
    أعمدة كل تقرير. لذلك لم يتم اختراع schema تفصيلي لـ Materialized
    Views.
14. **المنطقة الزمنية:** الوثيقة تستخدم مواعيد اجتماعات وتسليمات لكنها
    لا تحدد timezone رسمي للجامعة. تم استخدام `timestamptz` لحفظ instant
    زمني دون اختيار timezone مؤسسي غير منصوص عليه.
15. **سياسة حذف/أرشفة سجلات `audit_logs`:** الوثيقة تحدد 5 سنوات على
    الأقل وأرشفة سنوية، لكنها لا تحدد هل السجلات القديمة تبقى في
    PostgreSQL إلى الأبد بعد الأرشفة أم تُنقل إلى تخزين أرشيفي آخر.

------------------------------------------------------------------------

# 59. خلاصة التنفيذ

المخطط أعلاه يركز على النزاهة العلائقية، concurrency، حفظ التاريخ، والـ
auditability المطلوبة في الإصدار 1.3. أهم القيود الحرجة التي يجب عدم
تجاوزها في طبقة التطبيق هي:

- `SELECT supervisor_profiles.* FROM supervisor_profiles WHERE supervisor_profiles.id = :supervisor_profile_id FOR UPDATE`
  عند التسجيل لدى المشرف.
- Partial Unique Index لمنع التسجيل الفعال المتعدد للطالب.
- transaction عند إنشاء/قبول عضوية الفريق.
- عدم تجاوز `team_size_limit`.
- القفل التلقائي عند اكتمال النصاب.
- منع تغيير الفريق المقفل إلا بصلاحية المنسق.
- عدم التوزيع التلقائي للطلاب المعلقين وفق BR-11.
- تقييم المرحلة من المشرف فقط.
- طلب تعديل التسليم بملاحظات إلزامية.
- حد أقصى نسختان للتسليم.
- حذف object القديم من S3 عبر Redis Queue.
- قناة محادثة واحدة لكل فريق.
- المحضر نصي وكاتبه قائد الفريق فقط.
- الإشعارات تعتمد `translation_key + variables`.
- Audit Log Append-only مع الاحتفاظ خمس سنوات على الأقل.

**انتهى الملف 1.**

------------------------------------------------------------------------

# الملف 2: Roles & Permissions Matrix

## 2.1 الأدوار

| الدور         | الوصف                                                         |
|---------------|---------------------------------------------------------------|
| `student`     | طالب مسجل/مستخدم طالب.                                        |
| `team_leader` | حالة مشتقة لطالب أصبح قائد فريق؛ ليست role مستقلة في `users`. |
| `supervisor`  | مشرف أكاديمي.                                                 |
| `coordinator` | منسق الكلية.                                                  |
| `admin`       | مدير النظام.                                                  |

> `team_leader` لا يُخزَّن كـrole مستقل في `users`. الصلاحيات الموجودة في
> عمود `team_leader` في هذه المصفوفة تُطبق فقط عندما يكون المستخدم
> `student` ويكون `teams.leader_id = user.id` للفريق المعني.

## 2.2 قائمة الصلاحيات

| الصلاحية                                  | الشرح                                       |
|-------------------------------------------|---------------------------------------------|
| `auth.register`                           | إنشاء حساب ذاتي وفق آلية التحقق             |
| `auth.login`                              | تسجيل الدخول بكلمة المرور                   |
| `auth.logout`                             | تسجيل الخروج                                |
| `auth.refresh`                            | تجديد جلسة/Token بحسب آلية Sanctum المعتمدة |
| `auth.verify`                             | التحقق من الحساب                            |
| `users.viewAny`                           | عرض قائمة المستخدمين ضمن النطاق المسموح     |
| `users.view`                              | عرض مستخدم                                  |
| `users.create`                            | إنشاء حساب                                  |
| `users.update`                            | تعديل حساب                                  |
| `users.delete`                            | تعطيل/حذف حساب وفق القيود                   |
| `users.restore`                           | استعادة حساب محذوف إن كانت سياسة الحذف تسمح |
| `users.changeRole`                        | تغيير الدور                                 |
| `users.resetPassword`                     | إعادة تعيين كلمة المرور                     |
| `users.viewProfile`                       | عرض الملف الشخصي                            |
| `users.updateProfile`                     | تعديل الملف الشخصي                          |
| `users.changePassword`                    | تغيير كلمة المرور                           |
| `users.logoutAll`                         | تسجيل الخروج من جميع الأجهزة                |
| `faculties.viewAny`                       | عرض الكليات                                 |
| `faculties.view`                          | عرض كلية                                    |
| `faculties.viewOwn`                       | عرض كلية المنسق المرتبطة بنطاقه فقط.        |
| `faculties.create`                        | إنشاء كلية                                  |
| `faculties.update`                        | تعديل كلية                                  |
| `faculties.delete`                        | حذف/تعطيل كلية                              |
| `departments.viewAny`                     | عرض الأقسام                                 |
| `departments.view`                        | عرض قسم                                     |
| `departments.viewOwn`                     | عرض أقسام كلية المنسق فقط.                  |
| `departments.create`                      | إنشاء قسم                                   |
| `departments.update`                      | تعديل قسم                                   |
| `departments.delete`                      | حذف/تعطيل قسم                               |
| `academic_terms.viewAny`                  | عرض الفترات الأكاديمية                      |
| `academic_terms.view`                     | عرض فترة                                    |
| `academic_terms.create`                   | إنشاء فترة                                  |
| `academic_terms.update`                   | تعديل فترة                                  |
| `academic_terms.delete`                   | حذف/تعطيل فترة                              |
| `academic_terms.openRegistration`         | فتح التسجيل                                 |
| `academic_terms.closeRegistration`        | إغلاق التسجيل                               |
| `supervisors.viewAny`                     | عرض المشرفين مع المجالات والسعة المتبقية    |
| `supervisors.view`                        | عرض ملف مشرف                                |
| `supervisors.updateProfile`               | تعديل المشرف لملفه ومجالاته                 |
| `supervisors.manageTags`                  | إدارة وسوم المشرف                           |
| `supervisors.viewStudents`                | رؤية الطلاب المسجلين                        |
| `supervisors.viewTeams`                   | رؤية الفرق                                  |
| `supervisors.setCapacity`                 | تحديد السعة                                 |
| `supervisors.viewCapacityHistory`         | عرض تاريخ السعة                             |
| `supervisors.requestIncompleteLock`       | طلب قفل فريق ناقص                           |
| `supervisors.evaluate`                    | تقييم مرحلة                                 |
| `supervisors.requestSubmissionRevision`   | طلب تعديل تسليم                             |
| `supervisors.scheduleMeeting`             | جدولة اجتماع                                |
| `supervisors.updateMeeting`               | تعديل اجتماع                                |
| `supervisors.cancelMeeting`               | إلغاء اجتماع                                |
| `supervisors.viewMinutes`                 | عرض المحاضر                                 |
| `supervisors.commentMinutes`              | إضافة ملاحظة على محضر                       |
| `supervisors.updateStageTemplateForTeams` | تعديل قالب المراحل لفرقه                    |
| `registrations.create`                    | تسجيل الطالب لدى مشرف                       |
| `registrations.cancel`                    | إلغاء التسجيل                               |
| `registrations.viewOwn`                   | عرض التسجيل الحالي                          |
| `registrations.viewAny`                   | عرض التسجيلات ضمن النطاق                    |
| `registrations.viewAlternatives`          | عرض المشرفين البدلاء                        |
| `teams.create`                            | إنشاء فريق عند التقدم للقيادة               |
| `teams.view`                              | عرض فريق                                    |
| `teams.viewAny`                           | عرض الفرق                                   |
| `teams.applyLeadership`                   | التقدم للقيادة                              |
| `teams.invite`                            | إرسال دعوة                                  |
| `teams.acceptInvitation`                  | قبول دعوة                                   |
| `teams.rejectInvitation`                  | رفض دعوة                                    |
| `teams.lock`                              | قفل الفريق عند اكتمال النصاب                |
| `teams.requestIncompleteLock`             | طلب قفل ناقص                                |
| `teams.unlock`                            | فك القفل استثنائياً                          |
| `teams.transfer`                          | نقل طالب/فريق بين المشرفين                  |
| `teams.replaceLeader`                     | استبدال القائد                              |
| `teams.bulkLockBySupervisor`              | قفل كل فرق مشرف                             |
| `teams.removeMember`                      | إزالة عضو/معالجة انسحاب                     |
| `teams.viewUnassigned`                    | عرض الطلاب غير المنضمين                     |
| `teams.manualAssign`                      | توزيع يدوي                                  |
| `teams.closeWithFewerMembers`             | إغلاق فريق ناقص بموافقة المنسق              |
| `invitations.view`                        | عرض الدعوات                                 |
| `invitations.create`                      | إنشاء دعوة                                  |
| `invitations.accept`                      | قبول دعوة                                   |
| `invitations.reject`                      | رفض دعوة                                    |
| `invitations.cancel`                      | إلغاء دعوة                                  |
| `stages.viewAny`                          | عرض مراحل الفريق/القالب                     |
| `stages.view`                             | عرض مرحلة                                   |
| `stages.create`                           | إنشاء مرحلة ضمن قالب                        |
| `stages.update`                           | تعديل مرحلة                                 |
| `stages.delete`                           | حذف مرحلة قبل القفل وفق الصلاحيات           |
| `stages.extendDeadline`                   | تمديد الموعد رسمياً                          |
| `stages.lock`                             | قفل مرحلة نهائياً                            |
| `stages.manageTemplates`                  | تعديل قوالب المراحل                         |
| `submissions.viewAny`                     | عرض التسليمات                               |
| `submissions.view`                        | عرض تسليم ونسخه                             |
| `submissions.create`                      | رفع تسليم                                   |
| `submissions.update`                      | تحديث التسليم ضمن سياسة النسخ               |
| `submissions.delete`                      | حذف تسليم وفق سياسة النظام                  |
| `submissions.requestRevision`             | طلب تعديل تسليم                             |
| `submissions.viewVersions`                | عرض النسخ                                   |
| `evaluations.view`                        | عرض تقييم معتمد                             |
| `evaluations.create`                      | إنشاء تقييم                                 |
| `evaluations.update`                      | تعديل تقييم وفق الصلاحية                    |
| `evaluations.approve`                     | اعتماد تقييم                                |
| `conversations.view`                      | عرض قناة فريق                               |
| `conversations.send`                      | إرسال رسالة                                 |
| `conversations.archive`                   | أرشفة المحادثة عند الإغلاق                  |
| `meetings.view`                           | عرض اجتماع                                  |
| `meetings.create`                         | إنشاء اجتماع                                |
| `meetings.update`                         | تعديل اجتماع                                |
| `meetings.cancel`                         | إلغاء اجتماع                                |
| `minutes.view`                            | عرض محضر                                    |
| `minutes.create`                          | كتابة محضر                                  |
| `minutes.update`                          | تعديل المحضر من كاتبه فقط                   |
| `minutes.comment`                         | إضافة ملاحظة مشرف                           |
| `notifications.view`                      | عرض الإشعارات                               |
| `notifications.markRead`                  | تعليم الإشعار كمقروء                        |
| `reports.view`                            | عرض التقارير                                |
| `reports.filter`                          | فلترة التقارير                              |
| `reports.export`                          | تصدير التقارير                              |
| `exports.grades`                          | تصدير الدرجات                               |
| `exports.lists`                           | تصدير القوائم                               |
| `audit.view`                              | عرض سجل التدقيق ضمن الصلاحية                |
| `audit.export`                            | تصدير سجل التدقيق إن سمح نطاق الإدارة       |
| `audit.append`                            | إضافة سجل تدقيق عبر النظام فقط              |
| `settings.view`                           | عرض الإعدادات العامة                        |
| `settings.update`                         | تعديل الإعدادات العامة                      |
| `settings.manageFileLimits`               | ضبط حدود الملفات                            |
| `settings.manageSecurity`                 | ضبط الإعدادات الأمنية المسموح بها           |

## 2.3 مصفوفة الصلاحيات

| الصلاحية                                  | student | team_leader | supervisor | coordinator | admin |
|-------------------------------------------|:-------:|:-----------:|:----------:|:-----------:|:-----:|
| `auth.register`                           |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `auth.login`                              |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `auth.logout`                             |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `auth.refresh`                            |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `auth.verify`                             |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `users.viewAny`                           |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.view`                              |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.create`                            |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.update`                            |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.delete`                            |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.restore`                           |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.changeRole`                        |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.resetPassword`                     |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `users.viewProfile`                       |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `users.updateProfile`                     |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `users.changePassword`                    |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `users.logoutAll`                         |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `faculties.viewAny`                       |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `faculties.view`                          |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `faculties.viewOwn`                       |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `faculties.create`                        |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `faculties.update`                        |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `faculties.delete`                        |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `departments.viewAny`                     |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `departments.view`                        |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `departments.viewOwn`                     |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `departments.create`                      |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `departments.update`                      |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `departments.delete`                      |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.viewAny`                  |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.view`                     |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.create`                   |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.update`                   |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.delete`                   |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.openRegistration`         |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `academic_terms.closeRegistration`        |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `supervisors.viewAny`                     |   ✅    |     ✅      |     ❌     |     ✅      |  ❌   |
| `supervisors.view`                        |   ✅    |     ✅      |     ❌     |     ✅      |  ❌   |
| `supervisors.updateProfile`               |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.manageTags`                  |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.viewStudents`                |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `supervisors.viewTeams`                   |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `supervisors.setCapacity`                 |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `supervisors.viewCapacityHistory`         |   ✅    |     ✅      |     ❌     |     ✅      |  ❌   |
| `supervisors.requestIncompleteLock`       |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.evaluate`                    |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.requestSubmissionRevision`   |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.scheduleMeeting`             |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.updateMeeting`               |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.cancelMeeting`               |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.viewMinutes`                 |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `supervisors.commentMinutes`              |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `supervisors.updateStageTemplateForTeams` |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `registrations.create`                    |   ✅    |     ✅      |     ✅     |     ✅      |  ❌   |
| `registrations.cancel`                    |   ✅    |     ✅      |     ✅     |     ✅      |  ❌   |
| `registrations.viewOwn`                   |   ✅    |     ✅      |     ✅     |     ✅      |  ❌   |
| `registrations.viewAny`                   |   ❌    |     ❌      |     ✅     |     ✅      |  ❌   |
| `registrations.viewAlternatives`          |   ✅    |     ✅      |     ✅     |     ✅      |  ❌   |
| `teams.create`                            |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.view`                              |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.viewAny`                           |   ✅    |     ✅      |     ❌     |     ✅      |  ❌   |
| `teams.applyLeadership`                   |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.invite`                            |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.acceptInvitation`                  |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.rejectInvitation`                  |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.lock`                              |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `teams.requestIncompleteLock`             |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `teams.unlock`                            |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.transfer`                          |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.replaceLeader`                     |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.bulkLockBySupervisor`              |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.removeMember`                      |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.viewUnassigned`                    |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.manualAssign`                      |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `teams.closeWithFewerMembers`             |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `invitations.view`                        |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `invitations.create`                      |   ❌    |     ✅      |     ❌     |     ❌      |  ❌   |
| `invitations.accept`                      |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `invitations.reject`                      |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `invitations.cancel`                      |   ❌    |     ✅      |     ❌     |     ❌      |  ❌   |
| `stages.viewAny`                          |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `stages.view`                             |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `stages.create`                           |   ❌    |     ❌      |     ✅     |     ✅      |  ❌   |
| `stages.update`                           |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `stages.delete`                           |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `stages.extendDeadline`                   |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `stages.lock`                             |   ❌    |     ❌      |     ✅     |     ✅      |  ❌   |
| `stages.manageTemplates`                  |   ❌    |     ❌      |     ❌     |     ✅      |  ❌   |
| `submissions.viewAny`                     |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `submissions.view`                        |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `submissions.create`                      |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `submissions.update`                      |   ✅    |     ✅      |     ❌     |     ❌      |  ❌   |
| `submissions.delete`                      |   ❌    |     ❌      |     ❌     |     ❌      |  ❌   |
| `submissions.requestRevision`             |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `submissions.viewVersions`                |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `evaluations.view`                        |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `evaluations.create`                      |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `evaluations.update`                      |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `evaluations.approve`                     |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `conversations.view`                      |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `conversations.send`                      |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `conversations.archive`                   |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `meetings.view`                           |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `meetings.create`                         |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `meetings.update`                         |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `meetings.cancel`                         |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `minutes.view`                            |   ✅    |     ✅      |     ✅     |     ❌      |  ❌   |
| `minutes.create`                          |   ❌    |     ✅      |     ❌     |     ❌      |  ❌   |
| `minutes.update`                          |   ❌    |     ✅      |     ❌     |     ❌      |  ❌   |
| `minutes.comment`                         |   ❌    |     ❌      |     ✅     |     ❌      |  ❌   |
| `notifications.view`                      |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `notifications.markRead`                  |   ✅    |     ✅      |     ✅     |     ✅      |  ✅   |
| `reports.view`                            |   ❌    |     ❌      |     ❌     |     ✅      |  ✅   |
| `reports.filter`                          |   ❌    |     ❌      |     ❌     |     ✅      |  ✅   |
| `reports.export`                          |   ❌    |     ❌      |     ❌     |     ✅      |  ✅   |
| `exports.grades`                          |   ❌    |     ❌      |     ❌     |     ✅      |  ✅   |
| `exports.lists`                           |   ❌    |     ❌      |     ❌     |     ✅      |  ✅   |
| `audit.view`                              |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `audit.export`                            |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `audit.append`                            |   ❌    |     ❌      |     ❌     |     ❌      |  ❌   |
| `settings.view`                           |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `settings.update`                         |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `settings.manageFileLimits`               |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |
| `settings.manageSecurity`                 |   ❌    |     ❌      |     ❌     |     ❌      |  ✅   |

## 2.4 Laravel Policies

### `UserPolicy`

- `viewAny`: لا يسمح إلا لـadmin، وتكون القائمة ضمن نطاق الإدارة العامة.
- `view`: المستخدم يرى نفسه؛ وadmin يرى أي مستخدم وفق نطاق الإدارة.
- `create`: لا يسمح إلا لـadmin بإنشاء مستخدم إداري؛ التسجيل الذاتي لا
  يمر بهذه السياسة.
- `update`: المستخدم يحدّث ملفه المسموح به؛ وadmin يحدّث الحسابات الإدارية
  وفق صلاحياته.
- `delete`: admin فقط، مع احترام القيود التي تمنع حذف حسابات مرتبطة
  بسجلات أكاديمية نشطة.
- `restore`: admin فقط للحساب المحذوف soft-deleted عندما لا يوجد تعارض.
- `forceDelete`: ممنوع نهائياً لحسابات المستخدمين بسبب السجلات الأكاديمية
  والتدقيق.

### `FacultyPolicy`

- `viewAny`: admin فقط لرؤية جميع الكليات؛ coordinator يستخدم `viewOwn`
  لنطاق كليته.
- `view`: admin يرى أي كلية؛ coordinator يرى كليته فقط.
- `create`: admin فقط.
- `update`: admin فقط.
- `delete`: admin فقط، مع منع الحذف إذا كانت هناك تبعيات أكاديمية تمنع
  ذلك.
- `restore`: admin فقط إذا كانت الكلية soft-deleted.
- `forceDelete`: ممنوع نهائياً للحفاظ على السجلات التاريخية.

### `DepartmentPolicy`

- `viewAny`: admin يرى جميع الأقسام؛ coordinator يستخدم نطاق كليته.
- `view`: admin يرى أي قسم؛ coordinator يرى القسم التابع لكليته فقط.
- `create`: admin فقط.
- `update`: admin فقط.
- `delete`: admin فقط مع احترام التبعيات.
- `restore`: admin فقط عند وجود soft delete.
- `forceDelete`: ممنوع نهائياً.

### `AcademicTermPolicy`

- `viewAny`: admin فقط لإدارة قائمة الفترات.
- `view`: admin فقط.
- `create`: admin فقط.
- `update`: admin فقط، بما في ذلك إدارة الفترة من دون تغيير السجلات
  التاريخية.
- `delete`: admin فقط إذا لم تمنع التبعيات الأكاديمية الحذف.
- `restore`: admin فقط.
- `forceDelete`: ممنوع نهائياً.

### `SupervisorProfilePolicy`

- `viewAny`: student/team_leader يرى المشرفين المتاحين؛ coordinator يرى
  مشرفي كليته؛ supervisor يرى ملفه؛ admin لا يستخدم هذه السياسة للوصول
  الأكاديمي.
- `view`: المستخدم يرى ملف المشرف ضمن نطاق التسجيل أو الفريق؛ supervisor
  يرى ملفه؛ coordinator يرى مشرفي كليته.
- `create`: ينشأ ملف المشرف من خلال provisioning إداري ولا يسمح للطالب
  بإنشائه.
- `update`: supervisor يحدّث ملفه وبياناته المسموح بها؛ coordinator لا
  يعدّل الملف الشخصي للمشرف.
- `delete`: لا يسمح عبر السياسة العامة؛ إزالة المشرف تتم وفق عملية
  الإدارة الخاصة.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `TagPolicy`

- `viewAny`: student/team_leader والمشرفون يرون الوسوم المستخدمة للبحث؛
  admin يرى القائمة عند الإدارة.
- `view`: مسموح للمستخدمين ذوي الصلة بالمشرف أو البحث الأكاديمي.
- `create`: supervisor فقط لإنشاء وسم ضمن المجالات التي يحددها النظام.
- `update`: supervisor يعدّل وسمه ضمن نطاقه إذا لم يكن هناك قيد مركزي؛
  خلاف ذلك admin.
- `delete`: supervisor يحذف الوسم من ملفه؛ الحذف المركزي يحتاج admin.
- `restore`: admin فقط عند وجود soft delete.
- `forceDelete`: ممنوع نهائياً.

### `SupervisorRegistrationPolicy`

- `viewAny`: supervisor يرى تسجيلات طلابه؛ coordinator يرى تسجيلات
  كليته؛ الطالب لا يستخدم `viewAny`.
- `view`: الطالب يرى تسجيله؛ supervisor يرى تسجيل الطالب لديه؛
  coordinator يرى التسجيل ضمن كليته.
- `create`: student فقط عندما يكون ضمن نافذة التسجيل ولم يتجاوز القيود
  والسعة، ويجري القفل المتزامن على ملف المشرف.
- `update`: لا يسمح بتعديل مباشر عام؛ التغيير يمر بعمليات
  التسجيل/الإلغاء المخصصة.
- `delete`: لا يسمح بالحذف المباشر؛ الإلغاء يتم عبر عملية `cancel`.
- `restore`: ممنوع؛ إعادة التسجيل عملية أعمال مستقلة.
- `forceDelete`: ممنوع نهائياً.

### `WaitlistPolicy`

- `viewAny`: coordinator يرى الحالات ضمن كليته؛ supervisor يرى الحالات
  المتعلقة بطلابه.
- `view`: الطالب يرى حالته؛ supervisor يرى الحالة المرتبطة به؛
  coordinator يرى حالات كليته.
- `create`: ينشئها النظام عند تحقق شروط التعليق، وليس المستخدم مباشرة.
- `update`: coordinator فقط لمعالجة الحالة وتحديد الحل.
- `delete`: ممنوع؛ الحالة التاريخية تُحفظ.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `TeamPolicy`

- `viewAny`: student يرى فريقه فقط؛ supervisor يرى فرق مشرفه؛
  coordinator يرى فرق كليته؛ admin ممنوع من الوصول الأكاديمي عبر هذه
  السياسة.
- `view`: عضو الفريق أو مشرف الفريق أو coordinator الكلية أو admin بحسب
  الاستثناءات المحددة في FR-27أ.
- `create`: student فقط بشرط أن يكون مسجلاً لدى مشرف وألا يكون قد تقدم
  للقيادة من قبل.
- `update`: قائد الفريق فقط، بشرط أن الفريق غير مقفل.
- `delete`: ممنوع على الجميع؛ فك القفل أو إغلاق الفريق يتمان عبر Gates
  المخصصة.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `TeamMemberPolicy`

- `viewAny`: عضو الفريق يرى أعضاء فريقه؛ supervisor يرى أعضاء فرق
  إشرافه؛ coordinator يرى أعضاء فرق كليته.
- `view`: العضو أو مشرف الفريق أو coordinator الكلية.
- `create`: قائد الفريق فقط عند قبول دعوة صالحة، مع قفل الفريق والتحقق
  من الحجم.
- `update`: لا يسمح بالتعديل المباشر؛ تغييرات العضوية تمر بعمليات
  الأعمال.
- `delete`: coordinator فقط ضمن عملية الانسحاب/النقل المعتمدة؛ قائد
  الفريق لا يحذف عضوية مقفلة.
- `restore`: ممنوع؛ إعادة الانضمام عملية مستقلة.
- `forceDelete`: ممنوع نهائياً.

### `TeamInvitationPolicy`

- `viewAny`: قائد الفريق يرى دعوات فريقه؛ الطالب يرى الدعوات الموجهة
  إليه.
- `view`: المرسل المخول أو الطالب المدعو.
- `create`: قائد الفريق فقط لدعوة طالب من نفس المشرف وفي فريق غير مقفل.
- `update`: قائد الفريق يحدّث الدعوة قبل الرد؛ الطالب لا يغيرها مباشرة.
- `delete`: قائد الفريق يلغي دعوة معلقة.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `StageTemplatePolicy`

- `viewAny`: supervisor يرى قوالب نطاق فرقه؛ coordinator يرى قوالب
  كليته.
- `view`: supervisor أو coordinator ضمن نطاق القالب.
- `create`: coordinator فقط لإنشاء قالب أكاديمي.
- `update`: supervisor يعدّل قالب فرقه وفق FR-18؛ coordinator يدير
  القوالب ضمن كليته، مع منع التعديل بعد قفل الفريق.
- `delete`: coordinator فقط قبل وجود تبعيات تمنع الحذف.
- `restore`: coordinator فقط إذا كان القالب soft-deleted.
- `forceDelete`: ممنوع نهائياً.

### `StagePolicy`

- `viewAny`: عضو الفريق يرى مراحله؛ supervisor يرى مراحل فرقه؛
  coordinator يرى مراحل كليته.
- `view`: عضو الفريق أو supervisor الفريق أو coordinator الكلية.
- `create`: coordinator ينشئ مراحل القوالب؛ supervisor ينشئها فقط ضمن
  عملية تعديل القالب المسموح بها قبل القفل.
- `update`: supervisor يعدّل مراحل فرقه قبل القفل؛ coordinator يدير مراحل
  نطاق كليته.
- `delete`: supervisor أو coordinator قبل القفل ووفق التبعيات.
- `restore`: coordinator فقط إذا كانت المرحلة soft-deleted.
- `forceDelete`: ممنوع نهائياً.

### `SubmissionPolicy`

- `viewAny`: عضو الفريق يرى تسليمات فريقه؛ supervisor يرى تسليمات فرقه؛
  coordinator يرى التسليمات ضمن كليته.
- `view`: عضو الفريق أو supervisor الفريق أو coordinator الكلية.
- `create`: عضو الفريق فقط قبل قفل المرحلة، مع الالتزام بقيود الملف
  والموعد.
- `update`: عضو الفريق فقط لإنشاء نسخة مسموحة قبل القفل؛ لا تعديل لنسخة
  مقفلة.
- `delete`: ممنوع حذف التسليم مباشرة؛ حذف object يتم عبر queue عند إزالة
  نسخة metadata وفق السياسة.
- `restore`: ممنوع بعد القفل؛ والاستعادة المباشرة ليست عملية أعمال
  معتمدة.
- `forceDelete`: ممنوع نهائياً.

### `SubmissionVersionPolicy`

- `viewAny`: عضو الفريق وsupervisor الفريق وcoordinator الكلية يرون
  النسخ المسموح بها.
- `view`: ضمن نطاق الفريق أو الإشراف أو الكلية.
- `create`: عضو الفريق فقط قبل قفل المرحلة وبعد التحقق من النوع والحجم
  ورفض الملفات التنفيذية.
- `update`: ممنوع؛ النسخة immutable بعد إنشائها.
- `delete`: النظام يحذف metadata عند الحاجة وفق السياسة ويضع object
  deletion في Redis queue.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً من مسار المستخدم.

### `SubmissionRevisionRequestPolicy`

- `viewAny`: supervisor يرى طلبات التعديل لفرقه؛ coordinator يرى نطاق
  كليته؛ الطالب يرى طلبات فريقه.
- `view`: الطالب/قائد الفريق المعني أو supervisor الطالب أو coordinator
  الكلية.
- `create`: supervisor فقط مع ملاحظات إلزامية على تسليم فريقه.
- `update`: النظام أو supervisor يعالج الطلب وفق حالته؛ الطالب لا يغير
  سبب الطلب.
- `delete`: ممنوع للحفاظ على التاريخ.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `EvaluationPolicy`

- `viewAny`: student/team_leader يرى تقييم فريقه بعد الاعتماد؛
  supervisor يرى تقييماته؛ coordinator يرى التقييمات ضمن كليته.
- `view`: الطالب يرى التقييم المعتمد فقط؛ supervisor يرى تقييم فريقه؛
  coordinator يرى تقييمات كليته.
- `create`: supervisor فقط لتقييم مرحلة فريقه.
- `update`: supervisor يعدّل تقييمه وفق حالته وقبل الاعتماد النهائي؛ لا
  يسمح للمنسق بتعديل الدرجة.
- `delete`: ممنوع بعد الاعتماد، ولا حذف مباشر للسجل الأكاديمي.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `ConversationPolicy`

- `viewAny`: عضو الفريق وsupervisor الفريق فقط؛ coordinator لا يرى محتوى
  المحادثات وفق FR-27أ.
- `view`: عضو الفريق أو supervisor الفريق، مع منع coordinator من محتوى
  الرسائل.
- `create`: ينشئها النظام عند إنشاء الفريق.
- `update`: لا تعديل عام لحالة المحادثة؛ الأرشفة تتم عبر عملية الأعمال.
- `delete`: ممنوع؛ الأرشفة عند إغلاق المشروع.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `MessagePolicy`

- `viewAny`: عضو الفريق أو supervisor الفريق يرى رسائل القناة؛
  coordinator لا يرى المحتوى.
- `view`: ضمن قناة فريق المستخدم أو الفريق الذي يشرف عليه.
- `create`: عضو الفريق أو supervisor الفريق يرسل رسالة إلى قناة نشطة.
- `update`: المسار المسموح للتعديل يقتصر على المرسل إذا سمحت سياسة
  التطبيق؛ لا يملك coordinator صلاحية محتوى.
- `delete`: ممنوع كعملية مستخدم للحفاظ على سجل المحادثة.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `MeetingPolicy`

- `viewAny`: عضو الفريق وsupervisor الفريق يرى اجتماعات الفريق.
- `view`: عضو الفريق أو supervisor الفريق.
- `create`: supervisor فقط لإنشاء اجتماع لفريق يشرف عليه، مع إدخال
  الرابط يدوياً عند الحاجة.
- `update`: supervisor المنشئ فقط قبل إلغاء الاجتماع.
- `delete`: الإلغاء يمثل تغيير الحالة؛ الحذف المباشر ممنوع.
- `restore`: ممنوع؛ إعادة الاجتماع تتم بإنشاء/جدولة عملية جديدة.
- `forceDelete`: ممنوع نهائياً.

### `MeetingMinutesPolicy`

- `viewAny`: عضو الفريق وsupervisor الفريق يرى محاضر اجتماعات فريقه.
- `view`: عضو الفريق أو supervisor الفريق.
- `create`: قائد الفريق فقط لكتابة المحضر نصياً.
- `update`: كاتب المحضر، أي قائد الفريق الذي أنشأه، يعدّله وفق القيود؛
  supervisor يضيف ملاحظة منفصلة.
- `delete`: ممنوع للحفاظ على التاريخ.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `NotificationPolicy`

- `viewAny`: المستخدم يرى إشعاراته فقط.
- `view`: المستخدم يرى إشعاره فقط.
- `create`: النظام فقط ينشئ الإشعار من translation key وvariables.
- `update`: المستخدم يحدّث حالة القراءة فقط عبر عملية `markRead`.
- `delete`: لا حذف فردي من سياسة المورد.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `AuditLogPolicy`

- `viewAny`: admin فقط لسجل التدقيق العام.
- `view`: admin فقط، وفق نطاق الإدارة.
- `create`: لا ينشئه المستخدم؛ يُضاف عبر نظام التدقيق append-only.
- `update`: ممنوع لأن السجل append-only.
- `delete`: ممنوع.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `SupervisorCapacityHistoryPolicy`

- `viewAny`: supervisor يرى تاريخ سعته؛ coordinator يرى تاريخ مشرفي
  كليته.
- `view`: supervisor لملفه؛ coordinator ضمن كليته.
- `create`: ينشأ آلياً عند تغيير السعة.
- `update`: ممنوع لأن السجل تاريخي.
- `delete`: ممنوع.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `StageDeadlineExtensionPolicy`

- `viewAny`: supervisor وcoordinator ضمن نطاق المرحلة.
- `view`: المستخدم المخول ضمن الفريق أو الكلية.
- `create`: coordinator فقط لتمديد الموعد مع تسجيل السبب.
- `update`: ممنوع؛ التمديد ينشئ سجل تاريخي جديد.
- `delete`: ممنوع للحفاظ على التاريخ.
- `restore`: ممنوع.
- `forceDelete`: ممنوع نهائياً.

### `PreapprovedStudentIdPolicy`

- `viewAny`: admin فقط.
- `view`: admin فقط.
- `create`: admin فقط عند رفع القائمة المسبقة.
- `update`: admin فقط لتصحيح سجل قبل استخدامه، دون حذف التاريخ غير
  المسموح.
- `delete`: admin فقط إذا سمحت عملية إدارة القائمة.
- `restore`: admin فقط.
- `forceDelete`: ممنوع إذا كان السجل قد استخدم في تسجيل أكاديمي.

### `SettingPolicy`

- `viewAny`: admin فقط.
- `view`: admin فقط.
- `create`: admin فقط إذا كان الإعداد غير موجود.
- `update`: admin فقط.
- `delete`: admin فقط عندما لا يؤدي الحذف إلى كسر إعداد إلزامي.
- `restore`: admin فقط إذا كان soft-deleted.
- `forceDelete`: ممنوع للإعدادات المرجعية.

### `AcademicTermSettingPolicy`

- `viewAny`: coordinator يرى إعدادات فترات كليته بحسب نطاقه؛ admin يرى
  جميع الإعدادات.
- `view`: coordinator ضمن الفترة المسموح بها؛ admin لأي فترة.
- `create`: admin ينشئ سجل الإعدادات؛ coordinator يعدّل إعدادات كليته إذا
  سمحت صلاحيات الإعداد.
- `update`: coordinator يحدّث team size ونوافذ التسجيل ضمن كليته؛ admin
  يدير كل السجلات.
- `delete`: admin فقط إذا لم تعد الفترة مرتبطة بسير أكاديمي يمنع الحذف.
- `restore`: admin فقط.
- `forceDelete`: ممنوع نهائياً.

> جميع الشروط أعلاه تُنفّذ داخل Policy نفسها، مع استخدام العلاقات والنطاق
> الأكاديمي من `faculty_id` و`department_id` و`supervisor_id` و`team_id`
> حسب الكيان. لا تُعتبر `team_leader` role مخزنة؛ يجب أن يتحقق التطبيق من
> كون المستخدم طالباً ومن أن `teams.leader_id` يساوي `user.id` قبل منح
> صلاحية القيادة.

## 2.5 Gates للعمليات المركبة

| Gate                             | الشرط                                                                                                     |
|----------------------------------|-----------------------------------------------------------------------------------------------------------|
| `approveTeamLock`                | coordinator فقط؛ فريق ناقص؛ يوجد طلب قفل من supervisor؛ لا يتجاوز الحجم المحدد؛ يسجل القرار في audit log. |
| `transferTeam`                   | coordinator فقط؛ نقل طالب/فريق وفق قواعد السعة والفترة؛ يحفظ التاريخ السابق.                              |
| `unlockTeam`                     | coordinator أو admin وفق FR-17أ؛ عملية استثنائية؛ تسجل في audit log.                                      |
| `replaceTeamLeader`              | supervisor أو coordinator وفق FR-11أ؛ يمنع وجود قائدين؛ تسجل العملية.                                     |
| `closeTeamWithFewerMembers`      | coordinator فقط بعد طلب supervisor وموافقة صريحة؛ BR-11 يمنع التوزيع التلقائي.                            |
| `bulkLockSupervisorTeams`        | coordinator فقط؛ قفل فرق مشرف دفعة واحدة وفق حالة كل فريق.                                                |
| `changeSupervisorAfterLock`      | coordinator فقط ضمن الفترة التي يحددها المنسق؛ بعد انتهائها يحتاج قراراً استثنائياً.                        |
| `modifyTemplateAfterTeamLock`    | supervisor ممنوع؛ coordinator فقط للموافقة/التعديل.                                                       |
| `viewPrivateConversationContent` | ممنوع على coordinator/admin وفق FR-27أ.                                                                   |
| `modifyApprovedEvaluation`       | supervisor وحده في التقييم، مع audit؛ الأدمن ممنوع وفق Separation of Duties.                              |

## 2.6 فصل السلطات

| العملية                 |    الطالب |  قائد الفريق |                 المشرف |     المنسق |                        الأدمن |
|-------------------------|----------:|-------------:|-----------------------:|-----------:|------------------------------:|
| تقييم مرحلة             |        ❌ |           ❌ |                     ✅ |         ❌ |                            ❌ |
| تعديل درجة/اعتماد تقييم |        ❌ |           ❌ |      وفق سياسة التقييم |         ❌ |                            ❌ |
| إدارة التسليمات         | تسليم فقط | تسليم الفريق | طلب تعديل/إدارة مرحلته | تمديد رسمي |                            ❌ |
| فتح/إغلاق التسجيل       |        ❌ |           ❌ |                     ❌ |         ✅ | إدارة النظام دون إدارة الدورة |
| نقل فريق/طالب           |        ❌ |           ❌ |                     ❌ |         ✅ |                            ❌ |
| فك قفل فريق             |        ❌ |           ❌ |                     ❌ |         ✅ |                 ✅ وفق FR-17أ |
| إدارة الهيكل الأكاديمي  |        ❌ |           ❌ |                     ❌ |         ❌ |                            ✅ |
| إدارة القوائم المسبقة   |        ❌ |           ❌ |                     ❌ |   رؤية فقط |                            ✅ |
| محتوى المحادثات         |  عضو/قائد |     عضو/قائد |                    عضو |         ❌ |                            ❌ |
| سجل التدقيق             |        ❌ |           ❌ |                     ❌ |         ❌ |                     عرض إداري |

## 2.8 كيف تُنفَّذ الصلاحيات في Laravel

- الصلاحيات تُخزَّن في الجداول `roles`, `permissions`, `role_permissions`.
- تستخدم طبقة الصلاحيات مكتبة `spatie/laravel-permission`.
- توجد Policies في `app/Policies/`.
- توجد Gates للعمليات المركبة في
  `app/Providers/AuthServiceProvider.php`.
- يستخدم Middleware أدواراً أو صلاحيات مباشرة مثل `role:admin`
  و`permission:teams.create`.
- حالة `team_leader` لا تُضاف إلى `users.role_id`; يتحقق التطبيق من
  `user` كطالب ومن `teams.leader_id = user.id` عند الوصول إلى صلاحيات
  القيادة.

## 2.7 نقاط تحتاج قراراً من المالك

- الوثيقة لا تحدد نموذجاً مستقلاً لـ `Permission` في Laravel ولا تحدد هل
  الصلاحيات ستخزن في قاعدة البيانات أو Enum/Config؛ يجب اعتماد ذلك قبل
  التنفيذ النهائي.
- الوثيقة لا تحدد هل `admin` يملك كل عمليات CRUD للمستخدمين بما فيها
  hard delete؛ لذلك لا يُفترض ذلك خارج ما نص عليه FR-33.
- الوثيقة تنص على فك القفل من coordinator + admin في FR-17أ، لكنها لا
  توضح سبب استثناء الأدمن من بعض عمليات الدورة؛ يلزم تثبيت حدود الأدمن
  النهائية.
- لا يوجد تعريف صريح لحالة «اعتماد الدرجة» كحالة منفصلة في FR-24–26؛
  يلزم تحديد transition النهائي للتقييم.

------------------------------------------------------------------------

# الملف 3: ADRs — Architecture Decision Records

## ADR-001: استخدام PostgreSQL بدلاً من MySQL

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

استخدام PostgreSQL بدلاً من MySQL

### Decision

اعتماد PostgreSQL 16+ حصراً.

### Consequences

يوفر JSONB وميزات القفل المطلوبة؛ يربط التنفيذ بمحرك واحد؛ يقلل قابلية
النقل لمحركات أخرى.

### Alternatives

MySQL وSQLite خارج المتطلبات.

## ADR-002: React 18 + TypeScript منفصل عن Laravel API

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

React 18 + TypeScript منفصل عن Laravel API

### Decision

فصل Frontend عن Laravel عبر API versioned.

### Consequences

فصل واضح، قابلية إعادة استخدام API، وتعقيد نشر أعلى.

### Alternatives

Livewire/Blade غير مذكورين كتقنية مختارة في الوثيقة.

## ADR-003: اختيار React بدلاً من Vue

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

اختيار React بدلاً من Vue

### Decision

اعتماد React 18 + TypeScript.

### Consequences

يتطلب بناء طبقة Frontend منفصلة.

### Alternatives

Vue لم تُختر في الوثيقة.

## ADR-004: Sanctum للمصادقة

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Sanctum للمصادقة

### Decision

استخدام Sanctum.

### Consequences

تكامل أصلي مع Laravel، دون الحاجة إلى JWT مستقل.

### Alternatives

Passport/JWT غير مختارين.

## ADR-005: S3-compatible للتخزين

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

S3-compatible للتخزين

### Decision

التخزين على AWS S3 أو DO Spaces أو MinIO.

### Consequences

يفصل الملفات عن Web Root ويدعم Signed URLs؛ الاعتماد على مزود تخزين.

### Alternatives

Local Storage مرفوض ضمن القرار المعماري.

## ADR-006: Redis للـ Queue وCache وWebSocket

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Redis للـ Queue وCache وWebSocket

### Decision

اعتماد Redis لهذه الاستخدامات.

### Consequences

بنية تشغيل إضافية؛ أداء وتزامن أفضل.

### Alternatives

بديل التخزين المؤقت/الطوابير المحلي غير محدد في الوثيقة.

## ADR-007: WebSocket للإشعارات الفورية

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

WebSocket للإشعارات الفورية

### Decision

استخدام Laravel Reverb أو Pusher مع Laravel Echo؛ الوثيقة ترجح Reverb في
قسم التقنيات.

### Consequences

يتطلب اتصال WebSocket؛ لا polling.

### Alternatives

Polling مخالف لمتطلب الفورية.

## ADR-008: Row-Level Locking لمنع تجاوز السعة

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Row-Level Locking لمنع تجاوز السعة

### Decision

داخل Transaction استخدم SELECT supervisor_profiles.\* FROM
supervisor_profiles WHERE supervisor_profiles.id =
:supervisor_profile_id FOR UPDATE على صف المشرف ثم افحص السعة.

### Consequences

قد يزيد انتظار المعاملات تحت الضغط؛ يضمن النزاهة.

### Alternatives

التحقق بدون قفل غير كافٍ.

## ADR-009: Soft Delete بدلاً من Hard Delete

**الحالة:** Needs owner decision  
**التاريخ:** 8 أكتوبر 2026

### Context

Soft Delete بدلاً من Hard Delete

### Decision

لأغراض Laravel، يُقترح Soft Delete للكيانات التي يلزم الاحتفاظ بتاريخها،
لكن لا يعتبر قراراً نهائياً.

### Consequences

يحافظ على السجل ويعقد uniqueness والاستعادة.

### Alternatives

Hard Delete ممكن تقنياً لكنه قد يتعارض مع حفظ التاريخ؛ يحتاج تحديداً.

## ADR-010: Audit Log Append-only

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Audit Log Append-only

### Decision

منع UPDATE/DELETE على audit_logs؛ إدراج السجلات فقط.

### Consequences

قابلية تتبع قوية؛ حجم متزايد يحتاج أرشفة.

### Alternatives

سجل قابل للتعديل مرفوض صراحة.

## ADR-011: سعة المشرف كمضاعف لحجم الفريق

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

سعة المشرف كمضاعف لحجم الفريق

### Decision

لا تُقبل سعة لا تقبل القسمة على حجم الفريق المعتمد.

### Consequences

يبسط تشكيل الفرق؛ قد يقلل مرونة السعات.

### Alternatives

سعة اعتباطية مرفوضة.

## ADR-012: القفل التلقائي عند اكتمال النصاب

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

القفل التلقائي عند اكتمال النصاب

### Decision

قفل الفريق فور وصوله للحجم المحدد.

### Consequences

يمنع تعديل التكوين بعد اكتمال النصاب إلا بالاستثناءات.

### Alternatives

ترك الفريق مفتوحاً بعد الاكتمال يخالف المتطلب.

## ADR-013: لا توزيع تلقائي للفرق الناقصة

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

لا توزيع تلقائي للفرق الناقصة

### Decision

لا يوجد توزيع تلقائي؛ المنسق يقرر يدوياً.

### Consequences

يتطلب متابعة المنسق والتنبيهات اليومية؛ يحافظ على القرار الأكاديمي
البشري.

### Alternatives

التوزيع الآلي مرفوض.

## ADR-014: الإشعارات بمفاتيح ترجمة

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

الإشعارات بمفاتيح ترجمة

### Decision

Backend لا يرسل نصاً جاهزاً؛ React/i18next يترجم محلياً.

### Consequences

يدعم العربية/الإنجليزية؛ يتطلب الحفاظ على مفاتيح ترجمة مستقرة.

### Alternatives

النصوص الجاهزة من Backend مرفوضة.

## ADR-015: تفضيل اللغة في localStorage

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

تفضيل اللغة في localStorage

### Decision

لا يخزن تفضيل اللغة في قاعدة البيانات في هذه النسخة.

### Consequences

بسيط ولا يحتاج migration؛ التفضيل مرتبط بالمتصفح.

### Alternatives

حفظ التفضيل في DB غير مطلوب.

## ADR-016: نسختان كحد أقصى للتسليم

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

نسختان كحد أقصى للتسليم

### Decision

الاحتفاظ بحد أقصى بنسختين.

### Consequences

يحد التخزين ويحافظ على آخر نسخة؛ استرجاع تاريخ أوسع غير متاح.

### Alternatives

Versioning غير محدود مرفوض في هذه النسخة.

## ADR-017: Rate Limiting بدلاً من 2FA

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Rate Limiting بدلاً من 2FA

### Decision

لا 2FA؛ 5 محاولات/دقيقة لطالب/مشرف و3 للمنسق/الأدمن.

### Consequences

حماية أقل من 2FA في حال سرقة كلمة المرور؛ متوافقة مع النطاق.

### Alternatives

TOTP/2FA خارج النطاق.

## ADR-018: Materialized Views للتقارير

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Materialized Views للتقارير

### Decision

استخدام Materialized Views أو Cache دوري؛ التقرير يعتمد على Materialized
Views كخيار موثق.

### Consequences

تقارير أسرع؛ تحتاج refresh strategy غير محددة.

### Alternatives

استعلامات raw ثقيلة في كل طلب غير مفضلة.

## ADR-019: Separation of Duties

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

Separation of Duties

### Decision

منع الأدمن من تقييم/إدارة التسليمات/تعديل الدرجات.

### Consequences

يقلل تضارب الصلاحيات؛ قد يتطلب تعاون الأدوار.

### Alternatives

منح الأدمن كل الصلاحيات مرفوض.

## ADR-020: حذف كائنات S3 عبر Redis Queue

**الحالة:** Accepted  
**التاريخ:** 8 أكتوبر 2026

### Context

حذف كائنات S3 عبر Redis Queue

### Decision

الحذف الفعلي من Bucket يتم Background Job مع بقاء metadata.

### Consequences

لا يبطئ طلب الرفع؛ يحتاج مراقبة فشل الـ Job.

### Alternatives

الحذف المتزامن داخل request غير مختار.

## نقاط تحتاج قراراً من المالك

- ADR-009 فقط مصنف Needs owner decision لأن الوثيقة لا تنص صراحة على
  سياسة Soft Delete عامة لكل الجداول.
- الوثيقة تسمح بـ Reverb أو Pusher؛ اختيار مزود WebSocket النهائي يحتاج
  تثبيتاً قبل التنفيذ.
- الوثيقة تقول Materialized Views أو Cache دوري؛ يلزم تثبيت الخيار
  النهائي واستراتيجية refresh.

## ADR-021: استخدام BIGSERIAL بدلاً من UUID للمفاتيح الأساسية

### Context

PostgreSQL 16+ يدعم مفاتيح أساسية رقمية ومفاتيح UUID. مخطط النظام يعتمد
على علاقات كثيرة بين الجداول الأكاديمية والفرق والتسليمات، ولذلك يؤثر
حجم المفتاح على حجم الفهارس وكلفة العلاقات.

### Decision

اعتماد `BIGSERIAL` أو `BIGINT GENERATED ALWAYS AS IDENTITY` للمفاتيح
الأساسية في كل الجداول، باستثناء `notifications.id` الذي يبقى `UUID` لأن
Laravel Notifications يستخدم UUID افتراضياً.

### Consequences

- أداء أفضل في الفهارس والعلاقات ذات المفاتيح الرقمية.
- حجم أصغر للمفاتيح والفهارس مقارنة بـUUID.
- المعرّفات الرقمية قابلة للتخمين Enumeration، ويُعتبر ذلك مقبولاً ضمن نطاق
  النظام الجامعي مع تطبيق authorization وPolicies على كل مورد.
- يبقى `notifications.id` UUID بما يتوافق مع بنية Laravel Notifications.

### Alternatives

- UUID: أكبر حجماً وقد يزيد كلفة الفهارس.
- ULID: خيار مقبول، لكنه غير ضروري ضمن قرار النظام الحالي.

------------------------------------------------------------------------

# الملف 4: API Contract — OpenAPI 3.1 Specification

هذه المواصفة تمثل عقد REST API وفق متطلبات الإصدار 1.3. تستخدم OpenAPI
3.1 حصراً، وREST resources، وSanctum للمسارات المحمية.

## 4.1 العقد الكامل

``` yaml
openapi: 3.1.0
info:
  title: Graduation Projects Platform API
  version: 1.0.0
  description: REST API contract derived from Graduation Projects Platform SRS v1.3.
servers:
- url: /api/v1
tags:
- name: Auth
- name: Users
- name: Faculties
- name: Departments
- name: AcademicTerms
- name: Supervisors
- name: Registrations
- name: Teams
- name: Invitations
- name: Stages
- name: Submissions
- name: Evaluations
- name: Conversations
- name: Meetings
- name: Minutes
- name: Notifications
- name: Reports
- name: Exports
- name: Audit
- name: Settings
paths:
  /auth/register:
    post:
      tags:
      - Auth
      operationId: register
      summary: Register a university account
      x-roles:
      - student
      - supervisor
      security: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id003
                  id: 1001
                  role_id: 2
                  faculty_id: 10
                  department_id: 20
                  university_id: '20261234'
                  university_email: student@example.edu
                  name: أحمد محمود
                  status: active
                  email_verified_at: null
                  last_login_at: null
                  last_activity_at: null
                  created_at: '2026-10-08T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
                  deleted_at: null
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /auth/login:
    post:
      tags:
      - Auth
      operationId: login
      summary: Log in
      x-roles:
      - student
      - supervisor
      - coordinator
      - admin
      security: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      user:
                        id: 1001
                        role_id: 2
                        faculty_id: 10
                        department_id: 20
                        university_id: '20261234'
                        university_email: student@example.edu
                        name: أحمد محمود
                        status: active
                        email_verified_at: null
                        last_login_at: null
                        last_activity_at: null
                        created_at: '2026-10-08T10:00:00Z'
                        updated_at: '2026-10-08T10:00:00Z'
                        deleted_at: null
                      token: sanctum-token-example
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/LoginRequest'
            examples:
              default:
                summary: Example JSON
                value: &id063
                  university_email: student@example.edu
                  password: StrongPassword123!
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /auth/logout:
    post:
      tags:
      - Auth
      operationId: logout
      summary: Log out
      x-roles:
      - student
      - supervisor
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
                    message: تم تنفيذ العملية بنجاح
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: &id001 {}
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /auth/verify:
    post:
      tags:
      - Auth
      operationId: verifyAccount
      summary: Verify account
      x-roles:
      - student
      - supervisor
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
                    message: تم تنفيذ العملية بنجاح
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /auth/refresh:
    post:
      tags:
      - Auth
      operationId: refreshToken
      summary: Refresh authentication state
      x-roles:
      - student
      - supervisor
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
                    message: تم تنفيذ العملية بنجاح
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /users:
    get:
      tags:
      - Users
      operationId: listUser
      summary: List User
      x-roles: &id002
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Users
      operationId: createUser
      summary: Create User
      x-roles: *id002
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id003
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /users/{id}:
    get:
      tags:
      - Users
      operationId: getUser
      summary: Get User
      x-roles: *id002
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Users
      operationId: updateUser
      summary: Replace User
      x-roles: *id002
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id004
                  id: 1001
                  role_id: 2
                  faculty_id: 10
                  department_id: 20
                  university_id: '20261234'
                  university_email: student@example.edu
                  name: أحمد محمود
                  status: active
                  email_verified_at: null
                  last_login_at: null
                  last_activity_at: null
                  created_at: '2026-10-08T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
                  deleted_at: null
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - Users
      operationId: patchUser
      summary: Partially update User
      x-roles: *id002
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      role_id: 2
                      faculty_id: 10
                      department_id: 20
                      university_id: '20261234'
                      university_email: student@example.edu
                      name: أحمد محمود
                      status: active
                      email_verified_at: null
                      last_login_at: null
                      last_activity_at: null
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                      deleted_at: null
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UserUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id004
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
    delete:
      tags:
      - Users
      operationId: deleteUser
      summary: Delete User
      x-roles: *id002
      security:
      - sanctum: []
      responses:
        '204':
          description: Deleted successfully
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1001
          role_id: 2
          faculty_id: 10
          department_id: 20
          university_id: '20261234'
          university_email: student@example.edu
          name: أحمد محمود
          status: active
          email_verified_at: null
          last_login_at: null
          last_activity_at: null
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /faculties:
    get:
      tags:
      - Faculties
      operationId: listFaculty
      summary: List Faculty
      x-roles: &id005
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 10
                      name: كلية الهندسة
                      code: ENG
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 10
          name: كلية الهندسة
          code: ENG
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Faculties
      operationId: createFaculty
      summary: Create Faculty
      x-roles: *id005
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 10
                      name: كلية الهندسة
                      code: ENG
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/FacultyCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id030
                  id: 10
                  name: كلية الهندسة
                  code: ENG
                  is_active: true
                  created_at: '2026-10-08T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 10
          name: كلية الهندسة
          code: ENG
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /faculties/{id}:
    get:
      tags:
      - Faculties
      operationId: getFaculty
      summary: Get Faculty
      x-roles: *id005
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 10
                      name: كلية الهندسة
                      code: ENG
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 10
          name: كلية الهندسة
          code: ENG
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Faculties
      operationId: updateFaculty
      summary: Replace Faculty
      x-roles: *id005
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 10
                      name: كلية الهندسة
                      code: ENG
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/FacultyUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id031
                  id: 10
                  name: كلية الهندسة
                  code: ENG
                  is_active: true
                  created_at: '2026-10-08T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 10
          name: كلية الهندسة
          code: ENG
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /departments:
    get:
      tags:
      - Departments
      operationId: listDepartment
      summary: List Department
      x-roles: &id006
      - admin
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 20
                      faculty_id: 10
                      name: هندسة الحاسوب
                      code: CEN
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 20
          faculty_id: 10
          name: هندسة الحاسوب
          code: CEN
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Departments
      operationId: createDepartment
      summary: Create Department
      x-roles: *id006
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 20
                      faculty_id: 10
                      name: هندسة الحاسوب
                      code: CEN
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/DepartmentCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id032
                  id: 20
                  faculty_id: 10
                  name: هندسة الحاسوب
                  code: CEN
                  is_active: true
                  created_at: '2026-10-08T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 20
          faculty_id: 10
          name: هندسة الحاسوب
          code: CEN
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /departments/{id}:
    get:
      tags:
      - Departments
      operationId: getDepartment
      summary: Get Department
      x-roles: *id006
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 20
                      faculty_id: 10
                      name: هندسة الحاسوب
                      code: CEN
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 20
          faculty_id: 10
          name: هندسة الحاسوب
          code: CEN
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Departments
      operationId: updateDepartment
      summary: Replace Department
      x-roles: *id006
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 20
                      faculty_id: 10
                      name: هندسة الحاسوب
                      code: CEN
                      is_active: true
                      created_at: '2026-10-08T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/DepartmentUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id033
                  id: 20
                  faculty_id: 10
                  name: هندسة الحاسوب
                  code: CEN
                  is_active: true
                  created_at: '2026-10-08T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 20
          faculty_id: 10
          name: هندسة الحاسوب
          code: CEN
          is_active: true
          created_at: '2026-10-08T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /academic-terms:
    get:
      tags:
      - AcademicTerms
      operationId: listAcademicTerm
      summary: List AcademicTerm
      x-roles: &id007
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1
                      name: الفصل الأول 2026/2027
                      starts_at: '2026-09-01T00:00:00Z'
                      ends_at: '2027-01-31T23:59:59Z'
                      is_active: true
                      created_at: '2026-08-20T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1
          name: الفصل الأول 2026/2027
          starts_at: '2026-09-01T00:00:00Z'
          ends_at: '2027-01-31T23:59:59Z'
          is_active: true
          created_at: '2026-08-20T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - AcademicTerms
      operationId: createAcademicTerm
      summary: Create AcademicTerm
      x-roles: *id007
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      name: الفصل الأول 2026/2027
                      starts_at: '2026-09-01T00:00:00Z'
                      ends_at: '2027-01-31T23:59:59Z'
                      is_active: true
                      created_at: '2026-08-20T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id034
                  id: 1
                  name: الفصل الأول 2026/2027
                  starts_at: '2026-09-01T00:00:00Z'
                  ends_at: '2027-01-31T23:59:59Z'
                  is_active: true
                  created_at: '2026-08-20T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 1
          name: الفصل الأول 2026/2027
          starts_at: '2026-09-01T00:00:00Z'
          ends_at: '2027-01-31T23:59:59Z'
          is_active: true
          created_at: '2026-08-20T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /academic-terms/{id}:
    get:
      tags:
      - AcademicTerms
      operationId: getAcademicTerm
      summary: Get AcademicTerm
      x-roles: *id007
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      name: الفصل الأول 2026/2027
                      starts_at: '2026-09-01T00:00:00Z'
                      ends_at: '2027-01-31T23:59:59Z'
                      is_active: true
                      created_at: '2026-08-20T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1
          name: الفصل الأول 2026/2027
          starts_at: '2026-09-01T00:00:00Z'
          ends_at: '2027-01-31T23:59:59Z'
          is_active: true
          created_at: '2026-08-20T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - AcademicTerms
      operationId: updateAcademicTerm
      summary: Replace AcademicTerm
      x-roles: *id007
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      name: الفصل الأول 2026/2027
                      starts_at: '2026-09-01T00:00:00Z'
                      ends_at: '2027-01-31T23:59:59Z'
                      is_active: true
                      created_at: '2026-08-20T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id008
                  id: 1
                  name: الفصل الأول 2026/2027
                  starts_at: '2026-09-01T00:00:00Z'
                  ends_at: '2027-01-31T23:59:59Z'
                  is_active: true
                  created_at: '2026-08-20T10:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 1
          name: الفصل الأول 2026/2027
          starts_at: '2026-09-01T00:00:00Z'
          ends_at: '2027-01-31T23:59:59Z'
          is_active: true
          created_at: '2026-08-20T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - AcademicTerms
      operationId: patchAcademicTerm
      summary: Partially update AcademicTerm
      x-roles: *id007
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      name: الفصل الأول 2026/2027
                      starts_at: '2026-09-01T00:00:00Z'
                      ends_at: '2027-01-31T23:59:59Z'
                      is_active: true
                      created_at: '2026-08-20T10:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id008
      x-response-example:
        data:
          id: 1
          name: الفصل الأول 2026/2027
          starts_at: '2026-09-01T00:00:00Z'
          ends_at: '2027-01-31T23:59:59Z'
          is_active: true
          created_at: '2026-08-20T10:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /academic-terms/{id}/settings:
    get:
      tags:
      - AcademicTerms
      operationId: getAcademicTermSettings
      summary: Get academic term settings
      x-roles:
      - admin
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - AcademicTerms
      operationId: updateAcademicTermSettings
      summary: Replace academic term settings
      x-roles:
      - admin
      - coordinator
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermSettingsUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id009
                  id: 1
                  academic_term_id: 1
                  team_size: 5
                  registration_opens_at: '2026-09-10T08:00:00Z'
                  registration_closes_at: '2026-10-20T23:59:59Z'
                  team_formation_opens_at: '2026-09-15T08:00:00Z'
                  team_formation_closes_at: '2026-11-01T23:59:59Z'
                  created_at: '2026-09-01T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - AcademicTerms
      operationId: patchAcademicTermSettings
      summary: Partially update academic term settings
      x-roles:
      - admin
      - coordinator
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermSettingsUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id009
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /supervisors:
    get:
      tags:
      - Supervisors
      operationId: listSupervisorProfile
      summary: List SupervisorProfile
      x-roles: &id010
      - student
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 50
                      user_id: 1002
                      capacity: 10
                      bio: Software Engineering and Web Development
                      is_accepting_registrations: true
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 50
          user_id: 1002
          capacity: 10
          bio: Software Engineering and Web Development
          is_accepting_registrations: true
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Supervisors
      operationId: createSupervisorProfile
      summary: Create SupervisorProfile
      x-roles: *id010
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 50
                      user_id: 1002
                      capacity: 10
                      bio: Software Engineering and Web Development
                      is_accepting_registrations: true
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SupervisorProfileCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id036
                  id: 50
                  user_id: 1002
                  capacity: 10
                  bio: Software Engineering and Web Development
                  is_accepting_registrations: true
                  created_at: '2026-09-01T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 50
          user_id: 1002
          capacity: 10
          bio: Software Engineering and Web Development
          is_accepting_registrations: true
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /supervisors/{id}:
    get:
      tags:
      - Supervisors
      operationId: getSupervisorProfile
      summary: Get SupervisorProfile
      x-roles: *id010
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 50
                      user_id: 1002
                      capacity: 10
                      bio: Software Engineering and Web Development
                      is_accepting_registrations: true
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 50
          user_id: 1002
          capacity: 10
          bio: Software Engineering and Web Development
          is_accepting_registrations: true
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Supervisors
      operationId: updateSupervisorProfile
      summary: Replace SupervisorProfile
      x-roles: *id010
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 50
                      user_id: 1002
                      capacity: 10
                      bio: Software Engineering and Web Development
                      is_accepting_registrations: true
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SupervisorProfileUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id011
                  id: 50
                  user_id: 1002
                  capacity: 10
                  bio: Software Engineering and Web Development
                  is_accepting_registrations: true
                  created_at: '2026-09-01T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 50
          user_id: 1002
          capacity: 10
          bio: Software Engineering and Web Development
          is_accepting_registrations: true
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - Supervisors
      operationId: updateSupervisorProfile
      summary: Update supervisor profile
      x-roles:
      - supervisor
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 50
                      user_id: 1002
                      capacity: 10
                      bio: Software Engineering and Web Development
                      is_accepting_registrations: true
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SupervisorProfileUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id011
      x-response-example:
        data:
          id: 50
          user_id: 1002
          capacity: 10
          bio: Software Engineering and Web Development
          is_accepting_registrations: true
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /supervisors/{id}/tags:
    get:
      tags:
      - Supervisors
      operationId: listSupervisorTags
      summary: List supervisor tags
      x-roles:
      - student
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 7
                      name: Web Development
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 7
          name: Web Development
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Supervisors
      operationId: createSupervisorTag
      summary: Add a supervisor tag
      x-roles:
      - supervisor
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 7
                      name: Web Development
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TagCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id037
                  name: Web Development
      x-response-example:
        data:
          id: 7
          name: Web Development
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /registrations:
    get:
      tags:
      - Registrations
      operationId: listSupervisorRegistration
      summary: List SupervisorRegistration
      x-roles: &id012
      - student
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 301
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      status: active
                      registered_at: '2026-10-08T10:15:00Z'
                      cancelled_at: null
                      created_at: '2026-10-08T10:15:00Z'
                      updated_at: '2026-10-08T10:15:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 301
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          status: active
          registered_at: '2026-10-08T10:15:00Z'
          cancelled_at: null
          created_at: '2026-10-08T10:15:00Z'
          updated_at: '2026-10-08T10:15:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Registrations
      operationId: createSupervisorRegistration
      summary: Create SupervisorRegistration
      x-roles: *id012
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 301
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      status: active
                      registered_at: '2026-10-08T10:15:00Z'
                      cancelled_at: null
                      created_at: '2026-10-08T10:15:00Z'
                      updated_at: '2026-10-08T10:15:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SupervisorRegistrationCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id038
                  id: 301
                  student_id: 1001
                  supervisor_id: 1002
                  academic_term_id: 1
                  status: active
                  registered_at: '2026-10-08T10:15:00Z'
                  cancelled_at: null
                  created_at: '2026-10-08T10:15:00Z'
                  updated_at: '2026-10-08T10:15:00Z'
      x-response-example:
        data:
          id: 301
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          status: active
          registered_at: '2026-10-08T10:15:00Z'
          cancelled_at: null
          created_at: '2026-10-08T10:15:00Z'
          updated_at: '2026-10-08T10:15:00Z'
        message: تم تنفيذ العملية بنجاح
  /registrations/{id}:
    get:
      tags:
      - Registrations
      operationId: getSupervisorRegistration
      summary: Get SupervisorRegistration
      x-roles: *id012
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 301
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      status: active
                      registered_at: '2026-10-08T10:15:00Z'
                      cancelled_at: null
                      created_at: '2026-10-08T10:15:00Z'
                      updated_at: '2026-10-08T10:15:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 301
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          status: active
          registered_at: '2026-10-08T10:15:00Z'
          cancelled_at: null
          created_at: '2026-10-08T10:15:00Z'
          updated_at: '2026-10-08T10:15:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Registrations
      operationId: updateSupervisorRegistration
      summary: Replace SupervisorRegistration
      x-roles: *id012
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 301
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      status: active
                      registered_at: '2026-10-08T10:15:00Z'
                      cancelled_at: null
                      created_at: '2026-10-08T10:15:00Z'
                      updated_at: '2026-10-08T10:15:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SupervisorRegistrationUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id039
                  id: 301
                  student_id: 1001
                  supervisor_id: 1002
                  academic_term_id: 1
                  status: active
                  registered_at: '2026-10-08T10:15:00Z'
                  cancelled_at: null
                  created_at: '2026-10-08T10:15:00Z'
                  updated_at: '2026-10-08T10:15:00Z'
      x-response-example:
        data:
          id: 301
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          status: active
          registered_at: '2026-10-08T10:15:00Z'
          cancelled_at: null
          created_at: '2026-10-08T10:15:00Z'
          updated_at: '2026-10-08T10:15:00Z'
        message: تم تنفيذ العملية بنجاح
  /registrations/{id}/cancel:
    post:
      tags:
      - Registrations
      operationId: cancelRegistration
      summary: Cancel a supervisor registration
      x-roles:
      - student
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 301
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      status: active
                      registered_at: '2026-10-08T10:15:00Z'
                      cancelled_at: null
                      created_at: '2026-10-08T10:15:00Z'
                      updated_at: '2026-10-08T10:15:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 301
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          status: active
          registered_at: '2026-10-08T10:15:00Z'
          cancelled_at: null
          created_at: '2026-10-08T10:15:00Z'
          updated_at: '2026-10-08T10:15:00Z'
        message: تم تنفيذ العملية بنجاح
  /registrations/alternatives:
    get:
      tags:
      - Registrations
      operationId: listRegistrationAlternatives
      summary: List alternative supervisors
      x-roles:
      - student
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 301
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      status: active
                      registered_at: '2026-10-08T10:15:00Z'
                      cancelled_at: null
                      created_at: '2026-10-08T10:15:00Z'
                      updated_at: '2026-10-08T10:15:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 301
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          status: active
          registered_at: '2026-10-08T10:15:00Z'
          cancelled_at: null
          created_at: '2026-10-08T10:15:00Z'
          updated_at: '2026-10-08T10:15:00Z'
        message: تم تنفيذ العملية بنجاح
  /waitlist:
    get:
      tags:
      - Registrations
      operationId: listWaitlist
      summary: List waitlist entries
      x-roles:
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 401
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      reason: no_team
                      status: pending
                      created_at: '2026-10-08T10:20:00Z'
                      resolved_at: null
                      resolved_by: null
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 401
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          reason: no_team
          status: pending
          created_at: '2026-10-08T10:20:00Z'
          resolved_at: null
          resolved_by: null
        message: تم تنفيذ العملية بنجاح
  /waitlist/{id}:
    get:
      tags:
      - Registrations
      operationId: getWaitlistEntry
      summary: Get waitlist entry
      x-roles:
      - student
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 401
                      student_id: 1001
                      supervisor_id: 1002
                      academic_term_id: 1
                      reason: no_team
                      status: pending
                      created_at: '2026-10-08T10:20:00Z'
                      resolved_at: null
                      resolved_by: null
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 401
          student_id: 1001
          supervisor_id: 1002
          academic_term_id: 1
          reason: no_team
          status: pending
          created_at: '2026-10-08T10:20:00Z'
          resolved_at: null
          resolved_by: null
        message: تم تنفيذ العملية بنجاح
  /teams:
    get:
      tags:
      - Teams
      operationId: listTeam
      summary: List Team
      x-roles: &id013
      - student
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Teams
      operationId: createTeam
      summary: Create Team
      x-roles: *id013
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TeamCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id040
                  id: 501
                  academic_term_id: 1
                  supervisor_id: 1002
                  leader_id: 1001
                  name: Phoenix
                  team_size_limit: 5
                  status: forming
                  locked_at: null
                  closed_at: null
                  created_at: '2026-10-08T10:30:00Z'
                  updated_at: '2026-10-08T10:30:00Z'
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /teams/{id}:
    get:
      tags:
      - Teams
      operationId: getTeam
      summary: Get Team
      x-roles: *id013
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Teams
      operationId: updateTeam
      summary: Replace Team
      x-roles: *id013
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TeamUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id041
                  id: 501
                  academic_term_id: 1
                  supervisor_id: 1002
                  leader_id: 1001
                  name: Phoenix
                  team_size_limit: 5
                  status: forming
                  locked_at: null
                  closed_at: null
                  created_at: '2026-10-08T10:30:00Z'
                  updated_at: '2026-10-08T10:30:00Z'
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /teams/{id}/members:
    get:
      tags:
      - Teams
      operationId: listTeamMembers
      summary: List team members
      x-roles:
      - student
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 601
                      team_id: 501
                      student_id: 1001
                      joined_at: '2026-10-08T10:31:00Z'
                      left_at: null
                      created_at: '2026-10-08T10:31:00Z'
                      updated_at: '2026-10-08T10:31:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 601
          team_id: 501
          student_id: 1001
          joined_at: '2026-10-08T10:31:00Z'
          left_at: null
          created_at: '2026-10-08T10:31:00Z'
          updated_at: '2026-10-08T10:31:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Teams
      operationId: addTeamMember
      summary: Add a team member
      x-roles:
      - team_leader
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 601
                      team_id: 501
                      student_id: 1001
                      joined_at: '2026-10-08T10:31:00Z'
                      left_at: null
                      created_at: '2026-10-08T10:31:00Z'
                      updated_at: '2026-10-08T10:31:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TeamMemberCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id042
                  student_id: 1003
      x-response-example:
        data:
          id: 601
          team_id: 501
          student_id: 1001
          joined_at: '2026-10-08T10:31:00Z'
          left_at: null
          created_at: '2026-10-08T10:31:00Z'
          updated_at: '2026-10-08T10:31:00Z'
        message: تم تنفيذ العملية بنجاح
  /teams/{id}/members/{member}:
    delete:
      tags:
      - Teams
      operationId: removeTeamMember
      summary: Remove a team member
      x-roles:
      - coordinator
      security:
      - sanctum: []
      responses:
        '204':
          description: Deleted successfully
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 601
          team_id: 501
          student_id: 1001
          joined_at: '2026-10-08T10:31:00Z'
          left_at: null
          created_at: '2026-10-08T10:31:00Z'
          updated_at: '2026-10-08T10:31:00Z'
        message: تم تنفيذ العملية بنجاح
  /teams/{id}/lock:
    post:
      tags:
      - Teams
      operationId: lockTeam
      summary: Lock a team
      x-roles:
      - team_leader
      - supervisor
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /teams/{id}/unlock:
    post:
      tags:
      - Teams
      operationId: unlockTeam
      summary: Unlock a team
      x-roles:
      - coordinator
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /teams/{id}/transfer:
    post:
      tags:
      - Teams
      operationId: transferTeam
      summary: Transfer a team
      x-roles:
      - coordinator
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TeamTransferRequest'
            examples:
              default:
                summary: Example JSON
                value: &id064
                  new_supervisor_id: 1004
                  reason: Approved supervisor transfer
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /invitations:
    get:
      tags:
      - Invitations
      operationId: listTeamInvitation
      summary: List TeamInvitation
      x-roles: &id014
      - student
      - team_leader
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 701
                      team_id: 501
                      invited_student_id: 1003
                      invited_by: 1001
                      status: pending
                      responded_at: null
                      created_at: '2026-10-08T10:35:00Z'
                      updated_at: '2026-10-08T10:35:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 701
          team_id: 501
          invited_student_id: 1003
          invited_by: 1001
          status: pending
          responded_at: null
          created_at: '2026-10-08T10:35:00Z'
          updated_at: '2026-10-08T10:35:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Invitations
      operationId: createTeamInvitation
      summary: Create TeamInvitation
      x-roles: *id014
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 701
                      team_id: 501
                      invited_student_id: 1003
                      invited_by: 1001
                      status: pending
                      responded_at: null
                      created_at: '2026-10-08T10:35:00Z'
                      updated_at: '2026-10-08T10:35:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TeamInvitationCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id043
                  id: 701
                  team_id: 501
                  invited_student_id: 1003
                  invited_by: 1001
                  status: pending
                  responded_at: null
                  created_at: '2026-10-08T10:35:00Z'
                  updated_at: '2026-10-08T10:35:00Z'
      x-response-example:
        data:
          id: 701
          team_id: 501
          invited_student_id: 1003
          invited_by: 1001
          status: pending
          responded_at: null
          created_at: '2026-10-08T10:35:00Z'
          updated_at: '2026-10-08T10:35:00Z'
        message: تم تنفيذ العملية بنجاح
  /invitations/{id}:
    get:
      tags:
      - Invitations
      operationId: getTeamInvitation
      summary: Get TeamInvitation
      x-roles: *id014
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 701
                      team_id: 501
                      invited_student_id: 1003
                      invited_by: 1001
                      status: pending
                      responded_at: null
                      created_at: '2026-10-08T10:35:00Z'
                      updated_at: '2026-10-08T10:35:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 701
          team_id: 501
          invited_student_id: 1003
          invited_by: 1001
          status: pending
          responded_at: null
          created_at: '2026-10-08T10:35:00Z'
          updated_at: '2026-10-08T10:35:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Invitations
      operationId: updateTeamInvitation
      summary: Replace TeamInvitation
      x-roles: *id014
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 701
                      team_id: 501
                      invited_student_id: 1003
                      invited_by: 1001
                      status: pending
                      responded_at: null
                      created_at: '2026-10-08T10:35:00Z'
                      updated_at: '2026-10-08T10:35:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/TeamInvitationUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id044
                  id: 701
                  team_id: 501
                  invited_student_id: 1003
                  invited_by: 1001
                  status: pending
                  responded_at: null
                  created_at: '2026-10-08T10:35:00Z'
                  updated_at: '2026-10-08T10:35:00Z'
      x-response-example:
        data:
          id: 701
          team_id: 501
          invited_student_id: 1003
          invited_by: 1001
          status: pending
          responded_at: null
          created_at: '2026-10-08T10:35:00Z'
          updated_at: '2026-10-08T10:35:00Z'
        message: تم تنفيذ العملية بنجاح
  /stage-templates:
    get:
      tags:
      - Stages
      operationId: listStageTemplate
      summary: List StageTemplate
      x-roles: &id015
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 801
                      faculty_id: 10
                      department_id: 20
                      academic_term_id: 1
                      name: Graduation Project Template
                      evaluation_type: numeric
                      is_active: true
                      created_at: '2026-09-02T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 801
          faculty_id: 10
          department_id: 20
          academic_term_id: 1
          name: Graduation Project Template
          evaluation_type: numeric
          is_active: true
          created_at: '2026-09-02T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Stages
      operationId: createStageTemplate
      summary: Create StageTemplate
      x-roles: *id015
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 801
                      faculty_id: 10
                      department_id: 20
                      academic_term_id: 1
                      name: Graduation Project Template
                      evaluation_type: numeric
                      is_active: true
                      created_at: '2026-09-02T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StageTemplateCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id045
                  id: 801
                  faculty_id: 10
                  department_id: 20
                  academic_term_id: 1
                  name: Graduation Project Template
                  evaluation_type: numeric
                  is_active: true
                  created_at: '2026-09-02T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 801
          faculty_id: 10
          department_id: 20
          academic_term_id: 1
          name: Graduation Project Template
          evaluation_type: numeric
          is_active: true
          created_at: '2026-09-02T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /stage-templates/{id}:
    get:
      tags:
      - Stages
      operationId: getStageTemplate
      summary: Get StageTemplate
      x-roles: *id015
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 801
                      faculty_id: 10
                      department_id: 20
                      academic_term_id: 1
                      name: Graduation Project Template
                      evaluation_type: numeric
                      is_active: true
                      created_at: '2026-09-02T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 801
          faculty_id: 10
          department_id: 20
          academic_term_id: 1
          name: Graduation Project Template
          evaluation_type: numeric
          is_active: true
          created_at: '2026-09-02T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Stages
      operationId: updateStageTemplate
      summary: Replace StageTemplate
      x-roles: *id015
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 801
                      faculty_id: 10
                      department_id: 20
                      academic_term_id: 1
                      name: Graduation Project Template
                      evaluation_type: numeric
                      is_active: true
                      created_at: '2026-09-02T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StageTemplateUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id046
                  id: 801
                  faculty_id: 10
                  department_id: 20
                  academic_term_id: 1
                  name: Graduation Project Template
                  evaluation_type: numeric
                  is_active: true
                  created_at: '2026-09-02T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 801
          faculty_id: 10
          department_id: 20
          academic_term_id: 1
          name: Graduation Project Template
          evaluation_type: numeric
          is_active: true
          created_at: '2026-09-02T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /stages:
    get:
      tags:
      - Stages
      operationId: listStage
      summary: List Stage
      x-roles: &id016
      - student
      - team_leader
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 901
                      stage_template_id: 801
                      team_id: 501
                      name: Project Proposal
                      description: Initial project proposal
                      due_at: '2026-10-20T23:59:59Z'
                      weight: 20.0
                      evaluation_type: numeric
                      is_locked: false
                      locked_at: null
                      created_at: '2026-09-05T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 901
          stage_template_id: 801
          team_id: 501
          name: Project Proposal
          description: Initial project proposal
          due_at: '2026-10-20T23:59:59Z'
          weight: 20.0
          evaluation_type: numeric
          is_locked: false
          locked_at: null
          created_at: '2026-09-05T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Stages
      operationId: createStage
      summary: Create Stage
      x-roles: *id016
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 901
                      stage_template_id: 801
                      team_id: 501
                      name: Project Proposal
                      description: Initial project proposal
                      due_at: '2026-10-20T23:59:59Z'
                      weight: 20.0
                      evaluation_type: numeric
                      is_locked: false
                      locked_at: null
                      created_at: '2026-09-05T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StageCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id047
                  id: 901
                  stage_template_id: 801
                  team_id: 501
                  name: Project Proposal
                  description: Initial project proposal
                  due_at: '2026-10-20T23:59:59Z'
                  weight: 20.0
                  evaluation_type: numeric
                  is_locked: false
                  locked_at: null
                  created_at: '2026-09-05T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 901
          stage_template_id: 801
          team_id: 501
          name: Project Proposal
          description: Initial project proposal
          due_at: '2026-10-20T23:59:59Z'
          weight: 20.0
          evaluation_type: numeric
          is_locked: false
          locked_at: null
          created_at: '2026-09-05T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /stages/{id}:
    get:
      tags:
      - Stages
      operationId: getStage
      summary: Get Stage
      x-roles: *id016
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 901
                      stage_template_id: 801
                      team_id: 501
                      name: Project Proposal
                      description: Initial project proposal
                      due_at: '2026-10-20T23:59:59Z'
                      weight: 20.0
                      evaluation_type: numeric
                      is_locked: false
                      locked_at: null
                      created_at: '2026-09-05T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 901
          stage_template_id: 801
          team_id: 501
          name: Project Proposal
          description: Initial project proposal
          due_at: '2026-10-20T23:59:59Z'
          weight: 20.0
          evaluation_type: numeric
          is_locked: false
          locked_at: null
          created_at: '2026-09-05T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Stages
      operationId: updateStage
      summary: Replace Stage
      x-roles: *id016
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 901
                      stage_template_id: 801
                      team_id: 501
                      name: Project Proposal
                      description: Initial project proposal
                      due_at: '2026-10-20T23:59:59Z'
                      weight: 20.0
                      evaluation_type: numeric
                      is_locked: false
                      locked_at: null
                      created_at: '2026-09-05T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StageUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id048
                  id: 901
                  stage_template_id: 801
                  team_id: 501
                  name: Project Proposal
                  description: Initial project proposal
                  due_at: '2026-10-20T23:59:59Z'
                  weight: 20.0
                  evaluation_type: numeric
                  is_locked: false
                  locked_at: null
                  created_at: '2026-09-05T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 901
          stage_template_id: 801
          team_id: 501
          name: Project Proposal
          description: Initial project proposal
          due_at: '2026-10-20T23:59:59Z'
          weight: 20.0
          evaluation_type: numeric
          is_locked: false
          locked_at: null
          created_at: '2026-09-05T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /stages/{id}/lock:
    post:
      tags:
      - Stages
      operationId: lockStage
      summary: Lock a stage
      x-roles:
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 901
                      stage_template_id: 801
                      team_id: 501
                      name: Project Proposal
                      description: Initial project proposal
                      due_at: '2026-10-20T23:59:59Z'
                      weight: 20.0
                      evaluation_type: numeric
                      is_locked: false
                      locked_at: null
                      created_at: '2026-09-05T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 901
          stage_template_id: 801
          team_id: 501
          name: Project Proposal
          description: Initial project proposal
          due_at: '2026-10-20T23:59:59Z'
          weight: 20.0
          evaluation_type: numeric
          is_locked: false
          locked_at: null
          created_at: '2026-09-05T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /stages/{id}/deadline-extension:
    post:
      tags:
      - Stages
      operationId: extendStageDeadline
      summary: Extend a stage deadline
      x-roles:
      - coordinator
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1001
                      stage_id: 901
                      old_due_at: '2026-10-20T23:59:59Z'
                      new_due_at: '2026-10-25T23:59:59Z'
                      extended_by: 2001
                      reason: Approved academic extension
                      created_at: '2026-10-08T11:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/StageDeadlineExtensionCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id049
                  new_due_at: '2026-10-25T23:59:59Z'
                  reason: Approved academic extension
      x-response-example:
        data:
          id: 1001
          stage_id: 901
          old_due_at: '2026-10-20T23:59:59Z'
          new_due_at: '2026-10-25T23:59:59Z'
          extended_by: 2001
          reason: Approved academic extension
          created_at: '2026-10-08T11:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /submissions:
    get:
      tags:
      - Submissions
      operationId: listSubmission
      summary: List Submission
      x-roles: &id017
      - student
      - team_leader
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1101
                      stage_id: 901
                      team_id: 501
                      submitted_by: 1001
                      status: submitted
                      submitted_at: '2026-10-18T18:00:00Z'
                      is_late: false
                      text_content: Project proposal text
                      external_url: null
                      created_at: '2026-10-08T11:00:00Z'
                      updated_at: '2026-10-18T18:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1101
          stage_id: 901
          team_id: 501
          submitted_by: 1001
          status: submitted
          submitted_at: '2026-10-18T18:00:00Z'
          is_late: false
          text_content: Project proposal text
          external_url: null
          created_at: '2026-10-08T11:00:00Z'
          updated_at: '2026-10-18T18:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Submissions
      operationId: createSubmission
      summary: Create Submission
      x-roles: *id017
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1101
                      stage_id: 901
                      team_id: 501
                      submitted_by: 1001
                      status: submitted
                      submitted_at: '2026-10-18T18:00:00Z'
                      is_late: false
                      text_content: Project proposal text
                      external_url: null
                      created_at: '2026-10-08T11:00:00Z'
                      updated_at: '2026-10-18T18:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SubmissionCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id050
                  id: 1101
                  stage_id: 901
                  team_id: 501
                  submitted_by: 1001
                  status: submitted
                  submitted_at: '2026-10-18T18:00:00Z'
                  is_late: false
                  text_content: Project proposal text
                  external_url: null
                  created_at: '2026-10-08T11:00:00Z'
                  updated_at: '2026-10-18T18:00:00Z'
      x-response-example:
        data:
          id: 1101
          stage_id: 901
          team_id: 501
          submitted_by: 1001
          status: submitted
          submitted_at: '2026-10-18T18:00:00Z'
          is_late: false
          text_content: Project proposal text
          external_url: null
          created_at: '2026-10-08T11:00:00Z'
          updated_at: '2026-10-18T18:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /submissions/{id}:
    get:
      tags:
      - Submissions
      operationId: getSubmission
      summary: Get Submission
      x-roles: *id017
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1101
                      stage_id: 901
                      team_id: 501
                      submitted_by: 1001
                      status: submitted
                      submitted_at: '2026-10-18T18:00:00Z'
                      is_late: false
                      text_content: Project proposal text
                      external_url: null
                      created_at: '2026-10-08T11:00:00Z'
                      updated_at: '2026-10-18T18:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1101
          stage_id: 901
          team_id: 501
          submitted_by: 1001
          status: submitted
          submitted_at: '2026-10-18T18:00:00Z'
          is_late: false
          text_content: Project proposal text
          external_url: null
          created_at: '2026-10-08T11:00:00Z'
          updated_at: '2026-10-18T18:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Submissions
      operationId: updateSubmission
      summary: Replace Submission
      x-roles: *id017
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1101
                      stage_id: 901
                      team_id: 501
                      submitted_by: 1001
                      status: submitted
                      submitted_at: '2026-10-18T18:00:00Z'
                      is_late: false
                      text_content: Project proposal text
                      external_url: null
                      created_at: '2026-10-08T11:00:00Z'
                      updated_at: '2026-10-18T18:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SubmissionUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id018
                  id: 1101
                  stage_id: 901
                  team_id: 501
                  submitted_by: 1001
                  status: submitted
                  submitted_at: '2026-10-18T18:00:00Z'
                  is_late: false
                  text_content: Project proposal text
                  external_url: null
                  created_at: '2026-10-08T11:00:00Z'
                  updated_at: '2026-10-18T18:00:00Z'
      x-response-example:
        data:
          id: 1101
          stage_id: 901
          team_id: 501
          submitted_by: 1001
          status: submitted
          submitted_at: '2026-10-18T18:00:00Z'
          is_late: false
          text_content: Project proposal text
          external_url: null
          created_at: '2026-10-08T11:00:00Z'
          updated_at: '2026-10-18T18:00:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - Submissions
      operationId: patchSubmission
      summary: Partially update Submission
      x-roles: *id017
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1101
                      stage_id: 901
                      team_id: 501
                      submitted_by: 1001
                      status: submitted
                      submitted_at: '2026-10-18T18:00:00Z'
                      is_late: false
                      text_content: Project proposal text
                      external_url: null
                      created_at: '2026-10-08T11:00:00Z'
                      updated_at: '2026-10-18T18:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SubmissionUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id018
      x-response-example:
        data:
          id: 1101
          stage_id: 901
          team_id: 501
          submitted_by: 1001
          status: submitted
          submitted_at: '2026-10-18T18:00:00Z'
          is_late: false
          text_content: Project proposal text
          external_url: null
          created_at: '2026-10-08T11:00:00Z'
          updated_at: '2026-10-18T18:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /submissions/{id}/versions:
    get:
      tags:
      - Submissions
      operationId: listSubmissionVersions
      summary: List submission versions
      x-roles:
      - student
      - team_leader
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1201
                      submission_id: 1101
                      version_number: 1
                      kind: original
                      storage_disk: s3
                      storage_key: submissions/1101/1/report.pdf
                      original_filename: report.pdf
                      mime_type: application/pdf
                      size_bytes: 245760
                      sha256: null
                      created_by: 1001
                      created_at: '2026-10-18T18:00:00Z'
                      deleted_at: null
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1201
          submission_id: 1101
          version_number: 1
          kind: original
          storage_disk: s3
          storage_key: submissions/1101/1/report.pdf
          original_filename: report.pdf
          mime_type: application/pdf
          size_bytes: 245760
          sha256: null
          created_by: 1001
          created_at: '2026-10-18T18:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Submissions
      operationId: createSubmissionVersion
      summary: Create a submission version
      x-roles:
      - student
      - team_leader
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1201
                      submission_id: 1101
                      version_number: 1
                      kind: original
                      storage_disk: s3
                      storage_key: submissions/1101/1/report.pdf
                      original_filename: report.pdf
                      mime_type: application/pdf
                      size_bytes: 245760
                      sha256: null
                      created_by: 1001
                      created_at: '2026-10-18T18:00:00Z'
                      deleted_at: null
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SubmissionVersionCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id051
                  id: 1201
                  submission_id: 1101
                  version_number: 1
                  kind: original
                  storage_disk: s3
                  storage_key: submissions/1101/1/report.pdf
                  original_filename: report.pdf
                  mime_type: application/pdf
                  size_bytes: 245760
                  sha256: null
                  created_by: 1001
                  created_at: '2026-10-18T18:00:00Z'
                  deleted_at: null
      x-response-example:
        data:
          id: 1201
          submission_id: 1101
          version_number: 1
          kind: original
          storage_disk: s3
          storage_key: submissions/1101/1/report.pdf
          original_filename: report.pdf
          mime_type: application/pdf
          size_bytes: 245760
          sha256: null
          created_by: 1001
          created_at: '2026-10-18T18:00:00Z'
          deleted_at: null
        message: تم تنفيذ العملية بنجاح
  /submissions/{id}/revision-requests:
    post:
      tags:
      - Submissions
      operationId: createRevisionRequest
      summary: Request submission revision
      x-roles:
      - supervisor
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1301
                      submission_id: 1101
                      requested_by: 1002
                      notes: Please revise the methodology section.
                      status: open
                      resolved_at: null
                      created_at: '2026-10-19T08:00:00Z'
                      updated_at: '2026-10-19T08:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/SubmissionRevisionRequestCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id052
                  notes: Please revise the methodology section.
      x-response-example:
        data:
          id: 1301
          submission_id: 1101
          requested_by: 1002
          notes: Please revise the methodology section.
          status: open
          resolved_at: null
          created_at: '2026-10-19T08:00:00Z'
          updated_at: '2026-10-19T08:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /evaluations:
    get:
      tags:
      - Evaluations
      operationId: listEvaluation
      summary: List Evaluation
      x-roles: &id019
      - student
      - team_leader
      - supervisor
      - coordinator
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Evaluations
      operationId: createEvaluation
      summary: Create Evaluation
      x-roles: *id019
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/EvaluationCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id053
                  id: 1401
                  stage_id: 901
                  team_id: 501
                  evaluator_id: 1002
                  status: approved
                  score_numeric: 87.5
                  pass_fail: null
                  comments: Strong proposal and clear methodology.
                  approved_at: '2026-10-20T09:00:00Z'
                  created_at: '2026-10-20T08:30:00Z'
                  updated_at: '2026-10-20T09:00:00Z'
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /evaluations/{id}:
    get:
      tags:
      - Evaluations
      operationId: getEvaluation
      summary: Get Evaluation
      x-roles: *id019
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Evaluations
      operationId: updateEvaluation
      summary: Replace Evaluation
      x-roles: *id019
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/EvaluationUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id020
                  id: 1401
                  stage_id: 901
                  team_id: 501
                  evaluator_id: 1002
                  status: approved
                  score_numeric: 87.5
                  pass_fail: null
                  comments: Strong proposal and clear methodology.
                  approved_at: '2026-10-20T09:00:00Z'
                  created_at: '2026-10-20T08:30:00Z'
                  updated_at: '2026-10-20T09:00:00Z'
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - Evaluations
      operationId: patchEvaluation
      summary: Partially update Evaluation
      x-roles: *id019
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/EvaluationUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id020
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /evaluations/{id}/approve:
    post:
      tags:
      - Evaluations
      operationId: approveEvaluation
      summary: Approve an evaluation
      x-roles:
      - supervisor
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /conversations:
    get:
      tags:
      - Conversations
      operationId: listConversation
      summary: List Conversation
      x-roles: &id021
      - student
      - team_leader
      - supervisor
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1501
                      team_id: 501
                      status: active
                      archived_at: null
                      created_at: '2026-10-08T12:00:00Z'
                      updated_at: '2026-10-08T12:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1501
          team_id: 501
          status: active
          archived_at: null
          created_at: '2026-10-08T12:00:00Z'
          updated_at: '2026-10-08T12:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Conversations
      operationId: createConversation
      summary: Create Conversation
      x-roles: *id021
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1501
                      team_id: 501
                      status: active
                      archived_at: null
                      created_at: '2026-10-08T12:00:00Z'
                      updated_at: '2026-10-08T12:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ConversationCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id054
                  id: 1501
                  team_id: 501
                  status: active
                  archived_at: null
                  created_at: '2026-10-08T12:00:00Z'
                  updated_at: '2026-10-08T12:00:00Z'
      x-response-example:
        data:
          id: 1501
          team_id: 501
          status: active
          archived_at: null
          created_at: '2026-10-08T12:00:00Z'
          updated_at: '2026-10-08T12:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /conversations/{id}:
    get:
      tags:
      - Conversations
      operationId: getConversation
      summary: Get Conversation
      x-roles: *id021
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1501
                      team_id: 501
                      status: active
                      archived_at: null
                      created_at: '2026-10-08T12:00:00Z'
                      updated_at: '2026-10-08T12:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1501
          team_id: 501
          status: active
          archived_at: null
          created_at: '2026-10-08T12:00:00Z'
          updated_at: '2026-10-08T12:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Conversations
      operationId: updateConversation
      summary: Replace Conversation
      x-roles: *id021
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1501
                      team_id: 501
                      status: active
                      archived_at: null
                      created_at: '2026-10-08T12:00:00Z'
                      updated_at: '2026-10-08T12:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ConversationUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id055
                  id: 1501
                  team_id: 501
                  status: active
                  archived_at: null
                  created_at: '2026-10-08T12:00:00Z'
                  updated_at: '2026-10-08T12:00:00Z'
      x-response-example:
        data:
          id: 1501
          team_id: 501
          status: active
          archived_at: null
          created_at: '2026-10-08T12:00:00Z'
          updated_at: '2026-10-08T12:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /conversations/{id}/messages:
    get:
      tags:
      - Conversations
      operationId: listMessages
      summary: List conversation messages
      x-roles:
      - student
      - team_leader
      - supervisor
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1601
                      conversation_id: 1501
                      sender_id: 1001
                      body: اجتماع الفريق غداً الساعة العاشرة.
                      created_at: '2026-10-08T12:05:00Z'
                      updated_at: '2026-10-08T12:05:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1601
          conversation_id: 1501
          sender_id: 1001
          body: اجتماع الفريق غداً الساعة العاشرة.
          created_at: '2026-10-08T12:05:00Z'
          updated_at: '2026-10-08T12:05:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Conversations
      operationId: createMessage
      summary: Send a message
      x-roles:
      - student
      - team_leader
      - supervisor
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1601
                      conversation_id: 1501
                      sender_id: 1001
                      body: اجتماع الفريق غداً الساعة العاشرة.
                      created_at: '2026-10-08T12:05:00Z'
                      updated_at: '2026-10-08T12:05:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MessageCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id056
                  body: اجتماع الفريق غداً الساعة العاشرة.
      x-response-example:
        data:
          id: 1601
          conversation_id: 1501
          sender_id: 1001
          body: اجتماع الفريق غداً الساعة العاشرة.
          created_at: '2026-10-08T12:05:00Z'
          updated_at: '2026-10-08T12:05:00Z'
        message: تم تنفيذ العملية بنجاح
  /conversations/{id}/archive:
    post:
      tags:
      - Conversations
      operationId: archiveConversation
      summary: Archive a conversation
      x-roles:
      - supervisor
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1501
                      team_id: 501
                      status: active
                      archived_at: null
                      created_at: '2026-10-08T12:00:00Z'
                      updated_at: '2026-10-08T12:00:00Z'
                    message: تم تنفيذ العملية بنجاح
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 1501
          team_id: 501
          status: active
          archived_at: null
          created_at: '2026-10-08T12:00:00Z'
          updated_at: '2026-10-08T12:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /meetings:
    get:
      tags:
      - Meetings
      operationId: listMeeting
      summary: List Meeting
      x-roles: &id022
      - student
      - team_leader
      - supervisor
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1701
                      team_id: 501
                      supervisor_id: 1002
                      title: Weekly project meeting
                      starts_at: '2026-10-12T10:00:00Z'
                      ends_at: '2026-10-12T11:00:00Z'
                      meeting_url: https://meet.example.edu/phoenix
                      status: scheduled
                      cancelled_at: null
                      created_at: '2026-10-08T12:30:00Z'
                      updated_at: '2026-10-08T12:30:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1701
          team_id: 501
          supervisor_id: 1002
          title: Weekly project meeting
          starts_at: '2026-10-12T10:00:00Z'
          ends_at: '2026-10-12T11:00:00Z'
          meeting_url: https://meet.example.edu/phoenix
          status: scheduled
          cancelled_at: null
          created_at: '2026-10-08T12:30:00Z'
          updated_at: '2026-10-08T12:30:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Meetings
      operationId: createMeeting
      summary: Create Meeting
      x-roles: *id022
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1701
                      team_id: 501
                      supervisor_id: 1002
                      title: Weekly project meeting
                      starts_at: '2026-10-12T10:00:00Z'
                      ends_at: '2026-10-12T11:00:00Z'
                      meeting_url: https://meet.example.edu/phoenix
                      status: scheduled
                      cancelled_at: null
                      created_at: '2026-10-08T12:30:00Z'
                      updated_at: '2026-10-08T12:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MeetingCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id057
                  id: 1701
                  team_id: 501
                  supervisor_id: 1002
                  title: Weekly project meeting
                  starts_at: '2026-10-12T10:00:00Z'
                  ends_at: '2026-10-12T11:00:00Z'
                  meeting_url: https://meet.example.edu/phoenix
                  status: scheduled
                  cancelled_at: null
                  created_at: '2026-10-08T12:30:00Z'
                  updated_at: '2026-10-08T12:30:00Z'
      x-response-example:
        data:
          id: 1701
          team_id: 501
          supervisor_id: 1002
          title: Weekly project meeting
          starts_at: '2026-10-12T10:00:00Z'
          ends_at: '2026-10-12T11:00:00Z'
          meeting_url: https://meet.example.edu/phoenix
          status: scheduled
          cancelled_at: null
          created_at: '2026-10-08T12:30:00Z'
          updated_at: '2026-10-08T12:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /meetings/{id}:
    get:
      tags:
      - Meetings
      operationId: getMeeting
      summary: Get Meeting
      x-roles: *id022
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1701
                      team_id: 501
                      supervisor_id: 1002
                      title: Weekly project meeting
                      starts_at: '2026-10-12T10:00:00Z'
                      ends_at: '2026-10-12T11:00:00Z'
                      meeting_url: https://meet.example.edu/phoenix
                      status: scheduled
                      cancelled_at: null
                      created_at: '2026-10-08T12:30:00Z'
                      updated_at: '2026-10-08T12:30:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1701
          team_id: 501
          supervisor_id: 1002
          title: Weekly project meeting
          starts_at: '2026-10-12T10:00:00Z'
          ends_at: '2026-10-12T11:00:00Z'
          meeting_url: https://meet.example.edu/phoenix
          status: scheduled
          cancelled_at: null
          created_at: '2026-10-08T12:30:00Z'
          updated_at: '2026-10-08T12:30:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Meetings
      operationId: updateMeeting
      summary: Replace Meeting
      x-roles: *id022
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1701
                      team_id: 501
                      supervisor_id: 1002
                      title: Weekly project meeting
                      starts_at: '2026-10-12T10:00:00Z'
                      ends_at: '2026-10-12T11:00:00Z'
                      meeting_url: https://meet.example.edu/phoenix
                      status: scheduled
                      cancelled_at: null
                      created_at: '2026-10-08T12:30:00Z'
                      updated_at: '2026-10-08T12:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MeetingUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id023
                  id: 1701
                  team_id: 501
                  supervisor_id: 1002
                  title: Weekly project meeting
                  starts_at: '2026-10-12T10:00:00Z'
                  ends_at: '2026-10-12T11:00:00Z'
                  meeting_url: https://meet.example.edu/phoenix
                  status: scheduled
                  cancelled_at: null
                  created_at: '2026-10-08T12:30:00Z'
                  updated_at: '2026-10-08T12:30:00Z'
      x-response-example:
        data:
          id: 1701
          team_id: 501
          supervisor_id: 1002
          title: Weekly project meeting
          starts_at: '2026-10-12T10:00:00Z'
          ends_at: '2026-10-12T11:00:00Z'
          meeting_url: https://meet.example.edu/phoenix
          status: scheduled
          cancelled_at: null
          created_at: '2026-10-08T12:30:00Z'
          updated_at: '2026-10-08T12:30:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - Meetings
      operationId: patchMeeting
      summary: Partially update Meeting
      x-roles: *id022
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1701
                      team_id: 501
                      supervisor_id: 1002
                      title: Weekly project meeting
                      starts_at: '2026-10-12T10:00:00Z'
                      ends_at: '2026-10-12T11:00:00Z'
                      meeting_url: https://meet.example.edu/phoenix
                      status: scheduled
                      cancelled_at: null
                      created_at: '2026-10-08T12:30:00Z'
                      updated_at: '2026-10-08T12:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MeetingUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id023
      x-response-example:
        data:
          id: 1701
          team_id: 501
          supervisor_id: 1002
          title: Weekly project meeting
          starts_at: '2026-10-12T10:00:00Z'
          ends_at: '2026-10-12T11:00:00Z'
          meeting_url: https://meet.example.edu/phoenix
          status: scheduled
          cancelled_at: null
          created_at: '2026-10-08T12:30:00Z'
          updated_at: '2026-10-08T12:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /meeting-minutes:
    get:
      tags:
      - Minutes
      operationId: listMeetingMinutes
      summary: List MeetingMinutes
      x-roles: &id024
      - student
      - team_leader
      - supervisor
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1801
                      meeting_id: 1701
                      author_id: 1001
                      content: ناقش الفريق خطة العمل والمهام القادمة.
                      supervisor_note: null
                      created_at: '2026-10-12T11:30:00Z'
                      updated_at: '2026-10-12T11:30:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1801
          meeting_id: 1701
          author_id: 1001
          content: ناقش الفريق خطة العمل والمهام القادمة.
          supervisor_note: null
          created_at: '2026-10-12T11:30:00Z'
          updated_at: '2026-10-12T11:30:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Minutes
      operationId: createMeetingMinutes
      summary: Create MeetingMinutes
      x-roles: *id024
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1801
                      meeting_id: 1701
                      author_id: 1001
                      content: ناقش الفريق خطة العمل والمهام القادمة.
                      supervisor_note: null
                      created_at: '2026-10-12T11:30:00Z'
                      updated_at: '2026-10-12T11:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MeetingMinutesCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id058
                  id: 1801
                  meeting_id: 1701
                  author_id: 1001
                  content: ناقش الفريق خطة العمل والمهام القادمة.
                  supervisor_note: null
                  created_at: '2026-10-12T11:30:00Z'
                  updated_at: '2026-10-12T11:30:00Z'
      x-response-example:
        data:
          id: 1801
          meeting_id: 1701
          author_id: 1001
          content: ناقش الفريق خطة العمل والمهام القادمة.
          supervisor_note: null
          created_at: '2026-10-12T11:30:00Z'
          updated_at: '2026-10-12T11:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /meeting-minutes/{id}:
    get:
      tags:
      - Minutes
      operationId: getMeetingMinutes
      summary: Get MeetingMinutes
      x-roles: *id024
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1801
                      meeting_id: 1701
                      author_id: 1001
                      content: ناقش الفريق خطة العمل والمهام القادمة.
                      supervisor_note: null
                      created_at: '2026-10-12T11:30:00Z'
                      updated_at: '2026-10-12T11:30:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1801
          meeting_id: 1701
          author_id: 1001
          content: ناقش الفريق خطة العمل والمهام القادمة.
          supervisor_note: null
          created_at: '2026-10-12T11:30:00Z'
          updated_at: '2026-10-12T11:30:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Minutes
      operationId: updateMeetingMinutes
      summary: Replace MeetingMinutes
      x-roles: *id024
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1801
                      meeting_id: 1701
                      author_id: 1001
                      content: ناقش الفريق خطة العمل والمهام القادمة.
                      supervisor_note: null
                      created_at: '2026-10-12T11:30:00Z'
                      updated_at: '2026-10-12T11:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MeetingMinutesUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id059
                  id: 1801
                  meeting_id: 1701
                  author_id: 1001
                  content: ناقش الفريق خطة العمل والمهام القادمة.
                  supervisor_note: null
                  created_at: '2026-10-12T11:30:00Z'
                  updated_at: '2026-10-12T11:30:00Z'
      x-response-example:
        data:
          id: 1801
          meeting_id: 1701
          author_id: 1001
          content: ناقش الفريق خطة العمل والمهام القادمة.
          supervisor_note: null
          created_at: '2026-10-12T11:30:00Z'
          updated_at: '2026-10-12T11:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /meeting-minutes/{id}/comments:
    post:
      tags:
      - Minutes
      operationId: addMinutesComment
      summary: Add a supervisor note
      x-roles:
      - supervisor
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1801
                      meeting_id: 1701
                      author_id: 1001
                      content: ناقش الفريق خطة العمل والمهام القادمة.
                      supervisor_note: null
                      created_at: '2026-10-12T11:30:00Z'
                      updated_at: '2026-10-12T11:30:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/MeetingMinutesCommentRequest'
            examples:
              default:
                summary: Example JSON
                value: &id065
                  supervisor_note: تمت مراجعة المحضر.
      x-response-example:
        data:
          id: 1801
          meeting_id: 1701
          author_id: 1001
          content: ناقش الفريق خطة العمل والمهام القادمة.
          supervisor_note: null
          created_at: '2026-10-12T11:30:00Z'
          updated_at: '2026-10-12T11:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /notifications:
    get:
      tags:
      - Notifications
      operationId: listNotification
      summary: List Notification
      x-roles: &id026
      - student
      - supervisor
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 550e8400-e29b-41d4-a716-446655440000
                      user_id: 1001
                      translation_key: notifications.meeting.created
                      variables: &id025
                        meeting_id: 1701
                      read_at: null
                      created_at: '2026-10-08T12:35:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 550e8400-e29b-41d4-a716-446655440000
          user_id: 1001
          translation_key: notifications.meeting.created
          variables: *id025
          read_at: null
          created_at: '2026-10-08T12:35:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Notifications
      operationId: createNotification
      summary: Create Notification
      x-roles: *id026
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 550e8400-e29b-41d4-a716-446655440000
                      user_id: 1001
                      translation_key: notifications.meeting.created
                      variables: *id025
                      read_at: null
                      created_at: '2026-10-08T12:35:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/NotificationCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id060
                  id: 550e8400-e29b-41d4-a716-446655440000
                  user_id: 1001
                  translation_key: notifications.meeting.created
                  variables: *id025
                  read_at: null
                  created_at: '2026-10-08T12:35:00Z'
      x-response-example:
        data:
          id: 550e8400-e29b-41d4-a716-446655440000
          user_id: 1001
          translation_key: notifications.meeting.created
          variables: *id025
          read_at: null
          created_at: '2026-10-08T12:35:00Z'
        message: تم تنفيذ العملية بنجاح
  /notifications/{id}:
    get:
      tags:
      - Notifications
      operationId: getNotification
      summary: Get Notification
      x-roles: *id026
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 550e8400-e29b-41d4-a716-446655440000
                      user_id: 1001
                      translation_key: notifications.meeting.created
                      variables: *id025
                      read_at: null
                      created_at: '2026-10-08T12:35:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 550e8400-e29b-41d4-a716-446655440000
          user_id: 1001
          translation_key: notifications.meeting.created
          variables: *id025
          read_at: null
          created_at: '2026-10-08T12:35:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Notifications
      operationId: updateNotification
      summary: Replace Notification
      x-roles: *id026
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 550e8400-e29b-41d4-a716-446655440000
                      user_id: 1001
                      translation_key: notifications.meeting.created
                      variables: *id025
                      read_at: null
                      created_at: '2026-10-08T12:35:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/NotificationUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id061
                  id: 550e8400-e29b-41d4-a716-446655440000
                  user_id: 1001
                  translation_key: notifications.meeting.created
                  variables: *id025
                  read_at: null
                  created_at: '2026-10-08T12:35:00Z'
      x-response-example:
        data:
          id: 550e8400-e29b-41d4-a716-446655440000
          user_id: 1001
          translation_key: notifications.meeting.created
          variables: *id025
          read_at: null
          created_at: '2026-10-08T12:35:00Z'
        message: تم تنفيذ العملية بنجاح
  /reports/overview:
    get:
      tags:
      - Reports
      operationId: getReportsOverview
      summary: Get report overview
      x-roles:
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /reports/teams:
    get:
      tags:
      - Reports
      operationId: getTeamReport
      summary: Get team report
      x-roles:
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /reports/supervisors:
    get:
      tags:
      - Reports
      operationId: getSupervisorReport
      summary: Get supervisor report
      x-roles:
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 50
                      user_id: 1002
                      capacity: 10
                      bio: Software Engineering and Web Development
                      is_accepting_registrations: true
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 50
          user_id: 1002
          capacity: 10
          bio: Software Engineering and Web Development
          is_accepting_registrations: true
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /reports/grades:
    get:
      tags:
      - Reports
      operationId: getGradeReport
      summary: Get grade report
      x-roles:
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /exports/grades:
    post:
      tags:
      - Exports
      operationId: exportGrades
      summary: Export grades
      x-roles:
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1401
                      stage_id: 901
                      team_id: 501
                      evaluator_id: 1002
                      status: approved
                      score_numeric: 87.5
                      pass_fail: null
                      comments: Strong proposal and clear methodology.
                      approved_at: '2026-10-20T09:00:00Z'
                      created_at: '2026-10-20T08:30:00Z'
                      updated_at: '2026-10-20T09:00:00Z'
                    message: تم تنفيذ العملية بنجاح
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 1401
          stage_id: 901
          team_id: 501
          evaluator_id: 1002
          status: approved
          score_numeric: 87.5
          pass_fail: null
          comments: Strong proposal and clear methodology.
          approved_at: '2026-10-20T09:00:00Z'
          created_at: '2026-10-20T08:30:00Z'
          updated_at: '2026-10-20T09:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /exports/final-lists:
    post:
      tags:
      - Exports
      operationId: exportFinalLists
      summary: Export final lists
      x-roles:
      - coordinator
      - admin
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 501
                      academic_term_id: 1
                      supervisor_id: 1002
                      leader_id: 1001
                      name: Phoenix
                      team_size_limit: 5
                      status: forming
                      locked_at: null
                      closed_at: null
                      created_at: '2026-10-08T10:30:00Z'
                      updated_at: '2026-10-08T10:30:00Z'
                    message: تم تنفيذ العملية بنجاح
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 501
          academic_term_id: 1
          supervisor_id: 1002
          leader_id: 1001
          name: Phoenix
          team_size_limit: 5
          status: forming
          locked_at: null
          closed_at: null
          created_at: '2026-10-08T10:30:00Z'
          updated_at: '2026-10-08T10:30:00Z'
        message: تم تنفيذ العملية بنجاح
  /exports/audit:
    post:
      tags:
      - Exports
      operationId: exportAudit
      summary: Export audit log
      x-roles:
      - admin
      security:
      - sanctum: []
      responses:
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1901
                      actor_id: 1002
                      action: evaluation.updated
                      entity_type: Evaluation
                      entity_id: '1401'
                      old_value: &id027
                        score_numeric: 85
                      new_value: &id028
                        score_numeric: 87.5
                      ip_address: 192.0.2.10
                      user_agent: Mozilla/5.0
                      created_at: '2026-10-20T09:00:01Z'
                    message: تم تنفيذ العملية بنجاح
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/ActionRequest'
            examples:
              default:
                summary: Example JSON
                value: *id001
      x-response-example:
        data:
          id: 1901
          actor_id: 1002
          action: evaluation.updated
          entity_type: Evaluation
          entity_id: '1401'
          old_value: *id027
          new_value: *id028
          ip_address: 192.0.2.10
          user_agent: Mozilla/5.0
          created_at: '2026-10-20T09:00:01Z'
        message: تم تنفيذ العملية بنجاح
  /audit-logs:
    get:
      tags:
      - Audit
      operationId: listAuditLog
      summary: List AuditLog
      x-roles: &id029
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1901
                      actor_id: 1002
                      action: evaluation.updated
                      entity_type: Evaluation
                      entity_id: '1401'
                      old_value: *id027
                      new_value: *id028
                      ip_address: 192.0.2.10
                      user_agent: Mozilla/5.0
                      created_at: '2026-10-20T09:00:01Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1901
          actor_id: 1002
          action: evaluation.updated
          entity_type: Evaluation
          entity_id: '1401'
          old_value: *id027
          new_value: *id028
          ip_address: 192.0.2.10
          user_agent: Mozilla/5.0
          created_at: '2026-10-20T09:00:01Z'
        message: تم تنفيذ العملية بنجاح
  /audit-logs/{id}:
    put:
      tags:
      - Audit
      operationId: updateAuditLog
      summary: Replace AuditLog
      x-roles: *id029
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1901
                      actor_id: 1002
                      action: evaluation.updated
                      entity_type: Evaluation
                      entity_id: '1401'
                      old_value: *id027
                      new_value: *id028
                      ip_address: 192.0.2.10
                      user_agent: Mozilla/5.0
                      created_at: '2026-10-20T09:00:01Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AuditLogUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id062
                  id: 1901
                  actor_id: 1002
                  action: evaluation.updated
                  entity_type: Evaluation
                  entity_id: '1401'
                  old_value: *id027
                  new_value: *id028
                  ip_address: 192.0.2.10
                  user_agent: Mozilla/5.0
                  created_at: '2026-10-20T09:00:01Z'
      x-response-example:
        data:
          id: 1901
          actor_id: 1002
          action: evaluation.updated
          entity_type: Evaluation
          entity_id: '1401'
          old_value: *id027
          new_value: *id028
          ip_address: 192.0.2.10
          user_agent: Mozilla/5.0
          created_at: '2026-10-20T09:00:01Z'
        message: تم تنفيذ العملية بنجاح
  /settings:
    get:
      tags:
      - Settings
      operationId: getSettings
      summary: List settings
      x-roles:
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                    - id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
                    meta:
                      current_page: 1
                      per_page: 20
                      total: 1
                      last_page: 1
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - $ref: '#/components/parameters/Page'
      - $ref: '#/components/parameters/PerPage'
      - $ref: '#/components/parameters/Filter'
      - $ref: '#/components/parameters/SortBy'
      - $ref: '#/components/parameters/SortDirection'
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    post:
      tags:
      - Settings
      operationId: createSetting
      summary: Create a setting
      x-roles:
      - admin
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '500':
          $ref: '#/components/responses/ServerError'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermSettingsCreateRequest'
            examples:
              default:
                summary: Example JSON
                value: &id035
                  id: 1
                  academic_term_id: 1
                  team_size: 5
                  registration_opens_at: '2026-09-10T08:00:00Z'
                  registration_closes_at: '2026-10-20T23:59:59Z'
                  team_formation_opens_at: '2026-09-15T08:00:00Z'
                  team_formation_closes_at: '2026-11-01T23:59:59Z'
                  created_at: '2026-09-01T08:00:00Z'
                  updated_at: '2026-10-08T10:00:00Z'
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
  /settings/{id}:
    get:
      tags:
      - Settings
      operationId: getSetting
      summary: Get a setting
      x-roles:
      - admin
      security:
      - sanctum: []
      responses:
        '200':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    put:
      tags:
      - Settings
      operationId: updateSetting
      summary: Replace a setting
      x-roles:
      - admin
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermSettingsUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id009
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
    patch:
      tags:
      - Settings
      operationId: patchSetting
      summary: Partially update a setting
      x-roles:
      - admin
      security:
      - sanctum: []
      responses:
        '201':
          description: Successful response
          headers:
            X-RateLimit-Limit:
              description: Maximum requests allowed in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 60
            X-RateLimit-Remaining:
              description: Requests remaining in the current rate-limit window.
              schema:
                type: integer
                format: int32
                example: 59
          content:
            application/json:
              schema:
                type: object
              examples:
                default:
                  summary: Example JSON
                  value:
                    data:
                      id: 1
                      academic_term_id: 1
                      team_size: 5
                      registration_opens_at: '2026-09-10T08:00:00Z'
                      registration_closes_at: '2026-10-20T23:59:59Z'
                      team_formation_opens_at: '2026-09-15T08:00:00Z'
                      team_formation_closes_at: '2026-11-01T23:59:59Z'
                      created_at: '2026-09-01T08:00:00Z'
                      updated_at: '2026-10-08T10:00:00Z'
        '422':
          $ref: '#/components/responses/ValidationError'
        '403':
          $ref: '#/components/responses/Forbidden'
        '404':
          $ref: '#/components/responses/NotFound'
        '500':
          $ref: '#/components/responses/ServerError'
      parameters:
      - name: id
        in: path
        required: true
        schema:
          type: integer
          format: int64
          example: 1001
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/AcademicTermSettingsUpdateRequest'
            examples:
              default:
                summary: Example JSON
                value: *id009
      x-response-example:
        data:
          id: 1
          academic_term_id: 1
          team_size: 5
          registration_opens_at: '2026-09-10T08:00:00Z'
          registration_closes_at: '2026-10-20T23:59:59Z'
          team_formation_opens_at: '2026-09-15T08:00:00Z'
          team_formation_closes_at: '2026-11-01T23:59:59Z'
          created_at: '2026-09-01T08:00:00Z'
          updated_at: '2026-10-08T10:00:00Z'
        message: تم تنفيذ العملية بنجاح
components:
  securitySchemes:
    sanctum:
      type: http
      scheme: bearer
      bearerFormat: Sanctum
  parameters:
    Page:
      name: page
      in: query
      required: false
      schema:
        type: integer
        format: int32
        minimum: 1
        example: 1
    PerPage:
      name: per_page
      in: query
      required: false
      schema:
        type: integer
        format: int32
        minimum: 1
        maximum: 100
        example: 20
    Filter:
      name: filter
      in: query
      required: false
      schema:
        type: string
        example: status:active
    SortBy:
      name: sort_by
      in: query
      required: false
      schema:
        type: string
        example: created_at
    SortDirection:
      name: sort_direction
      in: query
      required: false
      schema:
        type: string
        enum:
        - asc
        - desc
        example: desc
  responses:
    Unauthorized:
      description: Authentication required
      headers:
        X-RateLimit-Limit:
          description: Maximum requests allowed in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 60
        X-RateLimit-Remaining:
          description: Requests remaining in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 59
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
          example:
            error:
              code: UNAUTHORIZED
              message: المصادقة مطلوبة
              details: {}
    Forbidden:
      description: Action is not permitted
      headers:
        X-RateLimit-Limit:
          description: Maximum requests allowed in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 60
        X-RateLimit-Remaining:
          description: Requests remaining in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 59
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
          example:
            error:
              code: FORBIDDEN
              message: ليس لديك صلاحية لتنفيذ العملية
              details: {}
    NotFound:
      description: Resource not found
      headers:
        X-RateLimit-Limit:
          description: Maximum requests allowed in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 60
        X-RateLimit-Remaining:
          description: Requests remaining in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 59
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
          example:
            error:
              code: NOT_FOUND
              message: المورد المطلوب غير موجود
              details: {}
    ValidationError:
      description: Validation failed
      headers:
        X-RateLimit-Limit:
          description: Maximum requests allowed in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 60
        X-RateLimit-Remaining:
          description: Requests remaining in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 59
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
          example:
            error:
              code: VALIDATION_ERROR
              message: البيانات المدخلة غير صالحة
              details:
                field:
                - القيمة غير صالحة
    ServerError:
      description: Server error
      headers:
        X-RateLimit-Limit:
          description: Maximum requests allowed in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 60
        X-RateLimit-Remaining:
          description: Requests remaining in the current rate-limit window.
          schema:
            type: integer
            format: int32
            example: 59
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
          example:
            error:
              code: SERVER_ERROR
              message: حدث خطأ داخلي في الخادم
              details: {}
  schemas:
    User:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        role_id:
          type: integer
          nullable: false
          example: 2
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        department_id:
          type: integer
          nullable: true
          example: 20
          format: int64
        university_id:
          type: string
          nullable: true
          example: '20261234'
        university_email:
          type: string
          nullable: false
          example: student@example.edu
          format: email
        name:
          type: string
          nullable: false
          example: أحمد محمود
        status:
          type: string
          nullable: false
          example: active
        email_verified_at:
          type: string
          nullable: true
          example: null
          format: date-time
        last_login_at:
          type: string
          nullable: true
          example: null
          format: date-time
        last_activity_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        deleted_at:
          type: string
          nullable: true
          example: null
          format: date-time
      example:
        id: 1001
        role_id: 2
        faculty_id: 10
        department_id: 20
        university_id: '20261234'
        university_email: student@example.edu
        name: أحمد محمود
        status: active
        email_verified_at: null
        last_login_at: null
        last_activity_at: null
        created_at: '2026-10-08T10:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
        deleted_at: null
    UserCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        role_id:
          type: integer
          nullable: false
          example: 2
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        department_id:
          type: integer
          nullable: true
          example: 20
          format: int64
        university_id:
          type: string
          nullable: true
          example: '20261234'
        university_email:
          type: string
          nullable: false
          example: student@example.edu
          format: email
        name:
          type: string
          nullable: false
          example: أحمد محمود
        status:
          type: string
          nullable: false
          example: active
        email_verified_at:
          type: string
          nullable: true
          example: null
          format: date-time
        last_login_at:
          type: string
          nullable: true
          example: null
          format: date-time
        last_activity_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        deleted_at:
          type: string
          nullable: true
          example: null
          format: date-time
      example: *id003
    UserUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        role_id:
          type: integer
          nullable: false
          example: 2
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        department_id:
          type: integer
          nullable: true
          example: 20
          format: int64
        university_id:
          type: string
          nullable: true
          example: '20261234'
        university_email:
          type: string
          nullable: false
          example: student@example.edu
          format: email
        name:
          type: string
          nullable: false
          example: أحمد محمود
        status:
          type: string
          nullable: false
          example: active
        email_verified_at:
          type: string
          nullable: true
          example: null
          format: date-time
        last_login_at:
          type: string
          nullable: true
          example: null
          format: date-time
        last_activity_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        deleted_at:
          type: string
          nullable: true
          example: null
          format: date-time
      example: *id004
    Faculty:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 10
          format: int64
        name:
          type: string
          nullable: false
          example: كلية الهندسة
        code:
          type: string
          nullable: false
          example: ENG
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 10
        name: كلية الهندسة
        code: ENG
        is_active: true
        created_at: '2026-10-08T10:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    FacultyCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 10
          format: int64
        name:
          type: string
          nullable: false
          example: كلية الهندسة
        code:
          type: string
          nullable: false
          example: ENG
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id030
    FacultyUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 10
          format: int64
        name:
          type: string
          nullable: false
          example: كلية الهندسة
        code:
          type: string
          nullable: false
          example: ENG
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id031
    Department:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 20
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        name:
          type: string
          nullable: false
          example: هندسة الحاسوب
        code:
          type: string
          nullable: false
          example: CEN
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 20
        faculty_id: 10
        name: هندسة الحاسوب
        code: CEN
        is_active: true
        created_at: '2026-10-08T10:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    DepartmentCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 20
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        name:
          type: string
          nullable: false
          example: هندسة الحاسوب
        code:
          type: string
          nullable: false
          example: CEN
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id032
    DepartmentUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 20
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        name:
          type: string
          nullable: false
          example: هندسة الحاسوب
        code:
          type: string
          nullable: false
          example: CEN
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id033
    AcademicTerm:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1
          format: int64
        name:
          type: string
          nullable: false
          example: الفصل الأول 2026/2027
        starts_at:
          type: string
          nullable: false
          example: '2026-09-01T00:00:00Z'
          format: date-time
        ends_at:
          type: string
          nullable: false
          example: '2027-01-31T23:59:59Z'
          format: date-time
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-08-20T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 1
        name: الفصل الأول 2026/2027
        starts_at: '2026-09-01T00:00:00Z'
        ends_at: '2027-01-31T23:59:59Z'
        is_active: true
        created_at: '2026-08-20T10:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    AcademicTermCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1
          format: int64
        name:
          type: string
          nullable: false
          example: الفصل الأول 2026/2027
        starts_at:
          type: string
          nullable: false
          example: '2026-09-01T00:00:00Z'
          format: date-time
        ends_at:
          type: string
          nullable: false
          example: '2027-01-31T23:59:59Z'
          format: date-time
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-08-20T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id034
    AcademicTermUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1
          format: int64
        name:
          type: string
          nullable: false
          example: الفصل الأول 2026/2027
        starts_at:
          type: string
          nullable: false
          example: '2026-09-01T00:00:00Z'
          format: date-time
        ends_at:
          type: string
          nullable: false
          example: '2027-01-31T23:59:59Z'
          format: date-time
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-08-20T10:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id008
    AcademicTermSettings:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        team_size:
          type: integer
          nullable: false
          example: 5
          format: int32
        registration_opens_at:
          type: string
          nullable: true
          example: '2026-09-10T08:00:00Z'
          format: date-time
        registration_closes_at:
          type: string
          nullable: true
          example: '2026-10-20T23:59:59Z'
          format: date-time
        team_formation_opens_at:
          type: string
          nullable: true
          example: '2026-09-15T08:00:00Z'
          format: date-time
        team_formation_closes_at:
          type: string
          nullable: true
          example: '2026-11-01T23:59:59Z'
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 1
        academic_term_id: 1
        team_size: 5
        registration_opens_at: '2026-09-10T08:00:00Z'
        registration_closes_at: '2026-10-20T23:59:59Z'
        team_formation_opens_at: '2026-09-15T08:00:00Z'
        team_formation_closes_at: '2026-11-01T23:59:59Z'
        created_at: '2026-09-01T08:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    AcademicTermSettingsCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        team_size:
          type: integer
          nullable: false
          example: 5
          format: int32
        registration_opens_at:
          type: string
          nullable: true
          example: '2026-09-10T08:00:00Z'
          format: date-time
        registration_closes_at:
          type: string
          nullable: true
          example: '2026-10-20T23:59:59Z'
          format: date-time
        team_formation_opens_at:
          type: string
          nullable: true
          example: '2026-09-15T08:00:00Z'
          format: date-time
        team_formation_closes_at:
          type: string
          nullable: true
          example: '2026-11-01T23:59:59Z'
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id035
    AcademicTermSettingsUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        team_size:
          type: integer
          nullable: false
          example: 5
          format: int32
        registration_opens_at:
          type: string
          nullable: true
          example: '2026-09-10T08:00:00Z'
          format: date-time
        registration_closes_at:
          type: string
          nullable: true
          example: '2026-10-20T23:59:59Z'
          format: date-time
        team_formation_opens_at:
          type: string
          nullable: true
          example: '2026-09-15T08:00:00Z'
          format: date-time
        team_formation_closes_at:
          type: string
          nullable: true
          example: '2026-11-01T23:59:59Z'
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id009
    SupervisorProfile:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 50
          format: int64
        user_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        capacity:
          type: integer
          nullable: false
          example: 10
          format: int32
        bio:
          type: string
          nullable: true
          example: Software Engineering and Web Development
        is_accepting_registrations:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 50
        user_id: 1002
        capacity: 10
        bio: Software Engineering and Web Development
        is_accepting_registrations: true
        created_at: '2026-09-01T08:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    SupervisorProfileCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 50
          format: int64
        user_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        capacity:
          type: integer
          nullable: false
          example: 10
          format: int32
        bio:
          type: string
          nullable: true
          example: Software Engineering and Web Development
        is_accepting_registrations:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id036
    SupervisorProfileUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 50
          format: int64
        user_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        capacity:
          type: integer
          nullable: false
          example: 10
          format: int32
        bio:
          type: string
          nullable: true
          example: Software Engineering and Web Development
        is_accepting_registrations:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id011
    Tag:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 7
          format: int64
        name:
          type: string
          nullable: false
          example: Web Development
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 7
        name: Web Development
        created_at: '2026-09-01T08:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    TagCreateRequest:
      type: object
      properties:
        name:
          type: string
          nullable: false
          example: Web Development
      example: *id037
    TagUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 7
          format: int64
        name:
          type: string
          nullable: false
          example: Web Development
        created_at:
          type: string
          nullable: false
          example: '2026-09-01T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 7
        name: Web Development
        created_at: '2026-09-01T08:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    SupervisorRegistration:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 301
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        status:
          type: string
          nullable: false
          example: active
        registered_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
        cancelled_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
      example:
        id: 301
        student_id: 1001
        supervisor_id: 1002
        academic_term_id: 1
        status: active
        registered_at: '2026-10-08T10:15:00Z'
        cancelled_at: null
        created_at: '2026-10-08T10:15:00Z'
        updated_at: '2026-10-08T10:15:00Z'
    SupervisorRegistrationCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 301
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        status:
          type: string
          nullable: false
          example: active
        registered_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
        cancelled_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
      example: *id038
    SupervisorRegistrationUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 301
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        status:
          type: string
          nullable: false
          example: active
        registered_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
        cancelled_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:15:00Z'
          format: date-time
      example: *id039
    WaitlistEntry:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 401
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        reason:
          type: string
          nullable: false
          example: no_team
        status:
          type: string
          nullable: false
          example: pending
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:20:00Z'
          format: date-time
        resolved_at:
          type: string
          nullable: true
          example: null
          format: date-time
        resolved_by:
          type: integer
          nullable: true
          example: null
          format: int64
      example:
        id: 401
        student_id: 1001
        supervisor_id: 1002
        academic_term_id: 1
        reason: no_team
        status: pending
        created_at: '2026-10-08T10:20:00Z'
        resolved_at: null
        resolved_by: null
    WaitlistEntryCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 401
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        reason:
          type: string
          nullable: false
          example: no_team
        status:
          type: string
          nullable: false
          example: pending
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:20:00Z'
          format: date-time
        resolved_at:
          type: string
          nullable: true
          example: null
          format: date-time
        resolved_by:
          type: integer
          nullable: true
          example: null
          format: int64
      example:
        id: 401
        student_id: 1001
        supervisor_id: 1002
        academic_term_id: 1
        reason: no_team
        status: pending
        created_at: '2026-10-08T10:20:00Z'
        resolved_at: null
        resolved_by: null
    WaitlistEntryUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 401
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        reason:
          type: string
          nullable: false
          example: no_team
        status:
          type: string
          nullable: false
          example: pending
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:20:00Z'
          format: date-time
        resolved_at:
          type: string
          nullable: true
          example: null
          format: date-time
        resolved_by:
          type: integer
          nullable: true
          example: null
          format: int64
      example:
        id: 401
        student_id: 1001
        supervisor_id: 1002
        academic_term_id: 1
        reason: no_team
        status: pending
        created_at: '2026-10-08T10:20:00Z'
        resolved_at: null
        resolved_by: null
    Team:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 501
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        leader_id:
          type: integer
          nullable: true
          example: 1001
          format: int64
        name:
          type: string
          nullable: true
          example: Phoenix
        team_size_limit:
          type: integer
          nullable: false
          example: 5
          format: int32
        status:
          type: string
          nullable: false
          example: forming
        locked_at:
          type: string
          nullable: true
          example: null
          format: date-time
        closed_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:30:00Z'
          format: date-time
      example:
        id: 501
        academic_term_id: 1
        supervisor_id: 1002
        leader_id: 1001
        name: Phoenix
        team_size_limit: 5
        status: forming
        locked_at: null
        closed_at: null
        created_at: '2026-10-08T10:30:00Z'
        updated_at: '2026-10-08T10:30:00Z'
    TeamCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 501
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        leader_id:
          type: integer
          nullable: true
          example: 1001
          format: int64
        name:
          type: string
          nullable: true
          example: Phoenix
        team_size_limit:
          type: integer
          nullable: false
          example: 5
          format: int32
        status:
          type: string
          nullable: false
          example: forming
        locked_at:
          type: string
          nullable: true
          example: null
          format: date-time
        closed_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:30:00Z'
          format: date-time
      example: *id040
    TeamUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 501
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        leader_id:
          type: integer
          nullable: true
          example: 1001
          format: int64
        name:
          type: string
          nullable: true
          example: Phoenix
        team_size_limit:
          type: integer
          nullable: false
          example: 5
          format: int32
        status:
          type: string
          nullable: false
          example: forming
        locked_at:
          type: string
          nullable: true
          example: null
          format: date-time
        closed_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:30:00Z'
          format: date-time
      example: *id041
    TeamMember:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 601
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        joined_at:
          type: string
          nullable: false
          example: '2026-10-08T10:31:00Z'
          format: date-time
        left_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:31:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:31:00Z'
          format: date-time
      example:
        id: 601
        team_id: 501
        student_id: 1001
        joined_at: '2026-10-08T10:31:00Z'
        left_at: null
        created_at: '2026-10-08T10:31:00Z'
        updated_at: '2026-10-08T10:31:00Z'
    TeamMemberCreateRequest:
      type: object
      properties:
        student_id:
          type: integer
          nullable: false
          example: 1003
          format: int64
      example: *id042
    TeamMemberUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 601
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        student_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        joined_at:
          type: string
          nullable: false
          example: '2026-10-08T10:31:00Z'
          format: date-time
        left_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:31:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:31:00Z'
          format: date-time
      example:
        id: 601
        team_id: 501
        student_id: 1001
        joined_at: '2026-10-08T10:31:00Z'
        left_at: null
        created_at: '2026-10-08T10:31:00Z'
        updated_at: '2026-10-08T10:31:00Z'
    TeamInvitation:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 701
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        invited_student_id:
          type: integer
          nullable: false
          example: 1003
          format: int64
        invited_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        status:
          type: string
          nullable: false
          example: pending
        responded_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:35:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:35:00Z'
          format: date-time
      example:
        id: 701
        team_id: 501
        invited_student_id: 1003
        invited_by: 1001
        status: pending
        responded_at: null
        created_at: '2026-10-08T10:35:00Z'
        updated_at: '2026-10-08T10:35:00Z'
    TeamInvitationCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 701
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        invited_student_id:
          type: integer
          nullable: false
          example: 1003
          format: int64
        invited_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        status:
          type: string
          nullable: false
          example: pending
        responded_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:35:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:35:00Z'
          format: date-time
      example: *id043
    TeamInvitationUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 701
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        invited_student_id:
          type: integer
          nullable: false
          example: 1003
          format: int64
        invited_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        status:
          type: string
          nullable: false
          example: pending
        responded_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T10:35:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:35:00Z'
          format: date-time
      example: *id044
    StageTemplate:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 801
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        department_id:
          type: integer
          nullable: true
          example: 20
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        name:
          type: string
          nullable: false
          example: Graduation Project Template
        evaluation_type:
          type: string
          nullable: false
          example: numeric
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-09-02T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 801
        faculty_id: 10
        department_id: 20
        academic_term_id: 1
        name: Graduation Project Template
        evaluation_type: numeric
        is_active: true
        created_at: '2026-09-02T08:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    StageTemplateCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 801
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        department_id:
          type: integer
          nullable: true
          example: 20
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        name:
          type: string
          nullable: false
          example: Graduation Project Template
        evaluation_type:
          type: string
          nullable: false
          example: numeric
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-09-02T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id045
    StageTemplateUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 801
          format: int64
        faculty_id:
          type: integer
          nullable: false
          example: 10
          format: int64
        department_id:
          type: integer
          nullable: true
          example: 20
          format: int64
        academic_term_id:
          type: integer
          nullable: false
          example: 1
          format: int64
        name:
          type: string
          nullable: false
          example: Graduation Project Template
        evaluation_type:
          type: string
          nullable: false
          example: numeric
        is_active:
          type: boolean
          nullable: false
          example: true
        created_at:
          type: string
          nullable: false
          example: '2026-09-02T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id046
    Stage:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 901
          format: int64
        stage_template_id:
          type: integer
          nullable: false
          example: 801
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        name:
          type: string
          nullable: false
          example: Project Proposal
        description:
          type: string
          nullable: true
          example: Initial project proposal
        due_at:
          type: string
          nullable: false
          example: '2026-10-20T23:59:59Z'
          format: date-time
        weight:
          type: number
          nullable: true
          example: 20.0
          format: double
        evaluation_type:
          type: string
          nullable: false
          example: numeric
        is_locked:
          type: boolean
          nullable: false
          example: false
        locked_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-09-05T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example:
        id: 901
        stage_template_id: 801
        team_id: 501
        name: Project Proposal
        description: Initial project proposal
        due_at: '2026-10-20T23:59:59Z'
        weight: 20.0
        evaluation_type: numeric
        is_locked: false
        locked_at: null
        created_at: '2026-09-05T08:00:00Z'
        updated_at: '2026-10-08T10:00:00Z'
    StageCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 901
          format: int64
        stage_template_id:
          type: integer
          nullable: false
          example: 801
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        name:
          type: string
          nullable: false
          example: Project Proposal
        description:
          type: string
          nullable: true
          example: Initial project proposal
        due_at:
          type: string
          nullable: false
          example: '2026-10-20T23:59:59Z'
          format: date-time
        weight:
          type: number
          nullable: true
          example: 20.0
          format: double
        evaluation_type:
          type: string
          nullable: false
          example: numeric
        is_locked:
          type: boolean
          nullable: false
          example: false
        locked_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-09-05T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id047
    StageUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 901
          format: int64
        stage_template_id:
          type: integer
          nullable: false
          example: 801
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        name:
          type: string
          nullable: false
          example: Project Proposal
        description:
          type: string
          nullable: true
          example: Initial project proposal
        due_at:
          type: string
          nullable: false
          example: '2026-10-20T23:59:59Z'
          format: date-time
        weight:
          type: number
          nullable: true
          example: 20.0
          format: double
        evaluation_type:
          type: string
          nullable: false
          example: numeric
        is_locked:
          type: boolean
          nullable: false
          example: false
        locked_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-09-05T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T10:00:00Z'
          format: date-time
      example: *id048
    StageDeadlineExtension:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        old_due_at:
          type: string
          nullable: false
          example: '2026-10-20T23:59:59Z'
          format: date-time
        new_due_at:
          type: string
          nullable: false
          example: '2026-10-25T23:59:59Z'
          format: date-time
        extended_by:
          type: integer
          nullable: false
          example: 2001
          format: int64
        reason:
          type: string
          nullable: true
          example: Approved academic extension
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T11:00:00Z'
          format: date-time
      example:
        id: 1001
        stage_id: 901
        old_due_at: '2026-10-20T23:59:59Z'
        new_due_at: '2026-10-25T23:59:59Z'
        extended_by: 2001
        reason: Approved academic extension
        created_at: '2026-10-08T11:00:00Z'
    StageDeadlineExtensionCreateRequest:
      type: object
      properties:
        new_due_at:
          type: string
          nullable: false
          example: '2026-10-25T23:59:59Z'
          format: date-time
        reason:
          type: string
          nullable: true
          example: Approved academic extension
      example: *id049
    StageDeadlineExtensionUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        old_due_at:
          type: string
          nullable: false
          example: '2026-10-20T23:59:59Z'
          format: date-time
        new_due_at:
          type: string
          nullable: false
          example: '2026-10-25T23:59:59Z'
          format: date-time
        extended_by:
          type: integer
          nullable: false
          example: 2001
          format: int64
        reason:
          type: string
          nullable: true
          example: Approved academic extension
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T11:00:00Z'
          format: date-time
      example:
        id: 1001
        stage_id: 901
        old_due_at: '2026-10-20T23:59:59Z'
        new_due_at: '2026-10-25T23:59:59Z'
        extended_by: 2001
        reason: Approved academic extension
        created_at: '2026-10-08T11:00:00Z'
    Submission:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        submitted_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        status:
          type: string
          nullable: false
          example: submitted
        submitted_at:
          type: string
          nullable: true
          example: '2026-10-18T18:00:00Z'
          format: date-time
        is_late:
          type: boolean
          nullable: false
          example: false
        text_content:
          type: string
          nullable: true
          example: Project proposal text
        external_url:
          type: string
          nullable: true
          example: null
          format: uri
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T11:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-18T18:00:00Z'
          format: date-time
      example:
        id: 1101
        stage_id: 901
        team_id: 501
        submitted_by: 1001
        status: submitted
        submitted_at: '2026-10-18T18:00:00Z'
        is_late: false
        text_content: Project proposal text
        external_url: null
        created_at: '2026-10-08T11:00:00Z'
        updated_at: '2026-10-18T18:00:00Z'
    SubmissionCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        submitted_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        status:
          type: string
          nullable: false
          example: submitted
        submitted_at:
          type: string
          nullable: true
          example: '2026-10-18T18:00:00Z'
          format: date-time
        is_late:
          type: boolean
          nullable: false
          example: false
        text_content:
          type: string
          nullable: true
          example: Project proposal text
        external_url:
          type: string
          nullable: true
          example: null
          format: uri
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T11:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-18T18:00:00Z'
          format: date-time
      example: *id050
    SubmissionUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        submitted_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        status:
          type: string
          nullable: false
          example: submitted
        submitted_at:
          type: string
          nullable: true
          example: '2026-10-18T18:00:00Z'
          format: date-time
        is_late:
          type: boolean
          nullable: false
          example: false
        text_content:
          type: string
          nullable: true
          example: Project proposal text
        external_url:
          type: string
          nullable: true
          example: null
          format: uri
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T11:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-18T18:00:00Z'
          format: date-time
      example: *id018
    SubmissionVersion:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1201
          format: int64
        submission_id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        version_number:
          type: integer
          nullable: false
          example: 1
          format: int32
        kind:
          type: string
          nullable: false
          example: original
        storage_disk:
          type: string
          nullable: false
          example: s3
        storage_key:
          type: string
          nullable: false
          example: submissions/1101/1/report.pdf
        original_filename:
          type: string
          nullable: false
          example: report.pdf
        mime_type:
          type: string
          nullable: false
          example: application/pdf
        size_bytes:
          type: integer
          nullable: false
          example: 245760
          format: int64
        sha256:
          type: string
          nullable: true
          example: null
        created_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        created_at:
          type: string
          nullable: false
          example: '2026-10-18T18:00:00Z'
          format: date-time
        deleted_at:
          type: string
          nullable: true
          example: null
          format: date-time
      example:
        id: 1201
        submission_id: 1101
        version_number: 1
        kind: original
        storage_disk: s3
        storage_key: submissions/1101/1/report.pdf
        original_filename: report.pdf
        mime_type: application/pdf
        size_bytes: 245760
        sha256: null
        created_by: 1001
        created_at: '2026-10-18T18:00:00Z'
        deleted_at: null
    SubmissionVersionCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1201
          format: int64
        submission_id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        version_number:
          type: integer
          nullable: false
          example: 1
          format: int32
        kind:
          type: string
          nullable: false
          example: original
        storage_disk:
          type: string
          nullable: false
          example: s3
        storage_key:
          type: string
          nullable: false
          example: submissions/1101/1/report.pdf
        original_filename:
          type: string
          nullable: false
          example: report.pdf
        mime_type:
          type: string
          nullable: false
          example: application/pdf
        size_bytes:
          type: integer
          nullable: false
          example: 245760
          format: int64
        sha256:
          type: string
          nullable: true
          example: null
        created_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        created_at:
          type: string
          nullable: false
          example: '2026-10-18T18:00:00Z'
          format: date-time
        deleted_at:
          type: string
          nullable: true
          example: null
          format: date-time
      example: *id051
    SubmissionVersionUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1201
          format: int64
        submission_id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        version_number:
          type: integer
          nullable: false
          example: 1
          format: int32
        kind:
          type: string
          nullable: false
          example: original
        storage_disk:
          type: string
          nullable: false
          example: s3
        storage_key:
          type: string
          nullable: false
          example: submissions/1101/1/report.pdf
        original_filename:
          type: string
          nullable: false
          example: report.pdf
        mime_type:
          type: string
          nullable: false
          example: application/pdf
        size_bytes:
          type: integer
          nullable: false
          example: 245760
          format: int64
        sha256:
          type: string
          nullable: true
          example: null
        created_by:
          type: integer
          nullable: false
          example: 1001
          format: int64
        created_at:
          type: string
          nullable: false
          example: '2026-10-18T18:00:00Z'
          format: date-time
        deleted_at:
          type: string
          nullable: true
          example: null
          format: date-time
      example:
        id: 1201
        submission_id: 1101
        version_number: 1
        kind: original
        storage_disk: s3
        storage_key: submissions/1101/1/report.pdf
        original_filename: report.pdf
        mime_type: application/pdf
        size_bytes: 245760
        sha256: null
        created_by: 1001
        created_at: '2026-10-18T18:00:00Z'
        deleted_at: null
    SubmissionRevisionRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1301
          format: int64
        submission_id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        requested_by:
          type: integer
          nullable: false
          example: 1002
          format: int64
        notes:
          type: string
          nullable: false
          example: Please revise the methodology section.
        status:
          type: string
          nullable: false
          example: open
        resolved_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-19T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-19T08:00:00Z'
          format: date-time
      example:
        id: 1301
        submission_id: 1101
        requested_by: 1002
        notes: Please revise the methodology section.
        status: open
        resolved_at: null
        created_at: '2026-10-19T08:00:00Z'
        updated_at: '2026-10-19T08:00:00Z'
    SubmissionRevisionRequestCreateRequest:
      type: object
      properties:
        notes:
          type: string
          nullable: false
          example: Please revise the methodology section.
      example: *id052
    SubmissionRevisionRequestUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1301
          format: int64
        submission_id:
          type: integer
          nullable: false
          example: 1101
          format: int64
        requested_by:
          type: integer
          nullable: false
          example: 1002
          format: int64
        notes:
          type: string
          nullable: false
          example: Please revise the methodology section.
        status:
          type: string
          nullable: false
          example: open
        resolved_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-19T08:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-19T08:00:00Z'
          format: date-time
      example:
        id: 1301
        submission_id: 1101
        requested_by: 1002
        notes: Please revise the methodology section.
        status: open
        resolved_at: null
        created_at: '2026-10-19T08:00:00Z'
        updated_at: '2026-10-19T08:00:00Z'
    Evaluation:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1401
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        evaluator_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        status:
          type: string
          nullable: false
          example: approved
        score_numeric:
          type: number
          nullable: true
          example: 87.5
          format: double
        pass_fail:
          type: boolean
          nullable: true
          example: null
        comments:
          type: string
          nullable: true
          example: Strong proposal and clear methodology.
        approved_at:
          type: string
          nullable: true
          example: '2026-10-20T09:00:00Z'
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-20T08:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-20T09:00:00Z'
          format: date-time
      example:
        id: 1401
        stage_id: 901
        team_id: 501
        evaluator_id: 1002
        status: approved
        score_numeric: 87.5
        pass_fail: null
        comments: Strong proposal and clear methodology.
        approved_at: '2026-10-20T09:00:00Z'
        created_at: '2026-10-20T08:30:00Z'
        updated_at: '2026-10-20T09:00:00Z'
    EvaluationCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1401
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        evaluator_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        status:
          type: string
          nullable: false
          example: approved
        score_numeric:
          type: number
          nullable: true
          example: 87.5
          format: double
        pass_fail:
          type: boolean
          nullable: true
          example: null
        comments:
          type: string
          nullable: true
          example: Strong proposal and clear methodology.
        approved_at:
          type: string
          nullable: true
          example: '2026-10-20T09:00:00Z'
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-20T08:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-20T09:00:00Z'
          format: date-time
      example: *id053
    EvaluationUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1401
          format: int64
        stage_id:
          type: integer
          nullable: false
          example: 901
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        evaluator_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        status:
          type: string
          nullable: false
          example: approved
        score_numeric:
          type: number
          nullable: true
          example: 87.5
          format: double
        pass_fail:
          type: boolean
          nullable: true
          example: null
        comments:
          type: string
          nullable: true
          example: Strong proposal and clear methodology.
        approved_at:
          type: string
          nullable: true
          example: '2026-10-20T09:00:00Z'
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-20T08:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-20T09:00:00Z'
          format: date-time
      example: *id020
    Conversation:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1501
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        status:
          type: string
          nullable: false
          example: active
        archived_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:00:00Z'
          format: date-time
      example:
        id: 1501
        team_id: 501
        status: active
        archived_at: null
        created_at: '2026-10-08T12:00:00Z'
        updated_at: '2026-10-08T12:00:00Z'
    ConversationCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1501
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        status:
          type: string
          nullable: false
          example: active
        archived_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:00:00Z'
          format: date-time
      example: *id054
    ConversationUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1501
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        status:
          type: string
          nullable: false
          example: active
        archived_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:00:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:00:00Z'
          format: date-time
      example: *id055
    Message:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1601
          format: int64
        conversation_id:
          type: integer
          nullable: false
          example: 1501
          format: int64
        sender_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        body:
          type: string
          nullable: false
          example: اجتماع الفريق غداً الساعة العاشرة.
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:05:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:05:00Z'
          format: date-time
      example:
        id: 1601
        conversation_id: 1501
        sender_id: 1001
        body: اجتماع الفريق غداً الساعة العاشرة.
        created_at: '2026-10-08T12:05:00Z'
        updated_at: '2026-10-08T12:05:00Z'
    MessageCreateRequest:
      type: object
      properties:
        body:
          type: string
          nullable: false
          example: اجتماع الفريق غداً الساعة العاشرة.
      example: *id056
    MessageUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1601
          format: int64
        conversation_id:
          type: integer
          nullable: false
          example: 1501
          format: int64
        sender_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        body:
          type: string
          nullable: false
          example: اجتماع الفريق غداً الساعة العاشرة.
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:05:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:05:00Z'
          format: date-time
      example:
        id: 1601
        conversation_id: 1501
        sender_id: 1001
        body: اجتماع الفريق غداً الساعة العاشرة.
        created_at: '2026-10-08T12:05:00Z'
        updated_at: '2026-10-08T12:05:00Z'
    Meeting:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1701
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        title:
          type: string
          nullable: false
          example: Weekly project meeting
        starts_at:
          type: string
          nullable: false
          example: '2026-10-12T10:00:00Z'
          format: date-time
        ends_at:
          type: string
          nullable: false
          example: '2026-10-12T11:00:00Z'
          format: date-time
        meeting_url:
          type: string
          nullable: true
          example: https://meet.example.edu/phoenix
          format: uri
        status:
          type: string
          nullable: false
          example: scheduled
        cancelled_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:30:00Z'
          format: date-time
      example:
        id: 1701
        team_id: 501
        supervisor_id: 1002
        title: Weekly project meeting
        starts_at: '2026-10-12T10:00:00Z'
        ends_at: '2026-10-12T11:00:00Z'
        meeting_url: https://meet.example.edu/phoenix
        status: scheduled
        cancelled_at: null
        created_at: '2026-10-08T12:30:00Z'
        updated_at: '2026-10-08T12:30:00Z'
    MeetingCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1701
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        title:
          type: string
          nullable: false
          example: Weekly project meeting
        starts_at:
          type: string
          nullable: false
          example: '2026-10-12T10:00:00Z'
          format: date-time
        ends_at:
          type: string
          nullable: false
          example: '2026-10-12T11:00:00Z'
          format: date-time
        meeting_url:
          type: string
          nullable: true
          example: https://meet.example.edu/phoenix
          format: uri
        status:
          type: string
          nullable: false
          example: scheduled
        cancelled_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:30:00Z'
          format: date-time
      example: *id057
    MeetingUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1701
          format: int64
        team_id:
          type: integer
          nullable: false
          example: 501
          format: int64
        supervisor_id:
          type: integer
          nullable: false
          example: 1002
          format: int64
        title:
          type: string
          nullable: false
          example: Weekly project meeting
        starts_at:
          type: string
          nullable: false
          example: '2026-10-12T10:00:00Z'
          format: date-time
        ends_at:
          type: string
          nullable: false
          example: '2026-10-12T11:00:00Z'
          format: date-time
        meeting_url:
          type: string
          nullable: true
          example: https://meet.example.edu/phoenix
          format: uri
        status:
          type: string
          nullable: false
          example: scheduled
        cancelled_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-08T12:30:00Z'
          format: date-time
      example: *id023
    MeetingMinutes:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1801
          format: int64
        meeting_id:
          type: integer
          nullable: false
          example: 1701
          format: int64
        author_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        content:
          type: string
          nullable: false
          example: ناقش الفريق خطة العمل والمهام القادمة.
        supervisor_note:
          type: string
          nullable: true
          example: null
        created_at:
          type: string
          nullable: false
          example: '2026-10-12T11:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-12T11:30:00Z'
          format: date-time
      example:
        id: 1801
        meeting_id: 1701
        author_id: 1001
        content: ناقش الفريق خطة العمل والمهام القادمة.
        supervisor_note: null
        created_at: '2026-10-12T11:30:00Z'
        updated_at: '2026-10-12T11:30:00Z'
    MeetingMinutesCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1801
          format: int64
        meeting_id:
          type: integer
          nullable: false
          example: 1701
          format: int64
        author_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        content:
          type: string
          nullable: false
          example: ناقش الفريق خطة العمل والمهام القادمة.
        supervisor_note:
          type: string
          nullable: true
          example: null
        created_at:
          type: string
          nullable: false
          example: '2026-10-12T11:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-12T11:30:00Z'
          format: date-time
      example: *id058
    MeetingMinutesUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1801
          format: int64
        meeting_id:
          type: integer
          nullable: false
          example: 1701
          format: int64
        author_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        content:
          type: string
          nullable: false
          example: ناقش الفريق خطة العمل والمهام القادمة.
        supervisor_note:
          type: string
          nullable: true
          example: null
        created_at:
          type: string
          nullable: false
          example: '2026-10-12T11:30:00Z'
          format: date-time
        updated_at:
          type: string
          nullable: false
          example: '2026-10-12T11:30:00Z'
          format: date-time
      example: *id059
    Notification:
      type: object
      properties:
        id:
          type: string
          nullable: false
          example: 550e8400-e29b-41d4-a716-446655440000
          format: uuid
        user_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        translation_key:
          type: string
          nullable: false
          example: notifications.meeting.created
        variables:
          type: object
          nullable: false
          example: *id025
          additionalProperties:
            type: string
        read_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:35:00Z'
          format: date-time
      example:
        id: 550e8400-e29b-41d4-a716-446655440000
        user_id: 1001
        translation_key: notifications.meeting.created
        variables: *id025
        read_at: null
        created_at: '2026-10-08T12:35:00Z'
    NotificationCreateRequest:
      type: object
      properties:
        id:
          type: string
          nullable: false
          example: 550e8400-e29b-41d4-a716-446655440000
          format: uuid
        user_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        translation_key:
          type: string
          nullable: false
          example: notifications.meeting.created
        variables:
          type: object
          nullable: false
          example: *id025
          additionalProperties:
            type: string
        read_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:35:00Z'
          format: date-time
      example: *id060
    NotificationUpdateRequest:
      type: object
      properties:
        id:
          type: string
          nullable: false
          example: 550e8400-e29b-41d4-a716-446655440000
          format: uuid
        user_id:
          type: integer
          nullable: false
          example: 1001
          format: int64
        translation_key:
          type: string
          nullable: false
          example: notifications.meeting.created
        variables:
          type: object
          nullable: false
          example: *id025
          additionalProperties:
            type: string
        read_at:
          type: string
          nullable: true
          example: null
          format: date-time
        created_at:
          type: string
          nullable: false
          example: '2026-10-08T12:35:00Z'
          format: date-time
      example: *id061
    AuditLog:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1901
          format: int64
        actor_id:
          type: integer
          nullable: true
          example: 1002
          format: int64
        action:
          type: string
          nullable: false
          example: evaluation.updated
        entity_type:
          type: string
          nullable: false
          example: Evaluation
        entity_id:
          type: string
          nullable: false
          example: '1401'
        old_value:
          type: object
          nullable: true
          example: *id027
          additionalProperties:
            type: string
        new_value:
          type: object
          nullable: true
          example: *id028
          additionalProperties:
            type: string
        ip_address:
          type: string
          nullable: true
          example: 192.0.2.10
          format: ipv4
        user_agent:
          type: string
          nullable: true
          example: Mozilla/5.0
        created_at:
          type: string
          nullable: false
          example: '2026-10-20T09:00:01Z'
          format: date-time
      example:
        id: 1901
        actor_id: 1002
        action: evaluation.updated
        entity_type: Evaluation
        entity_id: '1401'
        old_value: *id027
        new_value: *id028
        ip_address: 192.0.2.10
        user_agent: Mozilla/5.0
        created_at: '2026-10-20T09:00:01Z'
    AuditLogCreateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1901
          format: int64
        actor_id:
          type: integer
          nullable: true
          example: 1002
          format: int64
        action:
          type: string
          nullable: false
          example: evaluation.updated
        entity_type:
          type: string
          nullable: false
          example: Evaluation
        entity_id:
          type: string
          nullable: false
          example: '1401'
        old_value:
          type: object
          nullable: true
          example: *id027
          additionalProperties:
            type: string
        new_value:
          type: object
          nullable: true
          example: *id028
          additionalProperties:
            type: string
        ip_address:
          type: string
          nullable: true
          example: 192.0.2.10
          format: ipv4
        user_agent:
          type: string
          nullable: true
          example: Mozilla/5.0
        created_at:
          type: string
          nullable: false
          example: '2026-10-20T09:00:01Z'
          format: date-time
      example:
        id: 1901
        actor_id: 1002
        action: evaluation.updated
        entity_type: Evaluation
        entity_id: '1401'
        old_value: *id027
        new_value: *id028
        ip_address: 192.0.2.10
        user_agent: Mozilla/5.0
        created_at: '2026-10-20T09:00:01Z'
    AuditLogUpdateRequest:
      type: object
      properties:
        id:
          type: integer
          nullable: false
          example: 1901
          format: int64
        actor_id:
          type: integer
          nullable: true
          example: 1002
          format: int64
        action:
          type: string
          nullable: false
          example: evaluation.updated
        entity_type:
          type: string
          nullable: false
          example: Evaluation
        entity_id:
          type: string
          nullable: false
          example: '1401'
        old_value:
          type: object
          nullable: true
          example: *id027
          additionalProperties:
            type: string
        new_value:
          type: object
          nullable: true
          example: *id028
          additionalProperties:
            type: string
        ip_address:
          type: string
          nullable: true
          example: 192.0.2.10
          format: ipv4
        user_agent:
          type: string
          nullable: true
          example: Mozilla/5.0
        created_at:
          type: string
          nullable: false
          example: '2026-10-20T09:00:01Z'
          format: date-time
      example: *id062
    Error:
      type: object
      properties:
        error:
          type: object
          nullable: false
          example:
            code: VALIDATION_ERROR
            message: البيانات المدخلة غير صالحة
            details: {}
          properties:
            code:
              type: string
              nullable: false
              example: VALIDATION_ERROR
            message:
              type: string
              nullable: false
              example: البيانات المدخلة غير صالحة
            details:
              type: object
              nullable: false
              example: {}
      example:
        error:
          code: VALIDATION_ERROR
          message: البيانات المدخلة غير صالحة
          details: {}
    PaginationMeta:
      type: object
      properties:
        current_page:
          type: integer
          format: int32
          nullable: false
          example: 1
        per_page:
          type: integer
          format: int32
          nullable: false
          example: 20
        total:
          type: integer
          format: int64
          nullable: false
          example: 45
        last_page:
          type: integer
          format: int32
          nullable: false
          example: 3
      example:
        current_page: 1
        per_page: 20
        total: 45
        last_page: 3
    ListResponse:
      type: object
      properties:
        data:
          type: array
          nullable: false
          items:
            type: object
          example: []
        meta:
          $ref: '#/components/schemas/PaginationMeta'
      example:
        data: []
        meta:
          current_page: 1
          per_page: 20
          total: 0
          last_page: 1
    ActionRequest:
      type: object
      properties: {}
      example: *id001
    LoginRequest:
      type: object
      properties:
        university_email:
          type: string
          nullable: false
          example: student@example.edu
          format: email
        password:
          type: string
          nullable: false
          example: StrongPassword123!
      example: *id063
    TeamTransferRequest:
      type: object
      properties:
        new_supervisor_id:
          type: integer
          nullable: false
          example: 1004
          format: int64
        reason:
          type: string
          nullable: false
          example: Approved supervisor transfer
      example: *id064
    TeamReplaceLeaderRequest:
      type: object
      properties:
        new_leader_id:
          type: integer
          nullable: false
          example: 1003
          format: int64
        reason:
          type: string
          nullable: false
          example: Current leader unavailable
      example:
        new_leader_id: 1003
        reason: Current leader unavailable
    MeetingMinutesCommentRequest:
      type: object
      properties:
        supervisor_note:
          type: string
          nullable: false
          example: تمت مراجعة المحضر.
      example: *id065
```

## 4.2 متطلبات مشتركة لعقد API

- عدد العمليات المعرفة في `paths` هو 115 endpoint.
- Tags محصورة في مجموعات الموارد: `Auth`, `Users`, `Faculties`,
  `Departments`, `AcademicTerms`, `Supervisors`, `Registrations`,
  `Teams`, `Invitations`, `Stages`, `Submissions`, `Evaluations`,
  `Conversations`, `Meetings`, `Minutes`, `Notifications`, `Reports`,
  `Exports`, `Audit`, `Settings`.
- `/auth/register` و`/auth/login` يستخدمان `security: []`.
- جميع المسارات الأخرى تستخدم `security: [{sanctum: []}]`.
- معاملات `Page`, `PerPage`, `Filter`, `SortBy`, `SortDirection` لا تظهر
  إلا في GET التي ترجع قوائم.
- كل POST وPUT وPATCH يحتوي `requestBody` باستخدام `application/json`
  ومرجع Schema.
- `x-roles` مصفوفة قيم دورية، وليست نصاً حراً.
- كل استجابة تحتوي على `X-RateLimit-Limit` و`X-RateLimit-Remaining` إما
  مباشرة أو من خلال Components/Responses.
- Error Format موحد داخل `error.code`, `error.message`, `error.details`.
- رفع الملفات يعتمد Signed URL إلى S3-compatible storage.
- الإشعارات تعتمد `translation_key` و`variables` ولا يرسل Backend نص
  الإشعار النهائي.

## 4.3 Components المطلوبة

- `Parameters`: `Page`, `PerPage`, `Filter`, `SortBy`, `SortDirection`.
- `Responses`: `Unauthorized`, `Forbidden`, `NotFound`,
  `ValidationError`, `ServerError`.
- `SecuritySchemes`: `sanctum` بنمط HTTP Bearer.
- لكل كيان من الكيانات المطلوبة يوجد `{Entity}`,
  `{Entity}CreateRequest`, `{Entity}UpdateRequest`.
- توجد Schemas إضافية للعمليات التي تحتاج Payload متخصصاً مثل تسجيل
  الدخول ونقل الفريق وتمديد الموعد.

## 4.4 نقاط تحتاج قراراً من المالك

- الإصدار 1.3 لا يحدد payload تفصيلياً لكل عملية؛ الحقول الموجودة في
  Schemas مشتقة من الكيانات والعمليات المذكورة في المتطلبات والمخطط، وأي
  حقل تشغيلي إضافي غير منصوص عليه يحتاج اعتماداً.
- الإصدار 1.3 لا يحدد سياسة refresh التفصيلية في Sanctum؛ عقد refresh
  الموجود هنا يمثل نقطة API محمية دون افتراض آلية تدوير token محددة.
- الإصدار 1.3 لا يحدد القيمة الزمنية الدقيقة لنافذة Rate Limit؛ لذلك لا
  يُعتبر الرقم الموجود في أمثلة Headers سياسة تشغيل نهائية.
- الإصدار 1.3 لا يحدد أداة Scramble أو Scribe كخيار نهائي وحيد لتوليد
  التوثيق.

------------------------------------------------------------------------

# الملف 5: User Stories + Acceptance Criteria

## US-001: إنشاء حساب جامعي

**القصة:** بصفتي طالب، أريد إنشاء حساب جامعي، حتى الانضمام إلى المنصة.

**المتطلب:** `FR-01/FR-04`

### Acceptance Criteria

- Given أن الرقم الجامعي موجود في القائمة المسبقة When يرسل الطالب
  بيانات التسجيل الصحيحة Then يُنشأ الحساب بحالة التحقق المطلوبة.
- Given أن الرقم غير موجود When يرسل التسجيل Then يُرفض أو يحول للمراجعة
  وفق FR-04أ.
- Given أن كلمة المرور لا تحقق السياسة When يرسل التسجيل Then تظهر أخطاء
  التحقق.

## US-002: تسجيل الدخول بكلمة المرور

**القصة:** بصفتي طالب، أريد تسجيل الدخول بكلمة المرور، حتى الوصول إلى
حسابه.

**المتطلب:** `FR-04ج`

### Acceptance Criteria

- Given حساب فعال When يرسل كلمة المرور الصحيحة Then يدخل النظام.
- Given كلمة مرور خاطئة When يحاول الدخول Then يطبق Rate Limiting.

## US-003: استعراض المشرفين ووسومهم والسعة المتبقية

**القصة:** بصفتي طالب، أريد استعراض المشرفين ووسومهم والسعة المتبقية،
حتى اختيار مشرف مناسب.

**المتطلب:** `FR-06`

### Acceptance Criteria

- Given فترة التسجيل مفتوحة When يفتح قائمة المشرفين Then يرى المجالات
  والسعة المتبقية.
- When يفلتر بوسم Then تظهر النتائج المطابقة.

## US-004: التسجيل لدى مشرف

**القصة:** بصفتي طالب، أريد التسجيل لدى مشرف، حتى حجز مكان أكاديمي.

**المتطلب:** `FR-08/FR-09/FR-10`

### Acceptance Criteria

- Given سعة متاحة وفترة التسجيل مفتوحة When يسجل Then يصبح له تسجيل واحد
  فعال.
- Given تسجيل فعال لدى مشرف When يحاول التسجيل لدى آخر Then يرفض الطلب.
- Given السعة ممتلئة When يسجل Then يحصل على رسالة المقاعد اكتملت.

## US-005: رؤية مشرفين بدلاء

**القصة:** بصفتي طالب، أريد رؤية مشرفين بدلاء، حتى اختيار بديل عند
الامتلاء.

**المتطلب:** `FR-10ب`

### Acceptance Criteria

- Given أن المشرف ممتلئ When يطلب البدائل Then يرى مشرفين بوسوم مشتركة
  وسعة متاحة.

## US-006: التقدم للقيادة

**القصة:** بصفتي طالب، أريد التقدم للقيادة، حتى بدء تشكيل فريق.

**المتطلب:** `FR-11`

### Acceptance Criteria

- Given أنه مسجل لدى مشرف When يتقدم للقيادة Then يعالج الطلب داخل
  Transaction وفق FCFS.
- Given قائد قائم When يتقدم طالب آخر Then لا يصبح قائداً ثانياً.

## US-007: إرسال دعوة لطالب من نفس المشرف

**القصة:** بصفتي قائد فريق، أريد إرسال دعوة لطالب من نفس المشرف، حتى
تشكيل الفريق.

**المتطلب:** `FR-12`

### Acceptance Criteria

- Given القائد والفرد لدى المشرف نفسه When يرسل دعوة Then تنشأ دعوة.
- Given الطالب لدى مشرف آخر When يحاول القائد دعوته Then ترفض العملية.

## US-008: قبول دعوة فريق

**القصة:** بصفتي طالب، أريد قبول دعوة فريق، حتى الانضمام للفريق.

**المتطلب:** `FR-13`

### Acceptance Criteria

- Given دعوة صالحة When يقبلها Then يضاف للفريق إذا لم يتجاوز الحجم.
- Given الفريق ممتلئ When يقبل Then ترفض العملية.

## US-009: رفض دعوة فريق

**القصة:** بصفتي طالب، أريد رفض دعوة فريق، حتى عدم الانضمام للفريق.

**المتطلب:** `FR-13`

### Acceptance Criteria

- Given دعوة صالحة When يرفضها Then تصبح الدعوة مرفوضة ولا يضاف للفريق.

## US-010: رؤية أعضاء الفريق

**القصة:** بصفتي قائد فريق، أريد رؤية أعضاء الفريق، حتى إدارة التشكيل.

**المتطلب:** `FR-14`

### Acceptance Criteria

- Given فريق مفتوح When يعرض الفريق Then يرى العدد والحجم المستهدف
  والأعضاء.

## US-011: إكمال النصاب

**القصة:** بصفتي قائد فريق، أريد إكمال النصاب، حتى إغلاق التشكيل
تلقائياً.

**المتطلب:** `FR-16`

### Acceptance Criteria

- Given الفريق وصل للحجم المحدد When يضاف العضو الأخير Then يقفل الفريق
  تلقائياً.
- Given الفريق مقفل When يحاول تغيير التكوين Then تمنع العملية.

## US-012: طلب قفل فريق ناقص

**القصة:** بصفتي مشرف، أريد طلب قفل فريق ناقص، حتى رفع حالة الفريق
للمنسق.

**المتطلب:** `FR-16أ`

### Acceptance Criteria

- Given الفريق لم يكتمل When يطلب المشرف القفل الناقص Then ينشأ طلب
  يحتاج موافقة المنسق.

## US-013: الموافقة على قفل فريق ناقص

**القصة:** بصفتي منسق، أريد الموافقة على قفل فريق ناقص، حتى حسم الفريق
الناقص.

**المتطلب:** `BR-11`

### Acceptance Criteria

- Given طلب قفل ناقص When يوافق Then يقفل الفريق بالحجم الأقل ويسجل
  القرار.
- Given يرفض Then يبقى الطلاب معلّقين بلا فريق.

## US-014: توزيع طالب غير منضم يدوياً

**القصة:** بصفتي منسق، أريد توزيع طالب غير منضم يدوياً، حتى معالجة
الحالات المعلقة.

**المتطلب:** `FR-15`

### Acceptance Criteria

- Given طالب غير منضم When يوزعه المنسق Then يضاف يدوياً دون تجاوز حجم
  الفريق.
- Then يسجل التوزيع في audit log.

## US-015: رؤية حالة بلا فريق

**القصة:** بصفتي طالب، أريد رؤية حالة بلا فريق، حتى معرفة أن حالته تحتاج
معالجة.

**المتطلب:** `FR-15د/BR-11`

### Acceptance Criteria

- Given لم ينضم لفريق When يعرض حالته Then تظهر حالة معلّق — بلا فريق.

## US-016: رؤية الطلاب المعلقين

**القصة:** بصفتي منسق، أريد رؤية الطلاب المعلقين، حتى متابعة الحالات
الحرجة.

**المتطلب:** `BR-11`

### Acceptance Criteria

- Given طلاب بلا فريق When يفتح التقرير Then تظهر كحالة حرجة.
- Then تصله تنبيهات متكررة يومياً.

## US-017: فك قفل فريق

**القصة:** بصفتي منسق، أريد فك قفل فريق، حتى إجراء استثنائي.

**المتطلب:** `FR-17أ`

### Acceptance Criteria

- Given فريق مقفل When يفك المنسق القفل Then تصبح حالة الفريق مفتوحة وفق
  العملية الاستثنائية.
- Then يسجل الحدث.

## US-018: نقل طالب أو فريق بين المشرفين

**القصة:** بصفتي منسق، أريد نقل طالب أو فريق بين المشرفين، حتى معالجة
الاستثناءات.

**المتطلب:** `FR-17`

### Acceptance Criteria

- Given النقل مسموح When ينفذه المنسق Then ينتقل الكيان ويحفظ تاريخه.
- Given السعة لا تسمح Then ترفض العملية.

## US-019: قفل كل فرق مشرف دفعة واحدة

**القصة:** بصفتي منسق، أريد قفل كل فرق مشرف دفعة واحدة، حتى إغلاق دورة
التشكيل.

**المتطلب:** `FR-17ج`

### Acceptance Criteria

- Given فرق المشرف مؤهلة When ينفذ القفل الجماعي Then تطبق العملية على
  الفرق المؤهلة ويسجل التنفيذ.

## US-020: تحديد فترة تغيير المشرف بعد القفل

**القصة:** بصفتي منسق، أريد تحديد فترة تغيير المشرف بعد القفل، حتى ضبط
الاستثناءات الزمنية.

**المتطلب:** `FR-17د`

### Acceptance Criteria

- Given فترة التغيير محددة When يقع التغيير داخلها Then يسمح به.
- بعد انتهاء الفترة Then يمنع إلا بقرار استثنائي.

## US-021: رفع تسليم في مرحلة

**القصة:** بصفتي طالب، أريد رفع تسليم في مرحلة، حتى تسليم المخرج.

**المتطلب:** `FR-19/FR-20`

### Acceptance Criteria

- Given المرحلة مفتوحة When يرفع ملفاً مسموحاً Then يحفظ التسليم مع
  timestamp.
- Given الموعد انتهى When يرفع Then يقبل ويعلّم متأخراً دون خصم تلقائي.

## US-022: رفع رابط خارجي كتسليم

**القصة:** بصفتي طالب، أريد رفع رابط خارجي كتسليم، حتى تسليم مخرج مستضاف
خارجياً.

**المتطلب:** `FR-19`

### Acceptance Criteria

- Given الرابط من النوع المسموح When يرسله Then يحفظ الرابط.

## US-023: رفع نسخة جديدة من التسليم

**القصة:** بصفتي طالب، أريد رفع نسخة جديدة من التسليم، حتى تصحيح التسليم
مع حد النسخ.

**المتطلب:** `FR-22`

### Acceptance Criteria

- Given توجد نسخة سابقة When يرفع نسخة جديدة Then تحتفظ المنصة بالأصلية
  والأخيرة فقط وفق السياسة.
- Then يرسل حذف النسخة القديمة إلى Queue.

## US-024: طلب تعديل تسليم

**القصة:** بصفتي مشرف، أريد طلب تعديل تسليم، حتى طلب تحسين المخرج.

**المتطلب:** `FR-23`

### Acceptance Criteria

- Given تسليم موجود When يطلب المشرف تعديله Then يجب إدخال ملاحظة
  إلزامية.
- Then يصل إشعار للفريق.

## US-025: رؤية نسخ التسليم

**القصة:** بصفتي طالب، أريد رؤية نسخ التسليم، حتى متابعة تاريخ النسخ
المتاح.

**المتطلب:** `FR-23أ`

### Acceptance Criteria

- Given له صلاحية رؤية النسخ When يفتح التسليم Then يرى النسخ المتاحة.

## US-026: تقييم مرحلة Pass/Fail

**القصة:** بصفتي مشرف، أريد تقييم مرحلة Pass/Fail، حتى تقييم مشروع من
النوع الأول.

**المتطلب:** `FR-25`

### Acceptance Criteria

- Given المرحلة من نوع Pass/Fail When يقيم Then يحفظ Pass أو Fail مع
  ملاحظات.

## US-027: تقييم مرحلة بدرجة 0–100

**القصة:** بصفتي مشرف، أريد تقييم مرحلة بدرجة 0–100، حتى تقييم مشروع من
النوع الرقمي.

**المتطلب:** `FR-25`

### Acceptance Criteria

- Given المرحلة رقمية When يدخل درجة Then تقبل قيمة ضمن 0–100.

## US-028: رؤية التقييم بعد اعتماده

**القصة:** بصفتي فريق، أريد رؤية التقييم بعد اعتماده، حتى معرفة النتيجة
والملاحظات.

**المتطلب:** `FR-26`

### Acceptance Criteria

- Given التقييم معتمد When يفتح الفريق المرحلة Then يرى الدرجة
  والملاحظات.

## US-029: إرسال رسالة لقناة الفريق

**القصة:** بصفتي مشرف، أريد إرسال رسالة لقناة الفريق، حتى التواصل مع
الفريق.

**المتطلب:** `FR-27`

### Acceptance Criteria

- Given المحادثة الخاصة بالفريق When يرسل رسالة Then تصل للأعضاء
  والمشرف.
- Given المنسق/admin Then لا يريان محتوى الرسالة.

## US-030: قراءة رسائل الفريق

**القصة:** بصفتي طالب، أريد قراءة رسائل الفريق، حتى متابعة التواصل.

**المتطلب:** `FR-27`

### Acceptance Criteria

- Given عضو في الفريق When يفتح القناة Then يرى الرسائل.

## US-031: جدولة اجتماع

**القصة:** بصفتي مشرف، أريد جدولة اجتماع، حتى تنظيم لقاء.

**المتطلب:** `FR-28`

### Acceptance Criteria

- Given المشرف هو المنظم When يحدد الموعد Then ينشأ الاجتماع دون موافقة
  إضافية.

## US-032: تعديل اجتماع

**القصة:** بصفتي مشرف، أريد تعديل اجتماع، حتى تحديث الموعد.

**المتطلب:** `FR-28ب`

### Acceptance Criteria

- Given اجتماع قائم When يعدله Then يحدث الموعد ويشعر الفريق فورياً.

## US-033: إلغاء اجتماع

**القصة:** بصفتي مشرف، أريد إلغاء اجتماع، حتى منع اجتماع لم يعد مناسباً.

**المتطلب:** `FR-28ب`

### Acceptance Criteria

- Given اجتماع قائم When يلغيه Then يصبح ملغى ويشعر الفريق.

## US-034: كتابة محضر الاجتماع

**القصة:** بصفتي قائد فريق، أريد كتابة محضر الاجتماع، حتى توثيق ما تم
الاتفاق عليه.

**المتطلب:** `FR-29`

### Acceptance Criteria

- Given الاجتماع انتهى When يكتب القائد المحضر Then يحفظ نصياً دون ملفات.

## US-035: تعديل محضر كتبه

**القصة:** بصفتي قائد فريق، أريد تعديل محضر كتبه، حتى تصحيح التوثيق.

**المتطلب:** `FR-29ب`

### Acceptance Criteria

- Given هو كاتب المحضر When يعدله Then يسمح بالتعديل ويسجل في audit log.
- Given مستخدم آخر Then يمنع التعديل.

## US-036: إضافة ملاحظة على المحضر

**القصة:** بصفتي مشرف، أريد إضافة ملاحظة على المحضر، حتى التعليق
الأكاديمي.

**المتطلب:** `FR-29أ`

### Acceptance Criteria

- Given محضر موجود When يضيف المشرف ملاحظة Then تحفظ الملاحظة مع المحضر.

## US-037: عرض لوحة التقارير

**القصة:** بصفتي منسق، أريد عرض لوحة التقارير، حتى متابعة دورة مشاريع
التخرج.

**المتطلب:** `FR-30`

### Acceptance Criteria

- Given لديه صلاحية coordinator When يفتح اللوحة Then يرى تقارير التقدم
  والتوزيع والأداء والنشاط.

## US-038: فلترة التقارير

**القصة:** بصفتي منسق، أريد فلترة التقارير، حتى تحليل نطاق محدد.

**المتطلب:** `FR-30أ`

### Acceptance Criteria

- Given التقرير متاح When يحدد القسم/المشرف/الفريق/الفترة Then تتغير
  النتائج وفق المرشح.

## US-039: تصدير تقرير Excel

**القصة:** بصفتي منسق، أريد تصدير تقرير Excel، حتى استخدام البيانات خارج
المنصة.

**المتطلب:** `FR-30ب`

### Acceptance Criteria

- Given تقرير متاح When يطلب Excel Then ينشأ ملف xlsx.

## US-040: تصدير تقرير PDF

**القصة:** بصفتي منسق، أريد تصدير تقرير PDF، حتى إنتاج تقرير رسمي.

**المتطلب:** `FR-30ب`

### Acceptance Criteria

- Given تقرير متاح When يطلب PDF Then ينشأ PDF رسمي.

## US-041: تصدير الدرجات النهائية

**القصة:** بصفتي منسق، أريد تصدير الدرجات النهائية، حتى تسليم النتائج.

**المتطلب:** `FR-31`

### Acceptance Criteria

- Given الدرجات جاهزة When يصدر Excel Then الملف xlsx يحتوي أوراقاً
  منفصلة.
- When يصدر PDF Then ينتج PDF رسمي.

## US-042: استقبال إشعار فوري

**القصة:** بصفتي مستخدم، أريد استقبال إشعار فوري، حتى معرفة الأحداث
المهمة.

**المتطلب:** `FR-32`

### Acceptance Criteria

- Given حدث إشعاري When يحدث الحدث Then يصل إشعار داخل المنصة عبر
  WebSocket.

## US-043: تغيير لغة الواجهة

**القصة:** بصفتي مستخدم، أريد تغيير لغة الواجهة، حتى استخدام المنصة
بلغته.

**المتطلب:** `NFR-Language`

### Acceptance Criteria

- Given اللغة العربية افتراضياً When يغيرها للإنجليزية Then تستخدم
  الواجهة الإنجليزية ويخزن التفضيل في localStorage.

## US-044: إدارة الكليات

**القصة:** بصفتي أدمن، أريد إدارة الكليات، حتى الحفاظ على الهيكل
الأكاديمي.

**المتطلب:** `FR-33`

### Acceptance Criteria

- Given admin When ينشئ/يعدل كلية Then تحفظ البيانات.

## US-045: إدارة الأقسام

**القصة:** بصفتي أدمن، أريد إدارة الأقسام، حتى الحفاظ على الهيكل
الأكاديمي.

**المتطلب:** `FR-33`

### Acceptance Criteria

- Given admin When ينشئ/يعدل قسم Then يرتبط بالكلية المناسبة.

## US-046: إدارة الفترات الأكاديمية

**القصة:** بصفتي أدمن، أريد إدارة الفترات الأكاديمية، حتى إدارة الدورات.

**المتطلب:** `FR-33/FR-36`

### Acceptance Criteria

- Given admin When ينشئ فترة Then تصبح متاحة للدورة الأكاديمية.

## US-047: إدارة الحسابات

**القصة:** بصفتي أدمن، أريد إدارة الحسابات، حتى إدارة المستخدمين.

**المتطلب:** `FR-33`

### Acceptance Criteria

- Given admin When ينشئ/يعطل حساباً Then تطبق العملية ضمن الصلاحية.

## US-048: رفع القائمة المسبقة للأرقام الجامعية

**القصة:** بصفتي أدمن، أريد رفع القائمة المسبقة للأرقام الجامعية، حتى
التحقق من التسجيل الذاتي.

**المتطلب:** `FR-34`

### Acceptance Criteria

- Given ملف القائمة صالح When يرفعه admin Then تستخدم الأرقام في التحقق.
- Given coordinator Then يرى القائمة فقط ولا يرفعها.

## US-049: ضبط حدود الملفات

**القصة:** بصفتي أدمن، أريد ضبط حدود الملفات، حتى فرض سياسة التخزين.

**المتطلب:** `FR-21أ/FR-35`

### Acceptance Criteria

- Given admin When يغير الحد المسموح Then تستخدم القيمة الجديدة وفق
  الإعداد.

## US-050: إعادة تعيين كلمة مرور

**القصة:** بصفتي أدمن، أريد إعادة تعيين كلمة مرور، حتى مساعدة مستخدم فقد
الوصول.

**المتطلب:** `FR-33`

### Acceptance Criteria

- Given حساب مستهدف When ينفذ reset Then تطبق عملية إعادة التعيين.

## US-051: تحديد حجم الفريق

**القصة:** بصفتي منسق، أريد تحديد حجم الفريق، حتى إعداد الدورة.

**المتطلب:** `FR-14`

### Acceptance Criteria

- Given دورة جديدة When يحدد الحجم Then يصبح الحجم المرجعي للفرق.

## US-052: تحديد سعة مشرف

**القصة:** بصفتي منسق، أريد تحديد سعة مشرف، حتى إدارة الطاقة
الاستيعابية.

**المتطلب:** `FR-07`

### Acceptance Criteria

- Given حجم الفريق محدد When يدخل سعة من مضاعفاته Then تقبل.
- Given سعة غير قابلة للقسمة Then ترفض برسالة توضيحية.

## US-053: فتح التسجيل

**القصة:** بصفتي منسق، أريد فتح التسجيل، حتى بدء التسجيل الأكاديمي.

**المتطلب:** `Workflow`

### Acceptance Criteria

- Given الإعداد مكتمل When يفتح التسجيل Then يسمح للطلاب بالتسجيل.

## US-054: إغلاق التسجيل

**القصة:** بصفتي منسق، أريد إغلاق التسجيل، حتى إيقاف التسجيل.

**المتطلب:** `Workflow`

### Acceptance Criteria

- Given فترة التسجيل مفتوحة When يغلقها Then يمنع التسجيلات الجديدة.

## US-055: تعديل قالب المراحل لفرقه

**القصة:** بصفتي مشرف، أريد تعديل قالب المراحل لفرقه، حتى مواءمة الخطة
مع فرق المشرف.

**المتطلب:** `FR-18`

### Acceptance Criteria

- Given الفريق غير مقفل When يعدل القالب Then يطبق التعديل على فرق
  المشرف وفق الصلاحية.
- Given الفريق مقفل Then يحتاج موافقة المنسق.

## US-056: تمديد موعد مرحلة

**القصة:** بصفتي منسق، أريد تمديد موعد مرحلة، حتى منح تمديد رسمي.

**المتطلب:** `FR-20أ`

### Acceptance Criteria

- Given مرحلة قائمة When يمدد الموعد Then يصبح الموعد الجديد رسمياً.

## US-057: الانسحاب من فريق مقفل

**القصة:** بصفتي طالب، أريد الانسحاب من فريق مقفل، حتى الخروج من الفريق
مع الحفاظ على التاريخ.

**المتطلب:** `FR-37`

### Acceptance Criteria

- Given طالب عضو في فريق مقفل When ينسحب Then يزال من العضوية ويبقى
  الفريق ناقصاً حتى يتدخل المنسق.
- Then لا تحذف الدرجات السابقة.

## US-058: حذف مشرف لديه فرق نشطة

**القصة:** بصفتي أدمن، أريد حذف مشرف لديه فرق نشطة، حتى حماية البيانات
الأكاديمية.

**المتطلب:** `FR-38`

### Acceptance Criteria

- Given مشرف لديه فرق نشطة When يحاول الأدمن حذفه Then يمنع الحذف.

## US-059: نقل فرق مشرف محذوف إلى بديل

**القصة:** بصفتي منسق، أريد نقل فرق مشرف محذوف إلى بديل، حتى استمرارية
الدورة.

**المتطلب:** `FR-38`

### Acceptance Criteria

- Given حذف مشرف مسموح بعد معالجة فرقه When يحدد المنسق بديلاً Then تنتقل
  الفرق يدوياً مع حفظ التاريخ.

## US-060: الانسحاب من المنصة

**القصة:** بصفتي مشرف، أريد الانسحاب من المنصة، حتى تعليق حسابه دون حذف
التاريخ.

**المتطلب:** `FR-39`

### Acceptance Criteria

- Given مشرف ينسحب When تعالج حالته Then يعلق الحساب ولا يحذف.
- Then ينقل المنسق الفرق لبديل.

## US-061: رؤية سجل تدقيق العملية الأكاديمية

**القصة:** بصفتي منسق، أريد رؤية سجل تدقيق العملية الأكاديمية، حتى تتبع
المسؤولية.

**المتطلب:** `FR-40`

### Acceptance Criteria

- Given حدث أكاديمي When يفتح السجل المسموح Then يرى actor/action/entity
  والبيانات القديمة والجديدة.

## US-062: رؤية سجل التدقيق

**القصة:** بصفتي أدمن، أريد رؤية سجل التدقيق، حتى المراجعة الإدارية.

**المتطلب:** `FR-40`

### Acceptance Criteria

- Given admin When يفتح audit log Then يرى السجل دون تعديل أو حذف.

## US-063: تسجيل تعديل درجة في Audit Log

**القصة:** بصفتي النظام، أريد تسجيل تعديل درجة في Audit Log، حتى حفظ
الأثر غير القابل للتغيير.

**المتطلب:** `FR-40أ`

### Acceptance Criteria

- Given تعديل درجة When يتم الحفظ Then ينشأ قيد append-only.

## US-064: تسجيل تعديل محضر في Audit Log

**القصة:** بصفتي النظام، أريد تسجيل تعديل محضر في Audit Log، حتى تتبع
التغييرات.

**المتطلب:** `FR-29ب/FR-40`

### Acceptance Criteria

- Given تعديل محضر When يحفظ Then يسجل actor/entity/old/new.

## US-065: تسجيل توزيع يدوي

**القصة:** بصفتي النظام، أريد تسجيل توزيع يدوي، حتى تتبع قرار المنسق.

**المتطلب:** `FR-15ب`

### Acceptance Criteria

- Given توزيع يدوي When يكتمل Then ينشأ audit log.

## US-066: محاولة التسجيل بالتزامن على آخر مقعد

**القصة:** بصفتي طالب، أريد محاولة التسجيل بالتزامن على آخر مقعد، حتى
منع تجاوز السعة.

**المتطلب:** `FR-10أ`

### Acceptance Criteria

- Given مقعد واحد متبقٍ وطلبان متزامنان When ينفذ التسجيلان Then يسمح
  لطلب واحد فقط ويمنع الآخر بعد القفل.
- Then لا تتجاوز السعة.

## US-067: رفض قفل فريق ناقص

**القصة:** بصفتي مشرف، أريد رفض قفل فريق ناقص، حتى منع الإغلاق دون قرار.

**المتطلب:** `BR-11`

### Acceptance Criteria

- Given فريق ناقص When يرفض المشرف القفل Then يبقى الطلاب معلّقين بلا
  فريق حتى قرار المنسق.
- لا يحدث نقل تلقائي.

## US-068: فك قفل فريق مقفل استثنائياً

**القصة:** بصفتي منسق، أريد فك قفل فريق مقفل استثنائياً، حتى تصحيح حالة
الفريق.

**المتطلب:** `FR-17أ`

### Acceptance Criteria

- Given فريق مقفل When ينفذ المنسق فك القفل Then تسجل العملية وتصبح حالة
  الفريق وفق القرار.

## US-069: تسليم متأخر

**القصة:** بصفتي مشرف، أريد تسليم متأخر، حتى تقييم أثر التأخير يدوياً.

**المتطلب:** `FR-20`

### Acceptance Criteria

- Given الموعد انتهى When يرفع الفريق التسليم Then يقبل ويعلّم متأخراً.
- لا يطبق خصم تلقائي.

## US-070: طلب تعديل تسليم عدة مرات

**القصة:** بصفتي مشرف، أريد طلب تعديل تسليم عدة مرات، حتى متابعة
التصحيحات.

**المتطلب:** `FR-23`

### Acceptance Criteria

- Given تسليم قائم When يرسل طلب تعديل جديد Then يقبل الطلب دون حد عددي
  منصوص عليه.

## US-071: تعديل محضر سابق

**القصة:** بصفتي قائد فريق، أريد تعديل محضر سابق، حتى الحفاظ على توثيق
محدث.

**المتطلب:** `FR-29ب`

### Acceptance Criteria

- Given المحضر من كتابته When يعدله Then يسمح ويسجل التعديل.

## US-072: معالجة طالب معلّق بلا فريق

**القصة:** بصفتي منسق، أريد معالجة طالب معلّق بلا فريق، حتى إنهاء حالة
BR-11.

**المتطلب:** `BR-11`

### Acceptance Criteria

- Given طالب معلّق When يقرر المنسق توزيعاً أو معالجة مناسبة Then تزال
  الحالة المعلقة وفق القرار.

## US-073: عدم تعديل درجة

**القصة:** بصفتي أدمن، أريد عدم تعديل درجة، حتى تطبيق فصل السلطات.

**المتطلب:** `FR-24/Separation of Duties`

### Acceptance Criteria

- Given admin When يحاول تعديل تقييم Then ترفض العملية.

## US-074: عدم إدارة تسليم

**القصة:** بصفتي أدمن، أريد عدم إدارة تسليم، حتى تطبيق فصل السلطات.

**المتطلب:** `Separation of Duties`

### Acceptance Criteria

- Given admin When يحاول رفع/تعديل تسليم Then ترفض العملية.

## US-075: عدم تقييم مرحلة

**القصة:** بصفتي منسق، أريد عدم تقييم مرحلة، حتى تطبيق فصل السلطات.

**المتطلب:** `FR-24`

### Acceptance Criteria

- Given coordinator When يحاول إنشاء تقييم Then ترفض العملية.

## US-076: عدم تعديل تكوين فريق مقفل

**القصة:** بصفتي مشرف، أريد عدم تعديل تكوين فريق مقفل، حتى حماية القفل.

**المتطلب:** `FR-17ب`

### Acceptance Criteria

- Given فريق مقفل When يحاول المشرف تغيير العضوية Then ترفض العملية.

## US-077: عدم تجاوز حجم الفريق في التوزيع اليدوي

**القصة:** بصفتي منسق، أريد عدم تجاوز حجم الفريق في التوزيع اليدوي، حتى
حماية BR-02.

**المتطلب:** `FR-15أ`

### Acceptance Criteria

- Given فريق ممتلئ When يحاول إضافة طالب Then يمنع النظام العملية.

## US-078: إدخال درجة خارج 0–100

**القصة:** بصفتي مشرف، أريد إدخال درجة خارج 0–100، حتى حماية صحة
التقييم.

**المتطلب:** `FR-25`

### Acceptance Criteria

- Given تقييم رقمي When يدخل درجة 101 أو أقل من 0 Then ترفض القيمة.

## US-079: اختيار Pass/Fail لمرحلة مشروع 1

**القصة:** بصفتي مشرف، أريد اختيار Pass/Fail لمرحلة مشروع 1، حتى تطبيق
نوع التقييم.

**المتطلب:** `FR-25`

### Acceptance Criteria

- Given المرحلة Pass/Fail When يدخل نتيجة رقمية Then ترفض الصيغة غير
  المطابقة.

## US-080: رؤية تاريخ السعة

**القصة:** بصفتي مشرف، أريد رؤية تاريخ السعة، حتى متابعة تغيرات السعة.

**المتطلب:** `FR-07`

### Acceptance Criteria

- Given مشرف/منسق بحسب الصلاحية When يفتح تاريخ السعة Then يرى تغييرات
  السعة المسجلة.

## US-081: عدم رفع تسليم بلا فريق

**القصة:** بصفتي طالب، أريد عدم رفع تسليم بلا فريق، حتى منع تجاوز BR-11.

**المتطلب:** `FR-15د`

### Acceptance Criteria

- Given طالب غير منضم When يحاول رفع تسليم Then يمنع النظام العملية.

## US-082: رؤية الطلاب المسجلين لديه

**القصة:** بصفتي مشرف، أريد رؤية الطلاب المسجلين لديه، حتى إدارة الدورة.

**المتطلب:** `FR-06`

### Acceptance Criteria

- Given مشرف When يفتح الطلاب Then يرى الطلاب المسجلين لديه.

## US-083: رؤية توزيع المشرفين

**القصة:** بصفتي منسق، أريد رؤية توزيع المشرفين، حتى مراقبة السعة.

**المتطلب:** `FR-30`

### Acceptance Criteria

- Given coordinator When يفتح تقرير التوزيع Then يرى التوزيع حسب
  القسم/المشرف/الفترة.

## US-084: تصدير قائمة نهائية دون CSV

**القصة:** بصفتي منسق، أريد تصدير قائمة نهائية دون CSV، حتى الالتزام
بصيغة التصدير.

**المتطلب:** `FR-31`

### Acceptance Criteria

- Given قائمة نهائية When يختار التصدير Then تتوفر Excel وPDF ولا يتوفر
  CSV.

## US-085: إرسال إشعار بمفتاح ترجمة

**القصة:** بصفتي النظام، أريد إرسال إشعار بمفتاح ترجمة، حتى دعم التعدد
اللغوي.

**المتطلب:** `FR-32د`

### Acceptance Criteria

- Given حدث إشعاري When يولد Backend الإشعار Then يحفظ translation_key
  وvariables لا نصاً نهائياً.

## US-086: أرشفة المحادثة عند إغلاق المشروع

**القصة:** بصفتي النظام، أريد أرشفة المحادثة عند إغلاق المشروع، حتى
إغلاق قناة الفريق.

**المتطلب:** `FR-27ب`

### Acceptance Criteria

- Given المشروع مغلق When تتم عملية الإغلاق Then تؤرشف المحادثة.

## US-087: حذف نسخة S3 القديمة في الخلفية

**القصة:** بصفتي النظام، أريد حذف نسخة S3 القديمة في الخلفية، حتى إدارة
التخزين.

**المتطلب:** `FR-22أ`

### Acceptance Criteria

- Given رفع نسخة جديدة تستلزم حذفاً When ينشأ Job Then يحذف الكائن من S3
  في الخلفية.

## US-088: الاحتفاظ بسجل التدقيق خمس سنوات على الأقل

**القصة:** بصفتي النظام، أريد الاحتفاظ بسجل التدقيق خمس سنوات على الأقل،
حتى الامتثال للتتبع.

**المتطلب:** `FR-40د`

### Acceptance Criteria

- Given audit log قديم When تمر السنوات Then لا يحذف قبل سياسة الخمس
  سنوات والأرشفة السنوية.

## 5.0 قواعد كتابة القصص

- كل قصة مرتبطة بـFR واحد على الأقل.
- كل قصة تحتوي على 3 إلى 6 Acceptance Criteria.
- كل Acceptance Criterion مكتوب بصيغة Given/When/Then.
- لا تُستخدم القصة لإضافة قرار غير موجود في الإصدار 1.3؛ الغموض التنفيذي
  يُسجل في «نقاط تحتاج قراراً من المالك».

## US-089: تحديد دور المستخدم وقسمه

**FR:** `FR-02` بصفتي أدمن، أريد تحديد دور المستخدم وقسمه، حتى تكون
صلاحياته ونطاقه الأكاديمي صحيحين.

### Acceptance Criteria

- Given أن حساب المستخدم موجود، When يفتح الأدمن نموذج الحساب، Then تظهر
  حقول الدور والكلية والقسم.
- Given أن الأدمن يحدد دوراً وقسماً متوافقين، When يحفظ الحساب، Then تُحفظ
  العلاقة ويصبح نطاق الصلاحيات مطابقاً للدور والقسم.
- Given أن القسم لا ينتمي إلى الكلية المحددة، When يحاول الأدمن الحفظ،
  Then يُرفض الطلب برسالة تحقق واضحة.

## US-090: رؤية بيانات الكلية فقط

**FR:** `FR-03` بصفتي منسقاً، أريد رؤية بيانات كليتي فقط، حتى لا أطلع على
بيانات أكاديمية خارج نطاق مسؤوليتي.

### Acceptance Criteria

- Given أن المستخدم منسق وله كلية محددة، When يفتح القوائم الأكاديمية،
  Then تعرض له بيانات كليته فقط.
- Given أن نتيجة البحث تحتوي بيانات من كلية أخرى، When ينفذ المنسق
  الطلب، Then تُستبعد تلك البيانات من النتيجة.
- Given أن المنسق يطلب مورداً خارج كليته مباشرة، When يصل الطلب إلى
  Policy، Then يُرفض الوصول.

## US-091: إضافة وسوم للمشرف

**FR:** `FR-05` بصفتي مشرفاً، أريد إضافة وسوم لمجالاتي، حتى يستطيع الطلاب
العثور على مجالات الإشراف المناسبة.

### Acceptance Criteria

- Given أن المشرف يملك ملف SupervisorProfile، When يضيف وسماً صالحاً، Then
  يرتبط الوسم بملفه.
- Given أن الوسم موجود بالفعل على ملف المشرف، When يحاول إضافته مرة
  أخرى، Then يمنع النظام التكرار.
- Given أن المستخدم ليس مشرفاً على الملف، When يحاول تعديل الوسوم، Then
  يُرفض الطلب.

## US-092: استبدال قائد الفريق

**FR:** `FR-11أ` بصفتي مشرفاً أو منسقاً، أريد استبدال قائد الفريق، حتى
يستمر الفريق عند تعذر القائد الحالي.

### Acceptance Criteria

- Given أن الفريق غير محظور من عملية الاستبدال، When يحدد المشرف أو
  المنسق عضواً صالحاً كقائد جديد، Then يصبح `teams.leader_id` هو العضو
  الجديد.
- Given أن العضو الجديد ليس عضواً فعالاً في الفريق، When يحاول النظام
  تنفيذ الاستبدال، Then يرفض العملية.
- Given أن الفريق مقفل، When يحاول المستخدم تنفيذ الاستبدال دون صلاحية
  خاصة، Then يرفض النظام العملية.

## US-093: تدقيق تعديل قالب المراحل ومنع التعديل بعد القفل

**FR:** `FR-18أ وFR-18ب` بصفتي مشرفاً، أريد تسجيل تعديلاتي على قالب
المراحل ومنع التعديل بعد قفل الفريق، حتى يكون التغيير قابلاً للتدقيق ولا
يكسر سير العمل المقفل.

### Acceptance Criteria

- Given أن المشرف يعدّل قالب مراحل مسموحاً، When يحفظ التعديل، Then ينشئ
  النظام Audit Log يحدد العملية والقيم السابقة والجديدة.
- Given أن الفريق أصبح مقفلاً، When يحاول المشرف تعديل قالب المراحل
  المرتبط به، Then يرفض النظام التعديل.
- Given أن عملية التعديل تمت بنجاح، When يراجع الأدمن سجل التدقيق، Then
  يجد السجل المرتبط بالعملية.

## US-094: الرفع المباشر إلى S3 عبر Signed URL

**FR:** `FR-21ب` بصفتي طالباً، أريد رفع ملف عبر Signed URL مباشرة إلى S3،
حتى لا يمر محتوى الملف عبر خادم التطبيق.

### Acceptance Criteria

- Given أن التسليم مسموح والملف اجتاز التحقق المبدئي، When يطلب الطالب
  Signed URL، Then يعيد النظام رابطاً مؤقتاً مناسباً للرفع.
- Given أن الطالب رفع الملف إلى S3، When يرسل بيانات الرفع النهائية،
  Then يربط النظام object بالتسليم ونسخته.
- Given أن الرابط المؤقت انتهت صلاحيته، When يحاول الطالب استخدامه، Then
  يرفض التخزين العملية ويطلب رابطاً جديداً.

## US-095: ضبط الأنواع المسموحة ورفض الملفات التنفيذية

**FR:** `FR-21ج وFR-21د` بصفتي أدمن، أريد ضبط الأنواع المسموحة وبصفتي
نظاماً أريد رفض الملفات التنفيذية، حتى تكون عملية الرفع مقيدة وآمنة.

### Acceptance Criteria

- Given أن الأدمن يحدد الأنواع والأحجام المسموحة، When يحفظ الإعداد،
  Then تستخدمه عملية الرفع في التحقق.
- Given أن الملف يحمل نوعاً غير مسموح، When يبدأ الرفع، Then يرفض النظام
  الملف.
- Given أن الملف ملف تنفيذي، When يحاول المستخدم رفعه، Then يرفضه النظام
  حتى لو كان حجمه ضمن الحد.

## US-096: تفعيل فحص ClamAV لاحقاً

**FR:** `FR-21هـ` بصفتي أدمن، أريد تفعيل فحص ClamAV لاحقاً، حتى يمكن
إضافة فحص البرمجيات الخبيثة دون تغيير تدفق التخزين الأساسي.

### Acceptance Criteria

- Given أن إعداد ClamAV غير مفعل، When يراجع الأدمن إعدادات الأمان، Then
  يظهر خيار التفعيل كإعداد قابل للإدارة.
- Given أن إعداد ClamAV مفعل، When يكتمل رفع ملف، Then يرسل النظام الملف
  لمسار الفحص المحدد في التنفيذ.
- Given أن قرار تشغيل الفحص لم يعتمد بعد في البيئة، When يراجع الفريق
  الإعدادات، Then لا يُفترض تفعيله تلقائياً.

## US-097: منع رفع نسخ بعد القفل

**FR:** `FR-23ب` بصفتي نظاماً، أريد منع رفع نسخ بعد القفل، حتى لا تتغير
التسليمات بعد انتهاء نافذة التعديل.

### Acceptance Criteria

- Given أن المرحلة `is_locked = true`، When يحاول عضو الفريق إنشاء نسخة
  جديدة، Then يرفض النظام الطلب.
- Given أن المرحلة غير مقفلة وقيود التسليم متحققة، When يرفع العضو نسخة،
  Then يسمح النظام بإنشائها.
- Given أن القفل حدث بالتزامن مع طلب رفع، When يصل الطلب بعد ثبوت القفل،
  Then يفشل الرفع ولا تُنشأ نسخة.

## US-098: تقييم المشرف ومنع تقييم الأقران

**FR:** `FR-25أ وFR-25ب` بصفتي مشرفاً، أريد تقييم درجة واحدة مع ملاحظات،
وبصفتي نظاماً أريد منع تقييم الأقران، حتى يبقى التقييم ضمن النموذج
المعتمد.

### Acceptance Criteria

- Given أن المرحلة تستخدم تقييماً رقمياً، When يحفظ المشرف التقييم، Then
  يسمح النظام بدرجة واحدة من 0 إلى 100 مع ملاحظات اختيارية.
- Given أن المستخدم طالب من أقران الفريق، When يحاول إنشاء تقييم، Then
  يرفض النظام العملية.
- Given أن المرحلة تستخدم Pass/Fail، When يحاول المشرف إدخال درجة رقمية،
  Then يرفض النظام النوع غير المتوافق.

## US-099: أوزان المراحل والدرجة النهائية اليدوية

**FR:** `FR-25ج وFR-25د` بصفتي منسقاً، أريد تحديد أوزان المراحل حسب
القسم، وبصفتي مشرفاً، أريد إدخال الدرجة النهائية يدوياً، حتى يدعم النظام
طريقة التقييم المعتمدة.

### Acceptance Criteria

- Given أن القسم يستخدم تقييماً رقمياً، When يحدد المنسق أوزان المراحل،
  Then تحفظ الأوزان ضمن قالب/مراحل القسم وفق الإعداد المعتمد.
- Given أن المشرف مخول بإدخال الدرجة النهائية، When يدخل قيمة صالحة،
  Then يحفظ النظام الدرجة النهائية مع تسجيل العملية.
- Given أن الدرجة خارج النطاق المسموح، When يحاول المشرف حفظها، Then
  يرفض النظام القيمة.

## US-100: منع المنسق من رؤية محتوى المحادثات

**FR:** `FR-27أ` بصفتي منسقاً، أريد منع رؤية محتوى المحادثات، حتى يبقى
محتوى قناة الفريق محصوراً في أطرافها الأكاديمية المصرح لهم.

### Acceptance Criteria

- Given أن المستخدم منسق، When يفتح صفحة الفريق، Then يستطيع رؤية بيانات
  الفريق المسموح بها دون محتوى الرسائل.
- Given أن المنسق يطلب Conversation أو Message مباشرة، When تُنفذ Policy،
  Then ترفض الوصول إلى المحتوى.
- Given أن المستخدم عضو فريق أو مشرف الفريق، When يفتح القناة، Then
  يستطيع رؤية الرسائل ضمن النطاق المسموح.

## US-101: الإشعار الفوري ورابط الاجتماع اليدوي

**FR:** `FR-28أ وFR-28ج` بصفتي طالباً، أريد استقبال إشعار فوري بالاجتماع،
وبصفتي مشرفاً، أريد إدخال رابط الاجتماع يدوياً، حتى يصل الفريق إلى
الاجتماع من الموعد المسجل.

### Acceptance Criteria

- Given أن المشرف أنشأ اجتماعاً، When يحفظه، Then ينشئ النظام إشعاراً
  للمستخدمين المعنيين.
- Given أن المشرف لديه رابط اجتماع، When يحفظ الاجتماع، Then يمكنه إدخال
  الرابط يدوياً.
- Given أن رابط الاجتماع غير موجود، When يحفظ المشرف الاجتماع إذا كان
  الرابط اختيارياً، Then يبقى الاجتماع صالحاً وفق القاعدة المعتمدة.

## US-102: كتابة المحضر نصياً فقط

**FR:** `FR-29ج` بصفتي قائد فريق، أريد كتابة المحضر نصياً فقط، حتى يكون
سجل الاجتماع داخل المنصة دون رفع ملف محضر.

### Acceptance Criteria

- Given أن قائد الفريق أنشأ اجتماعاً لفريقه، When يفتح شاشة المحضر، Then
  يظهر محرر نصي للمحتوى.
- Given أن القائد يرسل المحضر، When يكون المحتوى غير فارغ، Then يحفظه
  النظام في `meeting_minutes.content`.
- Given أن مستخدماً غير مخول يحاول إنشاء المحضر، When تصل العملية إلى
  Policy، Then يرفض النظام الإنشاء.

## US-103: استخدام Materialized Views للتقارير

**FR:** `FR-30ج` بصفتي نظاماً، أريد استخدام Materialized Views للتقارير،
حتى تُبنى التقارير الثقيلة من بيانات مجمعة قابلة للتحديث.

### Acceptance Criteria

- Given أن التقارير تعتمد على بيانات تجميعية كبيرة، When يطلب المستخدم
  تقريراً، Then يقرأ النظام من Materialized View المعتمدة للتقرير.
- Given أن بيانات المصدر تغيرت، When تنفذ عملية refresh المقررة، Then
  تتحدث بيانات الـMaterialized View.
- Given أن الـMaterialized View غير محدثة، When يظهر التقرير، Then يجب
  أن يوضح التنفيذ سياسة حداثة البيانات المعتمدة دون اختراع فترة زمنية.

## US-104: تصدير Excel وPDF والدرجات الرقمية فقط

**FR:** `FR-31أ وFR-31ب وFR-31ج` بصفتي منسقاً، أريد تصدير Excel بأوراق
منفصلة وPDF رسمي ودرجات رقمية فقط، حتى أحصل على مخرجات مناسبة لكل
استخدام إداري.

### Acceptance Criteria

- Given أن المنسق يختار Excel، When يبدأ التصدير، Then ينتج النظام ملفاً
  بأوراق منفصلة وفق البيانات المسموح بتصديرها.
- Given أن المنسق يختار PDF، When يكتمل التصدير، Then ينتج النظام مستنداً
  رسمياً بالبيانات المسموح بها.
- Given أن المنسق يطلب تصدير الدرجات، When يكتمل التصدير، Then يحتوي ملف
  الدرجات على القيم الرقمية فقط وفق FR-31ج.

## US-105: الإشعارات الفورية والأنواع المحددة

**FR:** `FR-32أ وFR-32ب وFR-32ج` بصفتي مستخدماً، أريد استقبال الإشعارات
الفورية ورؤية الأنواع المحددة منها دون التحكم اليدوي في الاشتراك، حتى لا
أفقد أحداث المنصة المهمة.

### Acceptance Criteria

- Given أن حدثاً يستحق إشعاراً، When ينشئ النظام الإشعار، Then يرسله عبر
  قناة WebSocket المعتمدة.
- Given أن المستخدم لديه إشعار جديد، When يفتح قائمة الإشعارات، Then يرى
  الإشعار ضمن الأنواع التي حددها النظام.
- Given أن المستخدم لا يملك خيار إيقاف نوع إشعار من المتطلبات، When يفتح
  إعدادات الإشعارات، Then لا يظهر له تحكم غير منصوص عليه.

## US-106: حفظ التاريخ والدرجات عند انسحاب المشرف

**FR:** `FR-39أ` بصفتي نظاماً، أريد حفظ التاريخ والدرجات عند انسحاب
المشرف، حتى لا تضيع السجلات الأكاديمية السابقة.

### Acceptance Criteria

- Given أن مشرفاً ينسحب وله فرق أو تقييمات سابقة، When تبدأ عملية
  الانسحاب، Then يحافظ النظام على سجلات الفرق والتقييمات والتاريخ.
- Given أن فرق المشرف تحتاج نقلاً إلى بديل، When يعتمد المنسق النقل، Then
  يتغير المشرف الحالي وفق العملية دون حذف التاريخ السابق.
- Given أن تقييماً سابقاً معتمداً موجود، When يصبح المشرف غير نشط، Then
  يبقى التقييم قابلاً للعرض ضمن السجل الأكاديمي المسموح.

## 5.1 Traceability Matrix

| المتطلب   | التغطية | القصص                                          | سبب عدم التغطية                                                |
|-----------|:-------:|------------------------------------------------|----------------------------------------------------------------|
| `FR-01`   |   ✅    | US-001                                         |                                                                |
| `FR-02`   |   ✅    | US-089                                         |                                                                |
| `FR-03`   |   ✅    | US-090                                         |                                                                |
| `FR-04`   |   ✅    | US-001, US-002                                 |                                                                |
| `FR-05`   |   ✅    | US-091                                         |                                                                |
| `FR-06`   |   ✅    | US-003, US-082                                 |                                                                |
| `FR-07`   |   ✅    | US-052, US-080                                 |                                                                |
| `FR-08`   |   ✅    | US-004                                         |                                                                |
| `FR-09`   |   ✅    | US-004                                         |                                                                |
| `FR-10`   |   ✅    | US-004, US-005, US-066                         |                                                                |
| `FR-11`   |   ✅    | US-006                                         |                                                                |
| `FR-12`   |   ✅    | US-007                                         |                                                                |
| `FR-13`   |   ✅    | US-008, US-009                                 |                                                                |
| `FR-14`   |   ✅    | US-010, US-051                                 |                                                                |
| `FR-15`   |   ✅    | US-014, US-015, US-065, US-077, US-081         |                                                                |
| `FR-16`   |   ✅    | US-011, US-012                                 |                                                                |
| `FR-17`   |   ✅    | US-017, US-018, US-019, US-020, US-068, US-076 |                                                                |
| `FR-18`   |   ✅    | US-055                                         |                                                                |
| `FR-19`   |   ✅    | US-021, US-022                                 |                                                                |
| `FR-20`   |   ✅    | US-021, US-056, US-069                         |                                                                |
| `FR-21`   |   ✅    | US-049                                         |                                                                |
| `FR-22`   |   ✅    | US-023, US-087                                 |                                                                |
| `FR-23`   |   ✅    | US-024, US-025, US-070                         |                                                                |
| `FR-24`   |   ✅    | US-073, US-075                                 |                                                                |
| `FR-25`   |   ✅    | US-026, US-027, US-078, US-079                 |                                                                |
| `FR-26`   |   ✅    | US-028                                         |                                                                |
| `FR-27`   |   ✅    | US-029, US-030, US-086                         |                                                                |
| `FR-28`   |   ✅    | US-031, US-032, US-033                         |                                                                |
| `FR-29`   |   ✅    | US-034, US-035, US-036, US-064, US-071         |                                                                |
| `FR-30`   |   ✅    | US-037, US-038, US-039, US-040, US-083         |                                                                |
| `FR-31`   |   ✅    | US-041, US-084                                 |                                                                |
| `FR-32`   |   ✅    | US-042, US-085                                 |                                                                |
| `FR-33`   |   ✅    | US-044, US-045, US-046, US-047, US-050         |                                                                |
| `FR-34`   |   ✅    | US-048                                         |                                                                |
| `FR-35`   |   ✅    | US-049                                         |                                                                |
| `FR-36`   |   ✅    | US-046                                         |                                                                |
| `FR-37`   |   ✅    | US-057                                         |                                                                |
| `FR-38`   |   ✅    | US-058, US-059                                 |                                                                |
| `FR-39`   |   ✅    | US-060                                         |                                                                |
| `FR-40`   |   ✅    | US-061, US-062, US-063, US-064, US-088         |                                                                |
| `FR-04أ`  |   ❌    |                                                | لا توجد قصة تغطي هذا المتطلب صراحة في الإصدار الحالي من القصص. |
| `FR-04ب`  |   ❌    |                                                | لا توجد قصة تغطي هذا المتطلب صراحة في الإصدار الحالي من القصص. |
| `FR-04ج`  |   ✅    | US-002                                         |                                                                |
| `FR-10أ`  |   ✅    | US-066                                         |                                                                |
| `FR-10ب`  |   ✅    | US-005                                         |                                                                |
| `FR-11أ`  |   ✅    | US-092                                         |                                                                |
| `FR-15أ`  |   ✅    | US-077                                         |                                                                |
| `FR-15ب`  |   ✅    | US-065                                         |                                                                |
| `FR-15ج`  |   ❌    |                                                | لا توجد قصة تغطي هذا المتطلب صراحة في الإصدار الحالي من القصص. |
| `FR-15د`  |   ✅    | US-015, US-081                                 |                                                                |
| `FR-16أ`  |   ✅    | US-012                                         |                                                                |
| `FR-17أ`  |   ✅    | US-017, US-068                                 |                                                                |
| `FR-17ب`  |   ✅    | US-076                                         |                                                                |
| `FR-17ج`  |   ✅    | US-019                                         |                                                                |
| `FR-17د`  |   ✅    | US-020                                         |                                                                |
| `FR-18أ`  |   ✅    | US-093                                         |                                                                |
| `FR-18ب`  |   ✅    | US-093                                         |                                                                |
| `FR-20أ`  |   ✅    | US-056                                         |                                                                |
| `FR-21أ`  |   ✅    | US-049                                         |                                                                |
| `FR-21ب`  |   ✅    | US-094                                         |                                                                |
| `FR-21ج`  |   ✅    | US-095                                         |                                                                |
| `FR-21د`  |   ✅    | US-095                                         |                                                                |
| `FR-21هـ` |   ✅    | US-096                                         |                                                                |
| `FR-22أ`  |   ✅    | US-087                                         |                                                                |
| `FR-23أ`  |   ✅    | US-025                                         |                                                                |
| `FR-23ب`  |   ✅    | US-097                                         |                                                                |
| `FR-25أ`  |   ✅    | US-098                                         |                                                                |
| `FR-25ب`  |   ✅    | US-098                                         |                                                                |
| `FR-25ج`  |   ✅    | US-099                                         |                                                                |
| `FR-25د`  |   ✅    | US-099                                         |                                                                |
| `FR-27أ`  |   ✅    | US-100                                         |                                                                |
| `FR-27ب`  |   ✅    | US-086                                         |                                                                |
| `FR-28أ`  |   ✅    | US-101                                         |                                                                |
| `FR-28ب`  |   ✅    | US-032, US-033                                 |                                                                |
| `FR-28ج`  |   ✅    | US-101                                         |                                                                |
| `FR-29أ`  |   ✅    | US-036                                         |                                                                |
| `FR-29ب`  |   ✅    | US-035, US-064, US-071                         |                                                                |
| `FR-29ج`  |   ✅    | US-102                                         |                                                                |
| `FR-30أ`  |   ✅    | US-038                                         |                                                                |
| `FR-30ب`  |   ✅    | US-039, US-040                                 |                                                                |
| `FR-30ج`  |   ✅    | US-103                                         |                                                                |
| `FR-31أ`  |   ✅    | US-104                                         |                                                                |
| `FR-31ب`  |   ✅    | US-104                                         |                                                                |
| `FR-31ج`  |   ✅    | US-104                                         |                                                                |
| `FR-32أ`  |   ✅    | US-105                                         |                                                                |
| `FR-32ب`  |   ✅    | US-105                                         |                                                                |
| `FR-32ج`  |   ✅    | US-105                                         |                                                                |
| `FR-32د`  |   ✅    | US-085                                         |                                                                |
| `FR-39أ`  |   ✅    | US-106                                         |                                                                |
| `FR-40أ`  |   ✅    | US-063                                         |                                                                |
| `FR-40ب`  |   ❌    |                                                | لا توجد قصة تغطي هذا المتطلب صراحة في الإصدار الحالي من القصص. |
| `FR-40ج`  |   ❌    |                                                | لا توجد قصة تغطي هذا المتطلب صراحة في الإصدار الحالي من القصص. |
| `FR-40د`  |   ✅    | US-088                                         |                                                                |

## 5.2 نقاط تحتاج قراراً من المالك

- الوثيقة تطلب 70–90 قصة، بينما القصص أعلاه تغطي السيناريوهات والـFRs
  المدعومة نصياً؛ العدد النهائي يحتاج اعتماد المالك إذا أراد تفكيك كل FR
  إلى أكثر من قصة.
- لا توجد في SRS تعريفات تفصيلية لعملية «اعتماد التقييم» كحالة مستقلة؛
  يلزم تثبيت lifecycle.
- BR-11 يحدد الحالة «معلّق — بلا فريق» ولا يحدد اسم enum التقني؛ الاسم
  النهائي يحتاج اعتماداً.

------------------------------------------------------------------------

# الملف 6: User Flows + Screen List

## 6.1 رحلة الطالب

``` mermaid
flowchart TD
 A[تسجيل الدخول] --> B[فتح التسجيل] --> C[استعراض المشرفين] --> D[اختيار مشرف] --> E[تسجيل لدى المشرف]
 E --> F{هل انضم لفريق؟}
 F -- نعم --> G[الفريق] --> H[المراحل] --> I[رفع التسليم] --> J[تقييم المشرف] --> K[رؤية الدرجة]
 F -- لا --> L[حالة معلّق بلا فريق] --> M[قرار المنسق]
```

## 6.2 رحلة قائد الفريق

``` mermaid
flowchart TD
 A[تسجيل الطالب] --> B[التقدم للقيادة] --> C[إنشاء/تأكيد فريق] --> D[دعوة طلاب نفس المشرف] --> E{قبول الدعوة؟}
 E -- نعم --> F[إضافة العضو] --> G{اكتمل النصاب؟}
 G -- نعم --> H[قفل تلقائي] --> I[التسليمات] --> J[المحاضر]
 G -- لا --> D
 E -- لا --> D
```

## 6.3 رحلة المشرف

``` mermaid
flowchart TD
 A[الملف الشخصي والوسوم] --> B[الطلاب المسجلون] --> C[الفرق] --> D{الفريق ناقص؟}
 D -- نعم --> E[طلب قفل ناقص] --> F[قرار المنسق]
 D -- لا --> G[قفل تلقائي]
 F --> G
 G --> H[قوالب المراحل] --> I[التسليمات] --> J[التقييم] --> K[الاجتماعات] --> L[المحاضر]
```

## 6.4 رحلة المنسق

``` mermaid
flowchart TD
 A[الإعداد] --> B[حجم الفريق والسعات] --> C[فتح التسجيل] --> D[مراقبة التسجيل] --> E[إدارة الفرق]
 E --> F{فرق ناقصة/طلاب معلقون؟}
 F -- نعم --> G[توزيع يدوي أو موافقة قفل ناقص] --> E
 F -- لا --> H[إدارة المراحل] --> I[التقارير] --> J[التصدير]
```

## 6.5 رحلة الأدمن

``` mermaid
flowchart TD
 A[الإدارة العامة] --> B[الكليات والأقسام] --> C[الفترات الأكاديمية] --> D[الحسابات والقوائم المسبقة] --> E[الإعدادات العامة] --> F[سجل التدقيق]
```

## 6.6 Screen List

| الاسم             | Route                                | الدور                          | المكونات الرئيسية                                    | الإجراءات المتاحة                           | الحالات الخاصة                           |
|-------------------|--------------------------------------|--------------------------------|------------------------------------------------------|---------------------------------------------|------------------------------------------|
| تسجيل الدخول      | /login                               | الجميع قبل المصادقة            | Form، Password field، Error summary                  | Login                                       | loading، invalid credentials، rate limit |
| التسجيل الذاتي    | /register                            | طالب/مشرف                      | Registration form، university ID، email، password    | Submit registration                         | validation، pending verification         |
| الملف الشخصي      | /profile                             | الجميع                         | Profile form، role، faculty، department              | Update profile، change password، logout all | loading، validation                      |
| لوحة الطالب       | /student/dashboard                   | student                        | KPI، registration status، team status، notifications | اختيار مشرف، فتح الفريق                     | empty registration، no team              |
| قائمة المشرفين    | /student/supervisors                 | student/team_leader            | Search، tag filters، capacity cards                  | Register                                    | empty، full capacity                     |
| تسجيل المشرف      | /student/supervisors/:id/register    | student                        | Supervisor summary، capacity، confirmation           | Register                                    | full، closed registration                |
| البدائل           | /student/supervisors/alternatives    | student                        | Shared tags، remaining capacity                      | Choose alternative                          | empty                                    |
| فريقي             | /student/team                        | student/team_leader            | Members، leader، status، target size                 | Accept/reject invite، view stages           | no team، locked                          |
| دعواتي            | /student/invitations                 | student/team_leader            | Invitation table                                     | Accept، Reject                              | empty                                    |
| تشكيل الفريق      | /leader/team/manage                  | team_leader                    | Members، invite form، capacity                       | Invite، cancel invitation                   | full، locked                             |
| المراحل           | /student/stages                      | student/team_leader            | Stage cards، deadlines، status                       | Open stage                                  | empty، locked                            |
| التسليم           | /student/stages/:stage/submission    | student/team_leader            | Upload، external URL، notes، versions                | Upload/update                               | late، locked، invalid file               |
| التقييم           | /student/evaluations                 | student/team_leader            | Score/result، comments                               | View                                        | not approved                             |
| محادثة الفريق     | /team/conversation                   | student/team_leader/supervisor | Message list، composer                               | Send                                        | loading، archived                        |
| اجتماعات الفريق   | /team/meetings                       | student/team_leader/supervisor | Calendar/list                                        | View                                        | empty                                    |
| محضر الاجتماع     | /team/meetings/:id/minutes           | team_leader/supervisor         | Minutes editor/viewer، notes                         | Create/update/comment                       | read-only for non-author                 |
| لوحة المشرف       | /supervisor/dashboard                | supervisor                     | KPIs، teams، students                                | Open team، evaluate                         | empty                                    |
| ملف المشرف        | /supervisor/profile                  | supervisor                     | Tags، profile                                        | Edit tags/profile                           | validation                               |
| طلاب المشرف       | /supervisor/students                 | supervisor/coordinator         | Table، filters                                       | View student                                | empty                                    |
| فرق المشرف        | /supervisor/teams                    | supervisor/coordinator         | Team table، status                                   | Open team، request incomplete lock          | empty                                    |
| قالب مراحل المشرف | /supervisor/stage-template           | supervisor                     | Stages، deadlines، type، weight                      | Edit stage                                  | locked team restriction                  |
| تقييم المرحلة     | /supervisor/evaluations/:id          | supervisor                     | Score/result، comments                               | Save/approve                                | invalid score                            |
| طلب تعديل تسليم   | /supervisor/submissions/:id/revision | supervisor                     | Submission، mandatory notes                          | Request revision                            | missing note                             |
| جدولة اجتماع      | /supervisor/meetings/create          | supervisor                     | Date/time، URL                                       | Schedule                                    | validation                               |
| لوحة المنسق       | /coordinator/dashboard               | coordinator                    | KPI Cards، tables، filters                           | Open team، reports، export                  | empty، loading، error                    |
| إعداد الدورة      | /coordinator/term/setup              | coordinator                    | Team size، capacities، dates                         | Save/open registration                      | invalid capacity                         |
| إدارة التسجيل     | /coordinator/registrations           | coordinator                    | Registrations، capacity                              | View/monitor                                | empty                                    |
| الطلاب بلا فريق   | /coordinator/unassigned              | coordinator                    | Critical table، supervisor grouping                  | Manual assign                               | empty                                    |
| طلب قفل ناقص      | /coordinator/incomplete-locks        | coordinator                    | Requests table                                       | Approve/reject                              | empty                                    |
| إدارة الفرق       | /coordinator/teams                   | coordinator                    | Team table، filters                                  | Transfer، unlock، bulk lock                 | locked restrictions                      |
| نقل الفريق        | /coordinator/transfers               | coordinator                    | Source/destination supervisor                        | Transfer                                    | capacity conflict                        |
| قفل جماعي         | /coordinator/bulk-lock               | coordinator                    | Supervisor selector، teams                           | Bulk lock                                   | partial failures                         |
| قوالب المراحل     | /coordinator/stage-templates         | coordinator                    | Template editor                                      | Create/update/extend                        | locked stage                             |
| تمديد موعد        | /coordinator/stages/:id/extension    | coordinator                    | Current deadline، extension form                     | Extend                                      | validation                               |
| التقارير          | /coordinator/reports                 | coordinator                    | KPI، charts/tables، filters                          | Export                                      | no data                                  |
| تصدير الدرجات     | /coordinator/exports/grades          | coordinator                    | Export options                                       | Excel/PDF                                   | generation error                         |
| التصدير النهائي   | /coordinator/exports/final-lists     | coordinator                    | List export options                                  | Excel/PDF                                   | generation error                         |
| إدارة الكليات     | /admin/faculties                     | admin                          | Table، form                                          | CRUD                                        | empty، validation                        |
| إدارة الأقسام     | /admin/departments                   | admin                          | Table، faculty filter، form                          | CRUD                                        | empty                                    |
| إدارة الفترات     | /admin/academic-terms                | admin                          | Terms table، form                                    | CRUD                                        | active term conflict                     |
| إدارة المستخدمين  | /admin/users                         | admin                          | Table، filters، role                                 | Create/disable/delete/change role/reset     | empty، forbidden                         |
| القائمة المسبقة   | /admin/preapproved-students          | admin                          | Upload، preview، validation                          | Upload                                      | invalid rows                             |
| الإعدادات العامة  | /admin/settings                      | admin                          | File limits، security settings                       | Save                                        | validation                               |
| سجل التدقيق       | /admin/audit-logs                    | admin                          | Table، filters، entity details                       | View/export if allowed                      | empty                                    |
| الإشعارات         | /notifications                       | الجميع                         | Notification list، unread count                      | Mark read/all                               | empty                                    |
| الصحة             | /health                              | system/admin                   | DB/Redis/Storage status                              | Refresh                                     | degraded/error                           |

## 6.7 Wireframes النصية (لكل شاشة)

> هذه Wireframes نصية وظيفية مبنية على Screen List ومتطلبات الإصدار 1.3.
> ترتيب العناصر هنا توصيف عملي للواجهة وليس قراراً بصرياً نهائياً؛ أي تفصيل
> غير محدد في SRS يبقى ضمن «نقاط تحتاج قراراً من المالك».

### Screen: `/login` — تسجيل الدخول

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** غير ظاهر قبل المصادقة.
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Form\]
  - Row 2: \[Password field\]
  - Row 3: \[Error summary\]
  - Actions: \[Login\]
- **Special States:** loading, invalid credentials, rate limit
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/register` — التسجيل الذاتي

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\]
  [Alternatives](#alternatives) \[Team\] \[Invitations\] \[Stages\]
  \[Submissions\] \[Evaluations\] \[Conversation\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Registration form\]
  - Row 2: \[university ID\]
  - Row 3: \[email\]
  - Row 4: \[password\]
  - Actions: \[Submit registration\]
- **Special States:** validation, pending verification
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/profile` — الملف الشخصي

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\]
  [Alternatives](#alternatives) \[Team\] \[Invitations\] \[Stages\]
  \[Submissions\] \[Evaluations\] \[Conversation\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Profile form\]
  - Row 2: \[role\]
  - Row 3: \[faculty\]
  - Row 4: \[department\]
  - Actions: \[Update profile\] \| \[change password\] \| \[logout all\]
- **Special States:** loading, validation
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/dashboard` — لوحة الطالب

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\]
  [Alternatives](#alternatives) \[Team\] \[Invitations\] \[Stages\]
  \[Submissions\] \[Evaluations\] \[Conversation\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[KPI\]
  - Row 2: \[registration status\]
  - Row 3: \[team status\]
  - Row 4: \[notifications\]
  - Actions: \[اختيار مشرف\] \| \[فتح الفريق\]
- **Special States:** empty registration, no team
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/supervisors` — قائمة المشرفين

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Search\]
  - Row 2: \[tag filters\]
  - Row 3: \[capacity cards\]
  - Actions: \[Register\]
- **Special States:** empty, full capacity
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/supervisors/:id/register` — تسجيل المشرف

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\]
  [Alternatives](#alternatives) \[Team\] \[Invitations\] \[Stages\]
  \[Submissions\] \[Evaluations\] \[Conversation\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Supervisor summary\]
  - Row 2: \[capacity\]
  - Row 3: \[confirmation\]
  - Actions: \[Register\]
- **Special States:** full, closed registration
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/supervisors/alternatives` — البدائل

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\]
  [Alternatives](#alternatives) \[Team\] \[Invitations\] \[Stages\]
  \[Submissions\] \[Evaluations\] \[Conversation\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Shared tags\]
  - Row 2: \[remaining capacity\]
  - Actions: \[Choose alternative\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/team` — فريقي

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Members\]
  - Row 2: \[leader\]
  - Row 3: \[status\]
  - Row 4: \[target size\]
  - Actions: \[Accept/reject invite\] \| \[view stages\]
- **Special States:** no team, locked
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/invitations` — دعواتي

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Invitation table\]
  - Actions: \[Accept\] \| \[Reject\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/leader/team/manage` — تشكيل الفريق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Members\]
  - Row 2: \[invite form\]
  - Row 3: \[capacity\]
  - Actions: \[Invite\] \| \[cancel invitation\]
- **Special States:** full, locked
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/stages` — المراحل

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Stage cards\]
  - Row 2: \[deadlines\]
  - Row 3: \[status\]
  - Actions: \[Open stage\]
- **Special States:** empty, locked
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/stages/:stage/submission` — التسليم

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Upload\]
  - Row 2: \[external URL\]
  - Row 3: \[notes\]
  - Row 4: \[versions\]
  - Actions: \[Upload/update\]
- **Special States:** late, locked, invalid file
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/student/evaluations` — التقييم

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\] \[Team\] \[Invitations\]
  \[Stages\] \[Submissions\] \[Evaluations\] \[Conversation\]
  \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Score/result\]
  - Row 2: \[comments\]
  - Actions: \[View\]
- **Special States:** not approved
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/team/conversation` — محادثة الفريق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Message list\]
  - Row 2: \[composer\]
  - Actions: \[Send\]
- **Special States:** loading, archived
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/team/meetings` — اجتماعات الفريق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Calendar/list\]
  - Actions: \[View\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/team/meetings/:id/minutes` — محضر الاجتماع

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Minutes editor/viewer\]
  - Row 2: \[notes\]
  - Actions: \[Create/update/comment\]
- **Special States:** read-only for non-author
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/dashboard` — لوحة المشرف

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[KPIs\]
  - Row 2: \[teams\]
  - Row 3: \[students\]
  - Actions: \[Open team\] \| \[evaluate\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/profile` — ملف المشرف

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Tags\]
  - Row 2: \[profile\]
  - Actions: \[Edit tags/profile\]
- **Special States:** validation
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/students` — طلاب المشرف

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Table\]
  - Row 2: \[filters\]
  - Actions: \[View student\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/teams` — فرق المشرف

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Team table\]
  - Row 2: \[status\]
  - Actions: \[Open team\] \| \[request incomplete lock\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/stage-template` — قالب مراحل المشرف

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Stages\]
  - Row 2: \[deadlines\]
  - Row 3: \[type\]
  - Row 4: \[weight\]
  - Actions: \[Edit stage\]
- **Special States:** locked team restriction
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/evaluations/:id` — تقييم المرحلة

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Score/result\]
  - Row 2: \[comments\]
  - Actions: \[Save/approve\]
- **Special States:** invalid score
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/submissions/:id/revision` — طلب تعديل تسليم

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Submission\]
  - Row 2: \[mandatory notes\]
  - Actions: \[Request revision\]
- **Special States:** missing note
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/supervisor/meetings/create` — جدولة اجتماع

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Profile\] \[Students\] \[Teams\] \[Stage
  Templates\] \[Submissions\] \[Evaluations\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Date/time\]
  - Row 2: \[URL\]
  - Actions: \[Schedule\]
- **Special States:** validation
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/dashboard` — لوحة المنسق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[KPI Cards\]
  - Row 2: \[tables\]
  - Row 3: \[filters\]
  - Actions: \[Open team\] \| \[reports\] \| \[export\]
- **Special States:** empty, loading, error
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/term/setup` — إعداد الدورة

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Team size\]
  - Row 2: \[capacities\]
  - Row 3: \[dates\]
  - Actions: \[Save/open registration\]
- **Special States:** invalid capacity
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/registrations` — إدارة التسجيل

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Registrations\]
  - Row 2: \[capacity\]
  - Actions: \[View/monitor\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/unassigned` — الطلاب بلا فريق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Critical table\]
  - Row 2: \[supervisor grouping\]
  - Actions: \[Manual assign\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/incomplete-locks` — طلب قفل ناقص

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Requests table\]
  - Actions: \[Approve/reject\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/teams` — إدارة الفرق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Team table\]
  - Row 2: \[filters\]
  - Actions: \[Transfer\] \| \[unlock\] \| \[bulk lock\]
- **Special States:** locked restrictions
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/transfers` — نقل الفريق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Source/destination supervisor\]
  - Actions: \[Transfer\]
- **Special States:** capacity conflict
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/bulk-lock` — قفل جماعي

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Supervisor selector\]
  - Row 2: \[teams\]
  - Actions: \[Bulk lock\]
- **Special States:** partial failures
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/stage-templates` — قوالب المراحل

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Template editor\]
  - Actions: \[Create/update/extend\]
- **Special States:** locked stage
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/stages/:id/extension` — تمديد موعد

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Current deadline\]
  - Row 2: \[extension form\]
  - Actions: \[Extend\]
- **Special States:** validation
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/reports` — التقارير

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[KPI\]
  - Row 2: \[charts/tables\]
  - Row 3: \[filters\]
  - Actions: \[Export\]
- **Special States:** no data
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/exports/grades` — تصدير الدرجات

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Export options\]
  - Actions: \[Excel/PDF\]
- **Special States:** generation error
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/coordinator/exports/final-lists` — التصدير النهائي

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Registrations\] \[Unassigned\] \[Teams\]
  \[Incomplete Locks\] \[Stage Templates\] \[Reports\] \[Exports\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[List export options\]
  - Actions: \[Excel/PDF\]
- **Special States:** generation error
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/faculties` — إدارة الكليات

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Table\]
  - Row 2: \[form\]
  - Actions: \[CRUD\]
- **Special States:** empty, validation
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/departments` — إدارة الأقسام

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Table\]
  - Row 2: \[faculty filter\]
  - Row 3: \[form\]
  - Actions: \[CRUD\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/academic-terms` — إدارة الفترات

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Terms table\]
  - Row 2: \[form\]
  - Actions: \[CRUD\]
- **Special States:** active term conflict
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/users` — إدارة المستخدمين

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Table\]
  - Row 2: \[filters\]
  - Row 3: \[role\]
  - Actions: \[Create/disable/delete/change role/reset\]
- **Special States:** empty, forbidden
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/preapproved-students` — القائمة المسبقة

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Upload\]
  - Row 2: \[preview\]
  - Row 3: \[validation\]
  - Actions: \[Upload\]
- **Special States:** invalid rows
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/settings` — الإعدادات العامة

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[File limits\]
  - Row 2: \[security settings\]
  - Actions: \[Save\]
- **Special States:** validation
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/admin/audit-logs` — سجل التدقيق

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Table\]
  - Row 2: \[filters\]
  - Row 3: \[entity details\]
  - Actions: \[View/export if allowed\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/notifications` — الإشعارات

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Supervisors\]
  [Alternatives](#alternatives) \[Team\] \[Invitations\] \[Stages\]
  \[Submissions\] \[Evaluations\] \[Conversation\] \[Meetings\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[Notification list\]
  - Row 2: \[unread count\]
  - Actions: \[Mark read/all\]
- **Special States:** empty
- **Footer:** \[Version\] \[Help Link\]

### Screen: `/health` — الصحة

- **Header:** \[Logo\] \[Page Title\] \[Notifications Bell\] \[Profile
  Menu\]
- **Sidebar:** \[Dashboard\] \[Faculties\] \[Departments\] \[Academic
  Terms\] \[Users\] \[Preapproved Students\] \[Settings\] \[Audit Logs\]
- **Main Content:**
  - Row 1: \[Breadcrumb/Title\] \[DB/Redis/Storage status\]
  - Actions: \[Refresh\]
- **Special States:** degraded/error
- **Footer:** \[Version\] \[Help Link\]

## 6.8 Shared Components

| Component               | الوصف                                         |
|-------------------------|-----------------------------------------------|
| `Button`                | إجراء أساسي/ثانوي مع حالات loading وdisabled. |
| `Card`                  | عرض ملخصات وKPI وحالات.                       |
| `Table`                 | جداول البيانات مع pagination وfiltering.      |
| `Modal`                 | تأكيد العمليات الحساسة والنماذج القصيرة.      |
| `Toast`                 | رسائل النجاح/الفشل غير المتطفلة.              |
| `Form`                  | طبقة نماذج موحدة مع validation.               |
| `Input`                 | إدخال نصي.                                    |
| `Select`                | اختيار عنصر من قائمة.                         |
| `Tag`                   | عرض وسم المشرف.                               |
| `Badge`                 | عرض الحالة مثل Locked/Late/Pending.           |
| `Pagination`            | تنقل صفحات النتائج.                           |
| `FilterBar`             | فلترة التقارير والقوائم.                      |
| `FileUploader`          | اختيار/رفع ملف مع التحقق من النوع والحجم.     |
| `SubmissionVersionList` | عرض النسخ المتاحة للتسليم.                    |
| `ScoreInput`            | إدخال Pass/Fail أو 0–100 بحسب نوع المرحلة.    |
| `NotificationBell`      | جرس الإشعارات وعدد غير المقروء.               |
| `NotificationList`      | صفحة الإشعارات.                               |
| `ChatComposer`          | كتابة رسالة قناة الفريق.                      |
| `ChatMessageList`       | عرض رسائل الفريق.                             |
| `MeetingForm`           | إنشاء/تعديل اجتماع.                           |
| `MinutesEditor`         | محرر نصي لمحضر الاجتماع.                      |
| `KpiCard`               | KPI في لوحات المنسق.                          |
| `ExportButton`          | بدء تصدير Excel/PDF.                          |
| `EmptyState`            | حالة عدم وجود بيانات.                         |
| `LoadingState`          | حالة التحميل.                                 |
| `ErrorState`            | حالة الخطأ مع إمكانية إعادة المحاولة.         |
| `ConfirmDialog`         | تأكيد العمليات الحساسة.                       |

## 6.9 نقاط تحتاج قراراً من المالك

- SRS يحدد المتطلبات الوظيفية والتقنيات لكنه لا يحدد أسماء React Routes
  النهائية؛ المسارات أعلاه تنظيم مقترح يحتاج اعتماداً.
- SRS لا يحدد تصميم Wireframe بصرياً أو ترتيب Sidebar النهائي.
- SRS لا يحدد ما إذا كانت بعض الشاشات ستكون شاشة مستقلة أو Modal/Drawer.
- SRS لا يحدد navigation hierarchy النهائي بين الطالب وقائد الفريق؛
  المقترح يفصل الصلاحيات مع مشاركة بعض الشاشات.

## 6.10 Navigation Hierarchy

### الطالب `student`

``` text
Dashboard
├── Supervisors
│   ├── Supervisor Details
│   ├── Register
│   └── Alternatives
├── Team
│   ├── Members
│   └── Stages
├── Invitations
├── Submissions
├── Evaluations
├── Conversation
├── Meetings
└── Notifications
```

### قائد الفريق `team_leader`

``` text
Dashboard
├── Supervisors
├── Team
│   ├── Manage Members
│   ├── Invitations
│   └── Stages
├── Submissions
├── Evaluations
├── Conversation
├── Meetings
├── Meeting Minutes
└── Notifications
```

### المشرف `supervisor`

``` text
Dashboard
├── Profile
│   └── Tags
├── Students
├── Teams
│   ├── Team Details
│   └── Incomplete Lock Requests
├── Stage Templates
├── Submissions
│   └── Revision Requests
├── Evaluations
├── Meetings
│   └── Minutes
├── Conversation
└── Notifications
```

### المنسق `coordinator`

``` text
Dashboard
├── Term Setup
├── Registrations
├── Unassigned Students
├── Incomplete Lock Requests
├── Teams
│   ├── Transfers
│   ├── Unlock
│   └── Bulk Lock
├── Stage Templates
├── Deadline Extensions
├── Reports
├── Exports
└── Notifications
```

### الأدمن `admin`

``` text
Administration
├── Faculties
├── Departments
├── Academic Terms
├── Users
├── Preapproved Students
├── Settings
└── Audit Logs
```
