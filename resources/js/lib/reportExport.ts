import { ClassWiseAnalyticRow, InstituteAnalyticsReport, TeacherAnalyticsReport } from '@/types';

function escapeCsvCell(value: string | number | null | undefined): string {
    const str = String(value ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
}

function downloadCsvFile(filename: string, rows: (string | number)[][]): void {
    // UTF-8 BOM ensures Excel opens currency/text cleanly
    const csvContent = '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fmtMoney(currency: string, val: string | number): string {
    return `${currency} ${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function escapeHtml(value: string | number | null | undefined): string {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function openPrintReportWindow(
    title: string,
    subtitle: string,
    logoUrl: string | null | undefined,
    instituteName: string,
    kpiBoxes: { label: string; value: string; note?: string }[],
    sectionsHtml: string
): void {
    const win = window.open('', '_blank', 'width=1024,height=780');
    if (!win) return;

    const generatedAt = new Date().toLocaleString();
    const kpiHtml = kpiBoxes
        .map(
            (k) => `
            <div class="kpi">
                <div class="kpi-label">${escapeHtml(k.label)}</div>
                <div class="kpi-value">${escapeHtml(k.value)}</div>
                ${k.note ? `<div class="kpi-note">${escapeHtml(k.note)}</div>` : ''}
            </div>`
        )
        .join('');

    win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(title)}</title>
    <style>
        @page { size: A4; margin: 14mm; }
        * { box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
            color: #0F2A24;
            margin: 0;
            padding: 24px;
            background: #ffffff;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
        }
        .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 3px solid #1FBF84;
            padding-bottom: 16px;
            margin-bottom: 20px;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 14px;
        }
        .brand img {
            width: 52px;
            height: 52px;
            object-fit: contain;
            border-radius: 10px;
            border: 1px solid #d0f4e4;
            padding: 4px;
        }
        .brand h1 {
            margin: 0;
            font-size: 20px;
            color: #0F2A24;
        }
        .brand p {
            margin: 3px 0 0;
            font-size: 12px;
            color: #4A6B62;
        }
        .meta {
            text-align: right;
            font-size: 11px;
            color: #4A6B62;
        }
        .meta strong { color: #0F2A24; font-size: 13px; display: block; margin-bottom: 2px; }
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-bottom: 22px;
        }
        .kpi {
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 12px 14px;
            background: #f8fbf9;
        }
        .kpi-label {
            font-size: 10px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: #4A6B62;
        }
        .kpi-value {
            font-size: 18px;
            font-weight: 800;
            margin-top: 4px;
            color: #0F2A24;
        }
        .kpi-note {
            font-size: 10px;
            color: #64748b;
            margin-top: 2px;
        }
        h2 {
            font-size: 14px;
            margin: 22px 0 10px;
            color: #0F2A24;
            border-left: 4px solid #1FBF84;
            padding-left: 10px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11.5px;
            margin-bottom: 14px;
        }
        th {
            background: #0F2A24;
            color: #ffffff;
            text-align: left;
            padding: 8px 10px;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }
        td {
            padding: 8px 10px;
            border-bottom: 1px solid #e2e8f0;
        }
        tr:nth-child(even) td { background: #f8fafc; }
        .num { text-align: right; font-variant-numeric: tabular-nums; }
        .bold { font-weight: 700; }
        .emerald { color: #147a55; font-weight: 700; }
        .footer {
            margin-top: 28px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            font-size: 10px;
            color: #64748b;
        }
        @media print {
            body { padding: 0; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    <div class="header">
        <div class="brand">
            ${logoUrl ? `<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(instituteName)}" />` : ''}
            <div>
                <h1>${escapeHtml(instituteName)}</h1>
                <p>${escapeHtml(subtitle)}</p>
            </div>
        </div>
        <div class="meta">
            <strong>${escapeHtml(title)}</strong>
            Generated: ${escapeHtml(generatedAt)}
        </div>
    </div>

    <div class="kpi-grid">${kpiHtml}</div>

    ${sectionsHtml}

    <div class="footer">
        <span>Instivra Class Management Platform — Official Financial &amp; Enrollment Report</span>
        <span>${escapeHtml(instituteName)}</span>
    </div>

    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
        };
    </script>
</body>
</html>`);
    win.document.close();
}

/* =============================================================================
 * ACADEMY / INSTITUTE REPORT EXPORTS (Admin, Admin-Assistant & Super Admin)
 * ============================================================================= */

export function downloadInstituteReportCsv(report: InstituteAnalyticsReport): void {
    const c = report.currency;
    const s = report.summary;
    const rows: (string | number)[][] = [
        ['Instivra Academy Income & Enrollment Report'],
        ['Institute', report.institute.name],
        ['Selected Month', report.billing_month, 'Previous Month', report.previous_month, 'Year', report.year],
        [],
        ['ACADEMY SUMMARY'],
        ['Total Classes', s.class_count, 'Total Teachers', s.teacher_count, 'Total Students', s.student_count],
        ['Full Card Enrollments', s.full_card_count, 'Half Card Enrollments', s.half_card_count, 'Free Card Enrollments', s.free_card_count],
        [`${report.billing_month} Income (${c})`, s.selected_month_income, `${report.previous_month} Income (${c})`, s.previous_month_income, `Past Months Total (${c})`, s.past_months_total_income, `All-Time Income (${c})`, s.all_time_income],
        [],
        ['CLASS-WISE STUDENTS & INCOME'],
        ['Class Name', 'Grade', 'Subject', 'Teacher', 'Total Students', 'Full Card', 'Half Card', 'Free Card', 'Paid', 'Unpaid', `${report.billing_month} Income (${c})`, `${report.previous_month} Income (${c})`, `All-Time Income (${c})`],
        ...report.class_wise.map((r) => [
            r.class_name,
            r.grade_name,
            r.subject_name,
            r.teacher_name || '—',
            r.total_students,
            r.full_card_count,
            r.half_card_count,
            r.free_card_count,
            r.paid_count,
            r.unpaid_count,
            r.selected_month_income,
            r.previous_month_income,
            r.all_time_income,
        ]),
        [],
        ['TEACHER-WISE INCOME'],
        ['Teacher Name', 'Subject', 'Classes', 'Students', 'Full Card', 'Half Card', 'Free Card', `${report.billing_month} Income (${c})`, `${report.previous_month} Income (${c})`, `All-Time Income (${c})`],
        ...report.teacher_wise.map((t) => [
            t.teacher_name,
            t.subject_name,
            t.class_count,
            t.unique_students,
            t.full_card_count,
            t.half_card_count,
            t.free_card_count,
            t.selected_month_income,
            t.previous_month_income,
            t.all_time_income,
        ]),
        [],
        [`MONTHLY-WISE ACADEMY INCOME (${report.year})`],
        ['Month', 'Billing Month', 'Paid Receipts', `Total Income (${c})`],
        ...report.monthly_breakdown.map((m) => [m.label, m.billing_month, m.paid_count, m.income]),
    ];

    const safeName = report.institute.name.replace(/[^a-zA-Z0-9]+/g, '_');
    downloadCsvFile(`${safeName}-Academy-Report-${report.billing_month}.csv`, rows);
}

export function printInstituteReport(report: InstituteAnalyticsReport): void {
    const c = report.currency;
    const s = report.summary;

    const kpis = [
        { label: 'Classes & Teachers', value: `${s.class_count} / ${s.teacher_count}`, note: `${s.student_count} Total Students` },
        { label: 'Card Distribution', value: `${s.full_card_count}F · ${s.half_card_count}H · ${s.free_card_count}Fr`, note: `${s.total_enrollments} Enrollments` },
        { label: `Income (${report.billing_month})`, value: fmtMoney(c, s.selected_month_income), note: `Prev (${report.previous_month}): ${fmtMoney(c, s.previous_month_income)}` },
        { label: 'All-Time Income', value: fmtMoney(c, s.all_time_income), note: `Past Months: ${fmtMoney(c, s.past_months_total_income)}` },
    ];

    const classTable = `
        <h2>Class-Wise Student Counts (Full / Half / Free) &amp; Income (${escapeHtml(report.billing_month)})</h2>
        <table>
            <thead>
                <tr>
                    <th>Class</th>
                    <th>Teacher</th>
                    <th class="num">Total</th>
                    <th class="num">Full</th>
                    <th class="num">Half</th>
                    <th class="num">Free</th>
                    <th class="num">${escapeHtml(report.billing_month)}</th>
                    <th class="num">${escapeHtml(report.previous_month)}</th>
                    <th class="num">All-Time</th>
                </tr>
            </thead>
            <tbody>
                ${report.class_wise
                    .map(
                        (r) => `
                    <tr>
                        <td class="bold">${escapeHtml(r.class_name)}</td>
                        <td>${escapeHtml(r.teacher_name || '—')}</td>
                        <td class="num bold">${r.total_students}</td>
                        <td class="num">${r.full_card_count}</td>
                        <td class="num">${r.half_card_count}</td>
                        <td class="num">${r.free_card_count}</td>
                        <td class="num emerald">${escapeHtml(fmtMoney(r.currency, r.selected_month_income))}</td>
                        <td class="num">${escapeHtml(fmtMoney(r.currency, r.previous_month_income))}</td>
                        <td class="num bold">${escapeHtml(fmtMoney(r.currency, r.all_time_income))}</td>
                    </tr>`
                    )
                    .join('')}
            </tbody>
        </table>
    `;

    const teacherTable = `
        <h2>Teacher-Wise Income Summary (${escapeHtml(report.billing_month)})</h2>
        <table>
            <thead>
                <tr>
                    <th>Teacher</th>
                    <th>Subject</th>
                    <th class="num">Classes</th>
                    <th class="num">Students</th>
                    <th class="num">${escapeHtml(report.billing_month)}</th>
                    <th class="num">${escapeHtml(report.previous_month)}</th>
                    <th class="num">All-Time</th>
                </tr>
            </thead>
            <tbody>
                ${report.teacher_wise
                    .map(
                        (t) => `
                    <tr>
                        <td class="bold">${escapeHtml(t.teacher_name)}</td>
                        <td>${escapeHtml(t.subject_name)}</td>
                        <td class="num">${t.class_count}</td>
                        <td class="num">${t.unique_students}</td>
                        <td class="num emerald">${escapeHtml(fmtMoney(t.currency, t.selected_month_income))}</td>
                        <td class="num">${escapeHtml(fmtMoney(t.currency, t.previous_month_income))}</td>
                        <td class="num bold">${escapeHtml(fmtMoney(t.currency, t.all_time_income))}</td>
                    </tr>`
                    )
                    .join('')}
            </tbody>
        </table>
    `;

    const monthlyTable = `
        <h2>Monthly-Wise Academy Income (${report.year})</h2>
        <table>
            <thead>
                <tr>
                    <th>Month</th>
                    <th class="num">Paid Receipts</th>
                    <th class="num">Total Income</th>
                </tr>
            </thead>
            <tbody>
                ${report.monthly_breakdown
                    .map(
                        (m) => `
                    <tr>
                        <td class="bold">${escapeHtml(m.label)}</td>
                        <td class="num">${m.paid_count}</td>
                        <td class="num ${Number(m.income) > 0 ? 'emerald' : ''}">${escapeHtml(fmtMoney(m.currency, m.income))}</td>
                    </tr>`
                    )
                    .join('')}
            </tbody>
        </table>
    `;

    openPrintReportWindow(
        `Academy Financial & Student Report — ${report.billing_month}`,
        `${report.institute.category || 'Institute'} · ${report.institute.district || ''}`,
        report.institute.logo_url,
        report.institute.name,
        kpis,
        classTable + teacherTable + monthlyTable
    );
}

/* =============================================================================
 * TEACHER REPORT EXPORTS (Full Monthly Income + Class-Wise Monthly Income)
 * ============================================================================= */

export function downloadTeacherFullReportCsv(report: TeacherAnalyticsReport): void {
    const c = report.currency;
    const s = report.summary;
    const rows: (string | number)[][] = [
        ['Instivra Teacher Monthly Full Income Report'],
        ['Teacher', report.teacher.display_name, 'Institute', report.institute?.name || '—'],
        ['Selected Month', report.billing_month, 'Previous Month', report.previous_month, 'Year', report.year],
        [],
        ['SUMMARY'],
        ['Classes Delivered', s.class_count, 'Unique Students', s.student_count, 'Total Enrollments', s.total_enrollments],
        ['Full Card', s.full_card_count, 'Half Card', s.half_card_count, 'Free Card', s.free_card_count],
        [`${report.billing_month} Income (${c})`, s.selected_month_income, `${report.previous_month} Income (${c})`, s.previous_month_income, `Past Months Total (${c})`, s.past_months_total_income, `All-Time Income (${c})`, s.all_time_income],
        [],
        ['CLASS-WISE STUDENTS & INCOME'],
        ['Class Name', 'Grade', 'Subject', 'Total Students', 'Full Card', 'Half Card', 'Free Card', `${report.billing_month} Income (${c})`, `${report.previous_month} Income (${c})`, `All-Time Income (${c})`],
        ...report.class_wise.map((r) => [
            r.class_name,
            r.grade_name,
            r.subject_name,
            r.total_students,
            r.full_card_count,
            r.half_card_count,
            r.free_card_count,
            r.selected_month_income,
            r.previous_month_income,
            r.all_time_income,
        ]),
        [],
        [`TEACHER MONTHLY FULL INCOME (${report.year})`],
        ['Month', 'Billing Month', 'Paid Receipts', `Total Income (${c})`],
        ...report.monthly_breakdown.map((m) => [m.label, m.billing_month, m.paid_count, m.income]),
    ];

    const safeName = report.teacher.display_name.replace(/[^a-zA-Z0-9]+/g, '_');
    downloadCsvFile(`${safeName}-Full-Income-Report-${report.billing_month}.csv`, rows);
}

export function printTeacherFullReport(report: TeacherAnalyticsReport): void {
    const c = report.currency;
    const s = report.summary;

    const kpis = [
        { label: 'Classes / Students', value: `${s.class_count} / ${s.student_count}`, note: `${s.full_card_count}F · ${s.half_card_count}H · ${s.free_card_count}Fr` },
        { label: `Income (${report.billing_month})`, value: fmtMoney(c, s.selected_month_income), note: `${s.selected_month_paid_count} Paid / ${s.selected_month_unpaid_count} Unpaid` },
        { label: `Previous (${report.previous_month})`, value: fmtMoney(c, s.previous_month_income), note: `Past Months: ${fmtMoney(c, s.past_months_total_income)}` },
        { label: 'All-Time Income', value: fmtMoney(c, s.all_time_income), note: `Year ${report.year}` },
    ];

    const classTable = `
        <h2>Class-Wise Student Count (Full / Half / Free) &amp; Income</h2>
        <table>
            <thead>
                <tr>
                    <th>Class</th>
                    <th class="num">Total</th>
                    <th class="num">Full</th>
                    <th class="num">Half</th>
                    <th class="num">Free</th>
                    <th class="num">${escapeHtml(report.billing_month)}</th>
                    <th class="num">${escapeHtml(report.previous_month)}</th>
                    <th class="num">All-Time</th>
                </tr>
            </thead>
            <tbody>
                ${report.class_wise
                    .map(
                        (r) => `
                    <tr>
                        <td class="bold">${escapeHtml(r.class_name)}</td>
                        <td class="num bold">${r.total_students}</td>
                        <td class="num">${r.full_card_count}</td>
                        <td class="num">${r.half_card_count}</td>
                        <td class="num">${r.free_card_count}</td>
                        <td class="num emerald">${escapeHtml(fmtMoney(r.currency, r.selected_month_income))}</td>
                        <td class="num">${escapeHtml(fmtMoney(r.currency, r.previous_month_income))}</td>
                        <td class="num bold">${escapeHtml(fmtMoney(r.currency, r.all_time_income))}</td>
                    </tr>`
                    )
                    .join('')}
            </tbody>
        </table>
    `;

    const monthlyTable = `
        <h2>Teacher Monthly-Wise Full Income (${report.year})</h2>
        <table>
            <thead>
                <tr>
                    <th>Month</th>
                    <th class="num">Paid Receipts</th>
                    <th class="num">Monthly Income</th>
                </tr>
            </thead>
            <tbody>
                ${report.monthly_breakdown
                    .map(
                        (m) => `
                    <tr>
                        <td class="bold">${escapeHtml(m.label)}</td>
                        <td class="num">${m.paid_count}</td>
                        <td class="num ${Number(m.income) > 0 ? 'emerald' : ''}">${escapeHtml(fmtMoney(m.currency, m.income))}</td>
                    </tr>`
                    )
                    .join('')}
            </tbody>
        </table>
    `;

    openPrintReportWindow(
        `Teacher Monthly Full Income Report — ${report.billing_month}`,
        `Teacher: ${report.teacher.display_name}`,
        report.institute?.logo_url,
        report.institute?.name || 'Instivra Academy',
        kpis,
        classTable + monthlyTable
    );
}

export function downloadTeacherClassReportCsv(
    report: TeacherAnalyticsReport,
    cls: ClassWiseAnalyticRow
): void {
    const c = cls.currency;
    const rows: (string | number)[][] = [
        ['Instivra Class-Wise Monthly Income Report'],
        ['Class Name', cls.class_name, 'Teacher', report.teacher.display_name],
        ['Institute', report.institute?.name || '—', 'Selected Month', report.billing_month, 'Year', report.year],
        [],
        ['CLASS ENROLLMENT BREAKDOWN'],
        ['Total Students', cls.total_students, 'Full Card', cls.full_card_count, 'Half Card', cls.half_card_count, 'Free Card', cls.free_card_count],
        [`${report.billing_month} Income (${c})`, cls.selected_month_income, `${report.previous_month} Income (${c})`, cls.previous_month_income, `Past Months (${c})`, cls.past_months_income, `All-Time Income (${c})`, cls.all_time_income],
        [],
        [`MONTHLY-WISE CLASS INCOME (${report.year})`],
        ['Month', 'Billing Month', 'Paid Receipts', `Class Income (${c})`],
        ...(cls.monthly_breakdown || []).map((m) => [m.label, m.billing_month, m.paid_count, m.income]),
    ];

    const safeClass = cls.class_name.replace(/[^a-zA-Z0-9]+/g, '_');
    downloadCsvFile(`${safeClass}-Income-Report-${report.billing_month}.csv`, rows);
}

export function printTeacherClassReport(
    report: TeacherAnalyticsReport,
    cls: ClassWiseAnalyticRow
): void {
    const c = cls.currency;
    const kpis = [
        { label: 'Class Students', value: `${cls.total_students}`, note: `${cls.full_card_count} Full · ${cls.half_card_count} Half · ${cls.free_card_count} Free` },
        { label: `Income (${report.billing_month})`, value: fmtMoney(c, cls.selected_month_income), note: `${cls.paid_count} Paid / ${cls.unpaid_count} Unpaid` },
        { label: `Previous (${report.previous_month})`, value: fmtMoney(c, cls.previous_month_income), note: `Past Months: ${fmtMoney(c, cls.past_months_income)}` },
        { label: 'Class All-Time Income', value: fmtMoney(c, cls.all_time_income), note: `Year ${report.year}` },
    ];

    const monthlyTable = `
        <h2>Monthly-Wise Income for ${escapeHtml(cls.class_name)} (${report.year})</h2>
        <table>
            <thead>
                <tr>
                    <th>Month</th>
                    <th class="num">Paid Receipts</th>
                    <th class="num">Income</th>
                </tr>
            </thead>
            <tbody>
                ${(cls.monthly_breakdown || [])
                    .map(
                        (m) => `
                    <tr>
                        <td class="bold">${escapeHtml(m.label)}</td>
                        <td class="num">${m.paid_count}</td>
                        <td class="num ${Number(m.income) > 0 ? 'emerald' : ''}">${escapeHtml(fmtMoney(m.currency, m.income))}</td>
                    </tr>`
                    )
                    .join('')}
            </tbody>
        </table>
    `;

    openPrintReportWindow(
        `Class-Wise Income Report — ${cls.class_name}`,
        `Teacher: ${report.teacher.display_name} · ${cls.grade_name} · ${cls.subject_name}`,
        report.institute?.logo_url,
        report.institute?.name || 'Instivra Academy',
        kpis,
        monthlyTable
    );
}
