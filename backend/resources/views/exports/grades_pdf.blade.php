<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>كشف الدرجات الأكاديمية لمشاريع التخرج</title>
    <style>
        @page {
            margin: 15mm 12mm 20mm 12mm;
            size: a4 portrait;
        }
        body {
            font-family: 'dejavu sans', sans-serif;
            font-size: 10pt;
            color: #1e293b;
            line-height: 1.4;
            direction: rtl;
            text-align: right;
            margin: 0;
            padding: 0;
        }
        .header-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 12px;
            border-bottom: 2px solid #1e40af;
            padding-bottom: 8px;
        }
        .header-table td {
            vertical-align: middle;
        }
        .institution-title {
            font-size: 11pt;
            font-weight: bold;
            color: #0f172a;
            line-height: 1.5;
        }
        .report-title-box {
            text-align: center;
            background-color: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 6px 12px;
        }
        .report-title {
            font-size: 13pt;
            font-weight: bold;
            color: #1e40af;
            margin: 0;
        }
        .report-subtitle {
            font-size: 8.5pt;
            color: #64748b;
            margin-top: 2px;
        }
        .emblem-box {
            text-align: left;
            font-size: 8.5pt;
            color: #475569;
            line-height: 1.5;
        }
        .meta-table {
            width: 100%;
            border-collapse: collapse;
            background-color: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            margin-bottom: 15px;
            font-size: 8.5pt;
        }
        .meta-table td {
            padding: 5px 10px;
            border: 1px solid #e2e8f0;
        }
        .meta-label {
            font-weight: bold;
            color: #334155;
            width: 18%;
            background-color: #e2e8f0;
        }
        .meta-value {
            color: #0f172a;
            width: 32%;
        }
        .grades-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            font-size: 8.5pt;
        }
        .grades-table th {
            background-color: #1e40af;
            color: #ffffff;
            font-weight: bold;
            padding: 6px 4px;
            border: 1px solid #1e3a8a;
            text-align: center;
        }
        .grades-table td {
            padding: 5px 4px;
            border: 1px solid #cbd5e1;
            text-align: center;
        }
        .grades-table tr:nth-child(even) {
            background-color: #f8fafc;
        }
        .student-name-col {
            text-align: right !important;
            padding-right: 6px !important;
            font-weight: bold;
            color: #0f172a;
        }
        .score-col {
            font-weight: bold;
            color: #1e40af;
            font-size: 9pt;
        }
        .grade-badge-pass {
            color: #15803d;
            font-weight: bold;
        }
        .grade-badge-fail {
            color: #b91c1c;
            font-weight: bold;
        }
        .stats-summary {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            font-size: 8.5pt;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
        }
        .stats-summary td {
            padding: 6px 10px;
            border: 1px solid #e2e8f0;
            text-align: center;
        }
        .signatures-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
            font-size: 9pt;
        }
        .signatures-table td {
            width: 33.33%;
            text-align: center;
            vertical-align: top;
            padding: 10px;
        }
        .signature-title {
            font-weight: bold;
            color: #1e293b;
            margin-bottom: 40px;
        }
        .signature-line {
            border-top: 1px dashed #64748b;
            width: 75%;
            margin: 0 auto 5px auto;
        }
        .signature-name {
            font-size: 8pt;
            color: #64748b;
        }
        .footer-note {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            font-size: 7.5pt;
            color: #94a3b8;
            text-align: center;
            border-top: 1px solid #e2e8f0;
            padding-top: 4px;
        }
    </style>
</head>
<body>

    <!-- Header Section -->
    <table class="header-table">
        <tr>
            <td style="width: 35%;">
                <div class="institution-title">
                    الجمهورية اليمنية<br>
                    وزارة التعليم العالي والبحث العلمي<br>
                    جامعة العلوم والتكنولوجيا<br>
                    عمادة كلية الحاسوب وتكنولوجيا المعلومات
                </div>
            </td>
            <td style="width: 35%;">
                <div class="report-title-box">
                    <h1 class="report-title">كشف رصد الدرجات الأكاديمية</h1>
                    <div class="report-subtitle">مشروعات التخرج الأكاديمية — الدرجات الرقمية الرسمية</div>
                </div>
            </td>
            <td style="width: 30%;" class="emblem-box">
                <strong>وحدة مشاريع التخرج</strong><br>
                تاريخ الإصدار: {{ date('Y-m-d') }}<br>
                رقم التقرير: GP-{{ date('Y') }}-{{ rand(1000, 9999) }}<br>
                الحالة: كشف درجات معتمد
            </td>
        </tr>
    </table>

    <!-- Metadata Section -->
    <table class="meta-table">
        <tr>
            <td class="meta-label">الفصل الدراسي:</td>
            <td class="meta-value">{{ $termName ?? 'الفصل الدراسي النشط' }}</td>
            <td class="meta-label">القسم الأكاديمي:</td>
            <td class="meta-value">{{ $departmentName ?? 'كافة الأقسام' }}</td>
        </tr>
        <tr>
            <td class="meta-label">الكلية:</td>
            <td class="meta-value">{{ $facultyName ?? 'كلية الحاسوب وتكنولوجيا المعلومات' }}</td>
            <td class="meta-label">المشرف المفلتر:</td>
            <td class="meta-value">{{ $supervisorName ?? 'الكل' }}</td>
        </tr>
    </table>

    <!-- Official Grades Table -->
    <table class="grades-table">
        <thead>
            <tr>
                <th style="width: 4%;">#</th>
                <th style="width: 12%;">الرقم الأكاديمي</th>
                <th style="width: 22%;">اسم الطالب</th>
                <th style="width: 18%;">اسم الفريق</th>
                <th style="width: 18%;">المشرف الأكاديمي</th>
                <th style="width: 14%;">الدرجة الرقمية (100)</th>
                <th style="width: 12%;">التقدير الجامعي</th>
            </tr>
        </thead>
        <tbody>
            @forelse($students as $index => $item)
                @php
                    $score = $item['numeric_score'] ?? 0.0;
                    $gradeWord = match(true) {
                        $score >= 90 => 'ممتاز',
                        $score >= 80 => 'جيد جداً',
                        $score >= 70 => 'جيد',
                        $score >= 50 => 'مقبول',
                        default => 'دون النصاب',
                    };
                    $isPassed = $score >= 50.0;
                @endphp
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>{{ $item['student_id'] }}</td>
                    <td class="student-name-col">{{ $item['student_name'] }}</td>
                    <td>{{ $item['team_name'] }}</td>
                    <td>{{ $item['supervisor_name'] }}</td>
                    <td class="score-col">{{ number_format($score, 2) }}</td>
                    <td class="{{ $isPassed ? 'grade-badge-pass' : 'grade-badge-fail' }}">
                        {{ $gradeWord }}
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" style="padding: 20px; color: #64748b;">
                        لا توجد درجات مسجلة للفلاتر المحددة حالياً.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <!-- Statistics Summary -->
    <table class="stats-summary">
        <tr>
            <td><strong>إجمالي الطلبة المرصودين:</strong> {{ count($students) }}</td>
            <td><strong>إجمالي الفرق:</strong> {{ $totalTeams ?? 0 }}</td>
            <td><strong>متوسط الدفعة الرقمي:</strong> {{ number_format($avgScore ?? 0, 2) }} / 100</td>
            <td><strong>نسبة الاجتياز العامة:</strong> {{ number_format($passRate ?? 0, 1) }}%</td>
        </tr>
    </table>

    <!-- Official Signatures Block -->
    <table class="signatures-table">
        <tr>
            <td>
                <div class="signature-title">منسق مشاريع التخرج بالقسم</div>
                <div class="signature-line"></div>
                <div class="signature-name">التوقيع والاعتماد</div>
            </td>
            <td>
                <div class="signature-title">رئيس القسم الأكاديمي</div>
                <div class="signature-line"></div>
                <div class="signature-name">التوقيع والاعتماد</div>
            </td>
            <td>
                <div class="signature-title">عميد الكلية (الختم الرسمي)</div>
                <div class="signature-line"></div>
                <div class="signature-name">ختم الكلية والاعتماد النهائي</div>
            </td>
        </tr>
    </table>

    <!-- Footer -->
    <div class="footer-note">
        تم استخراج هذا الكشف الأكاديمي آلياً عبر منصة إدارة مشاريع التخرج الجامعية — معتمد للرصد والتوثيق الأكاديمي.
    </div>

</body>
</html>
