<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>كشف القوائم النهائية المعتمدة لفرق المشاريع</title>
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
        .teams-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            font-size: 8.5pt;
        }
        .teams-table th {
            background-color: #1e40af;
            color: #ffffff;
            font-weight: bold;
            padding: 6px 4px;
            border: 1px solid #1e3a8a;
            text-align: center;
        }
        .teams-table td {
            padding: 5px 4px;
            border: 1px solid #cbd5e1;
            text-align: center;
        }
        .teams-table tr:nth-child(even) {
            background-color: #f8fafc;
        }
        .team-name-col {
            text-align: right !important;
            padding-right: 6px !important;
            font-weight: bold;
            color: #0f172a;
        }
        .status-locked {
            color: #15803d;
            font-weight: bold;
        }
        .status-forming {
            color: #b45309;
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
                    <h1 class="report-title">كشف القوائم النهائية المعتمدة</h1>
                    <div class="report-subtitle">مشروعات التخرج والفرق الأكاديمية المعتمدة</div>
                </div>
            </td>
            <td style="width: 30%;" class="emblem-box">
                <strong>لجنة مشاريع التخرج</strong><br>
                تاريخ الإصدار: {{ date('Y-m-d') }}<br>
                الاعتماد الأكاديمي: معتمد نهائياً<br>
                رمز الوثيقة: FL-{{ date('Y') }}-{{ rand(100, 999) }}
            </td>
        </tr>
    </table>

    <!-- Metadata Section -->
    <table class="meta-table">
        <tr>
            <td class="meta-label">الفصل الدراسي:</td>
            <td class="meta-value">{{ $termName ?? 'الفصل الدراسي النشط' }}</td>
            <td class="meta-label">القسم الأكاديمي:</td>
            <td class="meta-value">{{ $departmentName ?? 'كافة الأقسام الأكاديمية' }}</td>
        </tr>
        <tr>
            <td class="meta-label">الكلية:</td>
            <td class="meta-value">{{ $facultyName ?? 'كلية الحاسوب وتكنولوجيا المعلومات' }}</td>
            <td class="meta-label">المشرف المفلتر:</td>
            <td class="meta-value">{{ $supervisorName ?? 'جميع المشرفين' }}</td>
        </tr>
    </table>

    <!-- Teams List Table -->
    <table class="teams-table">
        <thead>
            <tr>
                <th style="width: 4%;">#</th>
                <th style="width: 20%;">اسم الفريق</th>
                <th style="width: 16%;">القسم الأكاديمي</th>
                <th style="width: 18%;">المشرف الأكاديمي</th>
                <th style="width: 18%;">قائد الفريق</th>
                <th style="width: 8%;">الأعضاء</th>
                <th style="width: 16%;">حالة القفل والاعتماد</th>
            </tr>
        </thead>
        <tbody>
            @forelse($teams as $index => $team)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td class="team-name-col">{{ $team['name'] }}</td>
                    <td>{{ $team['department_name'] }}</td>
                    <td>{{ $team['supervisor_name'] }}</td>
                    <td>{{ $team['leader_name'] }}</td>
                    <td>{{ $team['members_count'] }}</td>
                    <td class="{{ $team['status'] === 'locked' ? 'status-locked' : 'status-forming' }}">
                        {{ $team['status_label'] }}
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" style="padding: 20px; color: #64748b;">
                        لا توجد فرق مسجلة تطابق الفلاتر المحددة.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <!-- Statistics Summary -->
    <table class="stats-summary">
        <tr>
            <td><strong>إجمالي الفرق:</strong> {{ count($teams) }}</td>
            <td><strong>الفرق المقفلة والمعتمدة:</strong> {{ $lockedTeamsCount ?? 0 }}</td>
            <td><strong>إجمالي الطلبة المسكنين:</strong> {{ $totalStudentsCount ?? 0 }}</td>
            <td><strong>نسبة اكتمال الفرق:</strong> {{ number_format($completionRate ?? 0, 1) }}%</td>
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
        كشف رسمي صادر عن نظام إدارة مشاريع التخرج — جامعة العلوم والتكنولوجيا.
    </div>

</body>
</html>
