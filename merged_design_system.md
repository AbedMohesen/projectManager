---
version: 1.3
name: Academic-Enterprise-Design-System
description: An authoritative, dignified academic design system tailored for the University Graduation Projects Platform (Reference: Islamic University of Gaza). Optimized for Arabic RTL interfaces with English LTR support, featuring IBM Plex Sans Arabic typography, academic royal blue palette, clear visual hierarchy, and institutional integrity.

colors:
  # Academic Brand Palette
  primary: "#1e40af"            # Royal Academic Blue (Blue 800)
  primary-hover: "#1d4ed8"      # Blue 700
  primary-active: "#172554"     # Blue 950
  primary-light: "#eff6ff"      # Blue 50
  primary-border: "#bfdbfe"     # Blue 200
  on-primary: "#ffffff"

  # Secondary & Accents
  secondary: "#0d9488"          # Academic Teal (Teal 600)
  secondary-hover: "#0f766e"    # Teal 700
  secondary-light: "#f0fdfa"    # Teal 50
  on-secondary: "#ffffff"

  accent-amber: "#d97706"       # Amber 600 (Deadlines, Urgent Notice)
  accent-amber-light: "#fffbeb" # Amber 50

  # Neutral Surfaces & Canvas
  canvas: "#ffffff"             # Pure White
  canvas-subtle: "#f8fafc"      # Slate 50 (App background)
  canvas-muted: "#f1f5f9"       # Slate 100 (Borders / table headers)
  canvas-dark: "#0f172a"        # Slate 900 (Sidebar / Dark band)
  on-dark: "#ffffff"

  # Borders & Dividers
  border: "#e2e8f0"             # Slate 200
  border-strong: "#cbd5e1"      # Slate 300
  border-subtle: "#f1f5f9"      # Slate 100

  # Text & Typography Inks
  ink: "#0f172a"                # Slate 900 (High contrast headlines)
  body: "#334155"               # Slate 700 (Primary reading text)
  mute: "#64748b"               # Slate 500 (Secondary metadata, placeholders)
  disabled: "#94a3b8"           # Slate 400

  # Semantic Feedback
  success: "#15803d"            # Green 700 (Passed, Active, Verified)
  success-bg: "#f0fdf4"         # Green 50
  success-border: "#bbf7d0"     # Green 200

  warning: "#b45309"            # Amber 700 (Pending, Incomplete, Late)
  warning-bg: "#fffbeb"         # Amber 50
  warning-border: "#fde68a"     # Amber 200

  danger: "#b91c1c"             # Red 700 (Failed, Rejected, Locked, Error)
  danger-bg: "#fef2f2"          # Red 50
  danger-border: "#fecaca"      # Red 200

  info: "#0369a1"               # Sky 700 (Information, Notification)
  info-bg: "#f0f9ff"            # Sky 50
  info-border: "#bae6fd"        # Sky 200

typography:
  display-hero:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 34px
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.5px"
  display-xl:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.30
    letterSpacing: "-0.3px"
  display-lg:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0px"
  display-md:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.40
    letterSpacing: "0px"
  display-sm:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.45
    letterSpacing: "0px"
  body-lg:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.60
    letterSpacing: "0px"
  body-md:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.60
    letterSpacing: "0px"
  body-sm:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.50
    letterSpacing: "0px"
  caption:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.40
    letterSpacing: "0px"
  caption-uppercase:
    fontFamily: "'IBM Plex Mono', 'JetBrains Mono', monospace"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1.40
    letterSpacing: "0.5px"
    textTransform: uppercase
  button-md:
    fontFamily: "'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.40
    letterSpacing: "0px"
  code-snippet:
    fontFamily: "'IBM Plex Mono', 'JetBrains Mono', monospace"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.50

rounded:
  none: 0px
  xs: 2px
  sm: 4px
  card: 8px
  md: 8px
  lg: 12px
  xl: 16px
  pill-md: 20px
  pill-lg: 9999px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  4xl: 48px
  5xl: 64px

shadows:
  none: "none"
  sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)"
  card: "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.04)"
  md: "0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)"
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.04)"
  modal: "0 20px 25px -5px rgb(0 0 0 / 0.15), 0 8px 10px -6px rgb(0 0 0 / 0.1)"

components:
  # Navigation & Layout Chrome
  nav-bar:
    backgroundColor: "{colors.canvas}"
    borderColor: "{colors.border}"
    textColor: "{colors.ink}"
    padding: "{spacing.md} {spacing.2xl}"
    shadow: "{shadows.sm}"
  sidebar:
    backgroundColor: "{colors.canvas-subtle}"
    borderColor: "{colors.border}"
    activeIndicator: "{colors.primary}"
    padding: "{spacing.xl} {spacing.lg}"
  nav-link:
    textColor: "{colors.body}"
    activeTextColor: "{colors.primary}"
    typography: "{typography.body-md}"

  # Buttons
  button-primary:
    backgroundColor: "{colors.primary}"
    hoverBackgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
    borderColor: "{colors.primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.lg}"
  button-secondary:
    backgroundColor: "{colors.canvas}"
    hoverBackgroundColor: "{colors.canvas-muted}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border-strong}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.lg}"
  button-danger:
    backgroundColor: "{colors.danger}"
    hoverBackgroundColor: "#991b1b"
    textColor: "{colors.on-primary}"
    borderColor: "{colors.danger}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.lg}"
  button-outline-primary:
    backgroundColor: "{colors.canvas}"
    hoverBackgroundColor: "{colors.primary-light}"
    textColor: "{colors.primary}"
    borderColor: "{colors.primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.lg}"
  button-icon-circular:
    backgroundColor: "{colors.canvas}"
    hoverBackgroundColor: "{colors.canvas-muted}"
    textColor: "{colors.body}"
    borderColor: "{colors.border}"
    rounded: "{rounded.full}"
    padding: "{spacing.sm}"

  # Inputs & Forms
  text-input:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "{colors.border-strong}"
    focusBorderColor: "{colors.primary}"
    placeholderColor: "{colors.mute}"
    typography: "{typography.body-md}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.md}"
  form-label:
    textColor: "{colors.ink}"
    typography: "{typography.display-sm}"
    marginEnd: "{spacing.xs}"

  # Badges & Status Chips
  badge-chip:
    backgroundColor: "{colors.canvas-muted}"
    textColor: "{colors.body}"
    borderColor: "{colors.border}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill-md}"
    padding: "{spacing.xxs} {spacing.sm}"
  badge-success:
    backgroundColor: "{colors.success-bg}"
    textColor: "{colors.success}"
    borderColor: "{colors.success-border}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill-md}"
    padding: "{spacing.xxs} {spacing.sm}"
  badge-warning:
    backgroundColor: "{colors.warning-bg}"
    textColor: "{colors.warning}"
    borderColor: "{colors.warning-border}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill-md}"
    padding: "{spacing.xxs} {spacing.sm}"
  badge-danger:
    backgroundColor: "{colors.danger-bg}"
    textColor: "{colors.danger}"
    borderColor: "{colors.danger-border}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill-md}"
    padding: "{spacing.xxs} {spacing.sm}"

  # Academic Cards & Panels
  card-content:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.body}"
    borderColor: "{colors.border}"
    rounded: "{rounded.card}"
    shadow: "{shadows.card}"
    padding: "{spacing.xl}"
  card-supervisor:
    backgroundColor: "{colors.canvas}"
    borderColor: "{colors.border}"
    rounded: "{rounded.card}"
    shadow: "{shadows.card}"
    padding: "{spacing.xl}"
    capacityBarFilled: "{colors.primary}"
    capacityBarRemaining: "{colors.canvas-muted}"
  card-stat:
    backgroundColor: "{colors.canvas}"
    borderColor: "{colors.border}"
    rounded: "{rounded.card}"
    shadow: "{shadows.sm}"
    padding: "{spacing.lg}"
    titleTypography: "{typography.caption}"
    valueTypography: "{typography.display-lg}"

  # Data Table (Students, Teams, Submissions, Reports)
  data-table:
    backgroundColor: "{colors.canvas}"
    headerBackground: "{colors.canvas-subtle}"
    headerTextColor: "{colors.mute}"
    headerTypography: "{typography.caption}"
    rowBorderColor: "{colors.border-subtle}"
    rowTextColor: "{colors.body}"
    rowTypography: "{typography.body-md}"
    rowPadding: "{spacing.md} {spacing.lg}"
    hoverBackground: "{colors.canvas-subtle}"

  # Modal & Toast
  modal-surface:
    backgroundColor: "{colors.canvas}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
    shadow: "{shadows.modal}"
    padding: "{spacing.2xl}"
  toast-surface:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.md}"
    shadow: "{shadows.lg}"
    padding: "{spacing.md} {spacing.lg}"
    typography: "{typography.body-sm}"

  # Stage Timeline & Academic Workflow
  timeline-step:
    activeColor: "{colors.primary}"
    completedColor: "{colors.success}"
    pendingColor: "{colors.mute}"
    lineColor: "{colors.border}"

---

## 1. فلسفة التصميم (Design Philosophy)

صُممت منظومة التصميم الأكاديمية (**Academic-Enterprise Design System**) خصيصاً لتلائم بيئة الجامعات ومشاريع التخرج الرسمية (نموذج الجامعة الإسلامية بغزة). 

### المبادئ الجوهرية:
1. **الرصانة والوقار الأكاديمي:**
   - التخلي عن الألوان الصاخبة والتجارية والخطوط الإعلانية الضخمة.
   - اعتماد الأزرق الملكي الأكاديمي (`#1e40af`) كلون رئيسي يعبر عن الموثوقية والمؤسسية، مدعوماً بلون التيل/الزمردي (`#0d9488`) للمسات الفرعية.
2. **العربية أولاً (RTL-First Architecture):**
   - استخدام الخط العربي الهندسي المتزن **IBM Plex Sans Arabic** كخط أساسي لقراءة الشاشات والواجهات الإدارية، مع دعم **Cairo** كبديل مدعوم.
   - استخدام **IBM Plex Mono** للأرقام الجامعية، المعرفات، والتواريخ.
   - الاعتماد الصارم على الخصائص المنطقية في التنسيق (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`) لضمان تكامل مثالي بين العربية والإنجليزية.
3. **الوضوح الإداري ومكافحة التشتت:**
   - الواجهات مخصصة للعمليات الأكاديمية (تسجيل، تشكيل فرق، تسليم ملفات، تقييم درجات، محاضر اجتماعات، تدقيق).
   - بطاقات واضحة السعات والحدود (`card-supervisor`, `card-team`, `data-table`) تبرز الشواغر المتبقية والحالات الحرجة فوراً.

---

## 2. لوحة الألوان (Color Tokens)

### 2.1 الألوان المؤسسية (Brand Colors)
- **الأزرق الأكاديمي (Primary):** `#1e40af` — اللون الأساسي للأزرار الفعالة، الأيقونات النشطة، وعناوين الأقسام.
- **أزرق التفاعل (Primary Hover):** `#1d4ed8` — عند تمرير المؤشر (Hover).
- **أزرق داكن (Primary Active):** `#172554` — عند الضغط الفعلي (Active).
- **خلفية زرقاء خفيفة (Primary Light):** `#eff6ff` — لخلفيات العناصر المختارة والبطاقات النشطة.
- **الأخضر الأكاديمي (Secondary / Teal):** `#0d9488` — للمؤشرات والوسوم الإيجابية والإحصاءات.

### 2.2 ألوان النصوص والأسطح
- **الحبر الداكن (Ink):** `#0f172a` — العناوين الرئيسية والنصوص عالية التباين.
- **نص المتن (Body Text):** `#334155` — قراءة النصوص، الفقرات، ومحتوى الجداول.
- **نص هادئ (Mute Text):** `#64748b` — البيانات الوصفية، التواريخ، وعناوين الجداول الثانوية.
- **السطح الناصع (Canvas):** `#ffffff` — البطاقات، القوائم المنبثقة، وحقول الإدخال.
- **السطح الهادئ (Canvas Subtle):** `#f8fafc` — خلفية الشاشات العامة لمنع إجهاد العين.

### 2.3 الألوان الدلالية الأكاديمية (Semantic Colors)
- **النجاح والاعتماد (Success):** `#15803d` مع خلفية `#f0fdf4` — (Pass، مقفل مكتملاً، معتمد).
- **التحذير والتعليق (Warning):** `#b45309` مع خلفية `#fffbeb` — (قيد التشكيل، فريق ناقص، تسليم متأخر، معلق).
- **الخطر والرفض (Danger):** `#b91c1c` مع خلفية `#fef2f2` — (Fail، مرفوض، مقعد مكتمل، ملغى).
- **المعلومات (Info):** `#0369a1` مع خلفية `#f0f9ff` — (إشعارات، تنبيهات النظام، مواعيد مجدولة).

---

## 3. التيبوغرافيا (Typography)

### 3.1 الخطوط المعتمدة
- **الخط الأساسي العربي:** `'IBM Plex Sans Arabic', 'Cairo', system-ui, sans-serif`
  - يمتاز بالوضوح الاستثنائي للأحرف العربية على شاشات الحواسيب والأجهزة الذكية، وتناسقه العالي مع الواجهات الرقمية.
- **الخط اللاتيني والأكواد:** `'IBM Plex Mono', 'JetBrains Mono', monospace`
  - مخصص للأرقام الجامعية (University ID)، رموز المقررات، التواريخ، والـ Hashes.

### 3.2 سلم القياسات الطباعية (Scale)

| المسمى الطباعي | الحجم | الوزن | ارتفاع السطر | الاستخدام الأكاديمي |
|---|---|---|---|---|
| `{typography.display-hero}` | 34px | 800 (Bold) | 1.25 | عنوان الصفحة الرئيسية وعناوين المراحل الكبرى |
| `{typography.display-xl}` | 28px | 700 (Bold) | 1.30 | عناوين الأقسام الرئيسية (لوحة المشرف، لوحة المنسق) |
| `{typography.display-lg}` | 22px | 700 (Bold) | 1.35 | عناوين البطاقات الكبيرة والمودالز (Modals) |
| `{typography.display-md}` | 18px | 600 (SemiBold) | 1.40 | عناوين الفرق، اسم المشرف، أسماء المراحل |
| `{typography.display-sm}` | 16px | 600 (SemiBold) | 1.45 | عناوين حقول الإدخال وبنود القوائم |
| `{typography.body-lg}` | 16px | 500 (Medium) | 1.60 | مقدمات النصوص، ملخص المحاضر، الوصف الأكاديمي |
| `{typography.body-md}` | 14px | 400 (Regular) | 1.60 | النصوص العامة، محتوى الجداول، شروحات المتطلبات |
| `{typography.body-sm}` | 13px | 400 (Regular) | 1.50 | الملاحظات الفرعية، نصوص المساعدة تحت الحقول |
| `{typography.caption}` | 12px | 500 (Medium) | 1.40 | شارات الحالة (Badges)، التواريخ، الوسوم (Tags) |
| `{typography.caption-uppercase}` | 11px | 600 (SemiBold) | 1.40 | الأرقام الجامعية والمعرفات التقنية (Mono) |
| `{typography.button-md}` | 14px | 600 (SemiBold) | 1.40 | نصوص أزرار الإجراءات |

---

## 4. القياسات والمسافات (Layout & Geometry)

### 4.1 سلم المسافات (Spacing Scale)
- **الوحدة الأساسية:** 4px
- `xxs`: 2px | `xs`: 4px | `sm`: 8px | `md`: 12px | `lg`: 16px | `xl`: 20px | `2xl`: 24px | `3xl`: 32px | `4xl`: 48px | `5xl`: 64px.

### 4.2 استدارة الحواف (Corner Radius)
- `{rounded.xs}` (2px): الشارات الدقيقة والخطوط الرفيعة.
- `{rounded.sm}` (4px): عناصر القوائم المنسدلة، أزرار الأدوات الدقيقة.
- `{rounded.md}` / `{rounded.card}` (8px): بطاقات النظام، حقول الإدخال، الأزرار الأساسية.
- `{rounded.lg}` (12px): النوافذ المنبثقة (Modals)، اللوحات الرئيسية.
- `{rounded.pill-md}` (20px): وسوم المشرفين وشارات الحالات (Badges).
- `{rounded.full}` (9999px): الصور الشخصية (Avatars) وأزرار الأيقونات الدائرية.

### 4.3 الظلال والعمق (Elevation)
- اعتماد ظلال خفيفة ناعمة تمنح عمقاً وظيفياً دون تشتيت بصري:
  - `shadows.card`: للبطاقات الافتراضية لمنحها انفصالاً ناعماً عن خلفية الصفحة.
  - `shadows.modal`: للنوافذ المنبثقة للتركيز على المهمة الحالية.

---

## 5. مكونات الواجهة الأكاديمية (Academic Components)

### 5.1 الأزرار (Buttons)
- **`button-primary`**:
  - خلفية: `{colors.primary}` (`#1e40af`)
  - نص: `{colors.on-primary}` (`#ffffff`)
  - خط: `{typography.button-md}` (14px, وزن 600)
  - حواف: `{rounded.md}` (8px)
  - حشو: `{spacing.sm} {spacing.lg}` (8px 16px)
  - حالات: hover (`#1d4ed8`), active (`#172554`), disabled (`opacity: 0.5; cursor: not-allowed`).
- **`button-secondary`**:
  - خلفية: `{colors.canvas}`
  - إطار: 1px صلب `{colors.border-strong}`
  - نص: `{colors.ink}`
  - hover: خلفية `{colors.canvas-muted}`.
- **`button-danger`**:
  - مخصص لإجراءات: فك القفل الاستثنائي، حذف العضو، رفض التسليم، إلغاء الاجتماع.
  - خلفية: `{colors.danger}` (`#b91c1c`)
  - نص: `{colors.on-primary}`.

### 5.2 حقول الإدخال (Form Inputs)
- **`text-input`**:
  - خلفية: `{colors.canvas}`
  - إطار: 1px صلب `{colors.border-strong}`
  - تركيز (Focus): إطار `{colors.primary}` مع حلقة تركيز خفيفة `box-shadow: 0 0 0 3px rgba(30, 64, 175, 0.15)`.
  - نص: `{colors.ink}`
  - نص توضيحي: `{colors.mute}`.

### 5.3 بطاقة المشرف الأكاديمي (`card-supervisor`)
- صُممت خصيصاً لتسهيل اختيار الطالب لمشرفه وسعته:
  - إطار: `{colors.border}` مع ظل `{shadows.card}`.
  - عنوان: اسم المشرف ورتبته الأكاديمية (`{typography.display-md}`).
  - وسوم المجالات (Tags): رقائق `{badge-chip}` قابلة للفلترة.
  - شريط السعة المتبقية (Capacity Progress Bar):
    - لون الشريط الممتلئ: `{colors.primary}` (أو `{colors.danger}` عند امتلاء السعة).
    - نسبة السعة المتبقية: رقم واضح (مثال: `المقاعد المتبقية: 3 / 10`).
  - زر الإجراء: `button-primary` (حجز وتسجيل) أو معطل (`المقاعد اكتملت`).

### 5.4 بطاقة الفريق ومتابعة النصاب (`card-team`)
- تُظهر أعضاء الفريق، القائد (Leader Badge)، والشواغر المتبقية وصولاً للنصاب (Default: 5).
- شارة القفل التلقائي (`Locked Badge`): تظهر بوضوح فور اكتمال الفريق.
- في حالة الفريق الناقص: تبرز شارة صفراء (`فريق ناقص - يحتاج قرار المنسق`).

### 5.5 جدول البيانات الأكاديمي (`data-table`)
- رأس الجدول: خلفية `{colors.canvas-subtle}` مع نص `{colors.mute}` بحجم 12px ووزن 600.
- الصفوف: خطوط فاصلة رفيعة `{colors.border-subtle}` مع تأثير Hover هادئ.
- الخلايا: دعم محاذاة RTL الطبيعية (الأرقام والرموز تبدأ بوضوح).

---

## 6. قواعد صارمة للتطبيق (Do's & Don'ts)

### افعل (Do):
1. **التزم دائماً بالخصائص المنطقية** في Tailwind و CSS (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start`, `text-end`).
2. **استخدم خط `IBM Plex Sans Arabic`** لجميع الشاشات والمكونات النصية.
3. **أبرز حالات السعة والقفل بوضوح تام** لمساعدة الطالب والمنسق على اتخاذ القرارات دون لبس.
4. **وفر حالات واضحة لكل مكوّن:** (Default, Hover, Active, Focus, Disabled, Loading, Empty State).
5. **حافظ على التباين اللوني العالي** لسهولة قراءة الدرجات والملاحظات الأكاديمية.

### لا تفعل (Don't):
1. **لا تستخدم ألواناً تجارية فاقعة** (مثل أحمر فودافون الصارخ أو التدرجات النيونية).
2. **لا تستخدم خطوطاً لا تدعم الحروف العربية بدقة** (مثل Manuka أو PolySans).
3. **لا تستخدم أحجام خطوط عملاقة** (أكبر من 36px) داخل المنصة الإدارية، فالمنصة نظام معلوماتي وعملياتي وليست صفحة هبوط إعلانية.
4. **لا تستخدم خصائص التنسيق الفيزيائية** (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`) حتى لا ينهار تخطيط الواجهة في بيئة الـ RTL.
5. **لا تبتكر ألواناً أو حواف عشوائية** خارج لوحة المنظومة المعتمدة.