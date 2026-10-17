# دليل النشر والتجهيز لبيئة الاختبار والتكامل (Staging Deployment Guide)

يوضح هذا الدليل الخطوات المعتمدة لنشر منصة إدارة مشاريع التخرج الأكاديمية على خادم Staging أو بيئة الإنتاج، لضمان استقرار وجاهزية النظام.

---

## 1. المتطلبات البرمجية للبيئة (Server Requirements)
- **نظام التشغيل**: Ubuntu 22.04 LTS أو 24.04 LTS (أو أي بيئة Linux متوافقة).
- **PHP**: إصدار 8.2 أو أحدث، مع الامتدادات التالية:
  - `bcmath`, `ctype`, `curl`, `dom`, `fileinfo`, `gd` (أو `imagick`), `json`, `mbstring`, `openssl`, `pcre`, `pdo`, `pdo_mysql` أو `pdo_pgsql`, `tokenizer`, `xml`, `zip`.
- **Node.js**: إصدار 20 LTS أو 22 LTS مع `npm`.
- **خادم الويب**: Nginx 1.22+ مع شهادة SSL (Let's Encrypt).
- **قاعدة البيانات**: PostgreSQL 15+ أو MySQL 8.0+.
- **خادم الذاكرة والرسائل**: Redis 7.0+ (للتخزين المؤقت وطوابير المهام وWebSockets).

---

## 2. خطوات التجهيز البرمجي (Backend Setup)

### أ. تنزيل الكود وضبط الصلاحيات
```bash
git clone <repository_url> /var/www/projects-management
cd /var/www/projects-management/backend
sudo chown -R www-data:www-data storage bootstrap/cache
sudo chmod -R 775 storage bootstrap/cache
```

### ب. تثبيت الاعتمادات المحسنة
```bash
composer install --no-dev --optimize-autoloader
```

### ج. إعداد متغيرات البيئة (`.env`)
```bash
cp .env.example .env
php artisan key:generate
```
تأكد من ضبط المتغيرات التالية لبيئة Staging:
```env
APP_ENV=staging
APP_DEBUG=false
APP_URL=https://staging.projects-platform.edu

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=projects_staging
DB_USERNAME=staging_user
DB_PASSWORD=SecurePasswordHere

QUEUE_CONNECTION=redis
CACHE_STORE=redis
SESSION_DRIVER=redis

REVERB_APP_ID=projects-staging
REVERB_APP_KEY=projects-staging-key
REVERB_APP_SECRET=projects-staging-secret
REVERB_HOST="staging.projects-platform.edu"
REVERB_PORT=443
REVERB_SCHEME=https
```

### د. ترحيل قاعدة البيانات وربط التخزين
```bash
php artisan migrate --force
php artisan storage:link
php artisan reports:refresh
```

### هـ. تحسين وضغط التخزين المؤقت (Cache Warming)
```bash
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

---

## 3. خطوات بناء وتجهيز الواجهة الأمامية (Frontend Build)

```bash
cd /var/www/projects-management/frontend
npm ci
npm run build
```
يتم توليد ملفات الإنتاج المترجمة في مجلد `/var/www/projects-management/frontend/dist`.

---

## 4. إعداد خادم Nginx

نموذج تهيئة Nginx (`/etc/nginx/sites-available/projects-staging.conf`):
```nginx
server {
    listen 80;
    server_name staging.projects-platform.edu;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name staging.projects-platform.edu;

    ssl_certificate /etc/letsencrypt/live/staging.projects-platform.edu/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/staging.projects-platform.edu/privkey.pem;

    # Frontend Single Page Application
    root /var/www/projects-management/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API & Interactive Documentation
    location ~ ^/(api|docs|sanctum) {
        root /var/www/projects-management/backend/public;
        try_files $uri $uri/ /index.php?$query_string;

        location ~ \.php$ {
            include snippets/fastcgi-php.conf;
            fastcgi_pass unix:/var/run/php/php8.2-fpm.sock;
            fastcgi_param SCRIPT_FILENAME /var/www/projects-management/backend/public$fastcgi_script_name;
            include fastcgi_params;
        }
    }

    # WebSockets (Laravel Reverb)
    location /app {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
    }
}
```

---

## 5. إدارة العمليات الخلفية عبر Supervisor

### أ. مشغل الطوابير (Queue Worker)
`/etc/supervisor/conf.d/projects-worker.conf`:
```ini
[program:projects-worker]
process_name=%(program_name)s_%(process_num)02d
command=php /var/www/projects-management/backend/artisan queue:work redis --sleep=3 --tries=3 --max-time=3600
autostart=true
autorestart=true
user=www-data
numprocs=2
redirect_stderr=true
stdout_logfile=/var/log/supervisor/projects-worker.log
```

### ب. خادم Reverb للمحادثات الفورية (WebSockets)
`/etc/supervisor/conf.d/projects-reverb.conf`:
```ini
[program:projects-reverb]
command=php /var/www/projects-management/backend/artisan reverb:start --port=8080
autostart=true
autorestart=true
user=www-data
redirect_stderr=true
stdout_logfile=/var/log/supervisor/projects-reverb.log
```

### ج. المهام المجدولة (Cron)
أضف السطر التالي إلى crontab خادم www-data:
```bash
* * * * * cd /var/www/projects-management/backend && php artisan schedule:run >> /dev/null 2>&1
```

---

## 6. قائمة التحقق النهائية قبل الإطلاق (Staging Checklist)
- [x] كافة اختبارات الوحدة والميزات في الـ Backend تمر بنجاح (183 اختباراً، 748 تأكيداً).
- [x] اختبارات Vitest في الـ Frontend تمر بنجاح 100% (13 اختباراً).
- [x] بناء الحزمة المترجمة `npm run build` يعمل بنجاح بدون أخطاء.
- [x] الجداول المادية المجمعة (Materialized Views) تم إنشاؤها وتحديثها.
- [x] التوثيق التفاعلي للـ API متاح ويعمل عبر `/docs` و `/api/documentation`.
- [x] دليل المستخدم متاح داخل التطبيق عبر صفحة `/guide` والدلائل المكتوبة في مجلد `docs/`.
