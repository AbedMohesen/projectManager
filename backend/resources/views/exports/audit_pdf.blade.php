<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>تقرير سجل التدقيق والرقابة الإدارية</title>
    <style>
        @page {
            margin: 15mm 12mm 20mm 12mm;
            size: a4 portrait;
        }
        body {
            font-family: 'dejavu sans', sans-serif;
            font-size: 9.5pt;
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
        .institution-title {
            font-size: 11pt;
            font-weight: bold;
            color: #0f172a;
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
        }
        .emblem-box {
            text-align: left;
            font-size: 8.5pt;
            color: #475569;
        }
        .audit-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
            font-size: 8pt;
        }
        .audit-table th {
            background-color: #1e40af;
            color: #ffffff;
            font-weight: bold;
            padding: 6px 4px;
            border: 1px solid #1e3a8a;
            text-align: center;
        }
        .audit-table td {
            padding: 5px 4px;
            border: 1px solid #cbd5e1;
            text-align: center;
        }
        .audit-table tr:nth-child(even) {
            background-color: #f8fafc;
        }
        .action-cell {
            font-weight: bold;
            color: #1e40af;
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
    <table class="header-table">
        <tr>
            <td style="width: 35%;">
                <div class="institution-title">
                    جامعة العلوم والتكنولوجيا<br>
                    إدارة شؤون تكنولوجيا المعلومات<br>
                    نظام إدارة مشاريع التخرج
                </div>
            </td>
            <td style="width: 35%;">
                <div class="report-title-box">
                    <h1 class="report-title">تقرير سجل التدقيق الإداري</h1>
                    <div class="report-subtitle">سجل العمليات الإدارية الحساسة والرقابة</div>
                </div>
            </td>
            <td style="width: 30%;" class="emblem-box">
                تاريخ الإصدار: {{ date('Y-m-d H:i') }}<br>
                المستوى: سري ومحمي<br>
                النطاق: الإدارة العامة (Admin)
            </td>
        </tr>
    </table>

    <table class="audit-table">
        <thead>
            <tr>
                <th style="width: 4%;">#</th>
                <th style="width: 16%;">الوقت والتاريخ</th>
                <th style="width: 18%;">المنفذ (Actor)</th>
                <th style="width: 18%;">نوع الإجراء (Action)</th>
                <th style="width: 16%;">الكيان (Entity)</th>
                <th style="width: 10%;">معرف الكيان</th>
                <th style="width: 18%;">عنوان IP</th>
            </tr>
        </thead>
        <tbody>
            @forelse($logs as $index => $log)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>{{ $log['created_at'] }}</td>
                    <td style="font-weight: bold;">{{ $log['actor_name'] }}</td>
                    <td class="action-cell">{{ $log['action'] }}</td>
                    <td>{{ $log['entity_type'] }}</td>
                    <td>{{ $log['entity_id'] }}</td>
                    <td>{{ $log['ip_address'] }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" style="padding: 20px; color: #64748b;">
                        لا توجد سجلات تدقيق مطابقة.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer-note">
        سجل تدقيق رقابي صادر عن منصة إدارة مشاريع التخرج — مخصص للاستخدام الداخلي المعتمد.
    </div>
</body>
</html>
