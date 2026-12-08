import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { InstituteSummary, Student } from '@/types';

interface StudentIdCardProps {
    student: Student;
    institute?: InstituteSummary | Student['institute'] | null;
}

// Authentic Code 39 barcode encoding table (9 elements per character: bar/space alternating, n=narrow, w=wide)
const CODE39_MAP: Record<string, string> = {
    '0': 'nnnwwnwnn',
    '1': 'wnnwnnnnw',
    '2': 'nnwwnnnnw',
    '3': 'wnwwnnnnn',
    '4': 'nnnwwnnnw',
    '5': 'wnnwwnnnn',
    '6': 'nnwwwnnnn',
    '7': 'nnnwnnwnw',
    '8': 'wnnwnnwnn',
    '9': 'nnwwnnwnn',
    A: 'wnnnnwnnw',
    B: 'nnwnnwnnw',
    C: 'wnwnnwnnn',
    D: 'nnnnwwnnw',
    E: 'wnnnwwnnn',
    F: 'nnwnwwnnn',
    G: 'nnnnnwwnw',
    H: 'wnnnnwwnn',
    I: 'nnwnnwwnn',
    J: 'nnnnwwwnn',
    K: 'wnnnnnnww',
    L: 'nnwnnnnww',
    M: 'wnwnnnnwn',
    N: 'nnnnwnnww',
    O: 'wnnnwnnwn',
    P: 'nnwnwnnwn',
    Q: 'nnnnnnwww',
    R: 'wnnnnnwwn',
    S: 'nnwnnnwwn',
    T: 'nnnnwnwwn',
    U: 'wwnnnnnnw',
    V: 'nwwnnnnnw',
    W: 'wwwnnnnnn',
    X: 'nwnnwnnnw',
    Y: 'wwnnwnnnn',
    Z: 'nwwnwnnnn',
    '-': 'nwnnnnwnw',
    '.': 'wwnnnnwnn',
    ' ': 'nwwnnnwnn',
    '*': 'nwnnwnwnn',
};

interface BarcodeBar {
    x: number;
    w: number;
}

function buildCode39Bars(rawText: string): { bars: BarcodeBar[]; totalWidth: number } {
    const clean = `*${rawText.toUpperCase().replace(/[^0-9A-Z\-. ]/g, '')}*`;
    const narrow = 1.6;
    const wide = 4.0;
    const gap = 1.6;

    const bars: BarcodeBar[] = [];
    let x = 0;

    for (let i = 0; i < clean.length; i++) {
        const pattern = CODE39_MAP[clean[i]] || CODE39_MAP['-'];
        for (let j = 0; j < pattern.length; j++) {
            const width = pattern[j] === 'w' ? wide : narrow;
            if (j % 2 === 0) {
                bars.push({ x, w: width });
            }
            x += width;
        }
        x += gap;
    }

    return { bars, totalWidth: Math.max(x - gap, 1) };
}

function formatIssueDate(isoDate?: string): string {
    const d = isoDate ? new Date(isoDate) : new Date();
    if (Number.isNaN(d.getTime())) {
        return new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
    }
    return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'IN';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

function drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function drawCoverImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number
) {
    const imgRatio = img.width / img.height;
    const boxRatio = w / h;
    let drawW = w;
    let drawH = h;
    let offsetX = x;
    let offsetY = y;

    if (imgRatio > boxRatio) {
        drawW = h * imgRatio;
        offsetX = x - (drawW - w) / 2;
    } else {
        drawH = w / imgRatio;
        // Bias slightly toward the top so student faces stay centered nicely
        offsetY = y - (drawH - h) * 0.2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function drawContainImage(
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    w: number,
    h: number
) {
    const scale = Math.min(w / img.width, h / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, x + (w - drawW) / 2, y + (h - drawH) / 2, drawW, drawH);
}

async function renderCardToDataUrl(
    student: Student,
    instituteName: string,
    instituteLogoUrl: string | null,
    tagline: string
): Promise<string> {
    // High-resolution 2x CR80 landscape canvas (1160 x 728)
    const W = 1160;
    const H = 728;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    const studentCode = student.student_code || `STU-${String(student.id).padStart(4, '0')}`;
    const issueDate = formatIssueDate(student.created_at);

    const [logoImg, avatarImg] = await Promise.all([
        instituteLogoUrl ? loadImage(instituteLogoUrl) : Promise.resolve(null),
        student.avatar_url ? loadImage(student.avatar_url) : Promise.resolve(null),
    ]);

    // Clip whole card to rounded rectangle
    ctx.save();
    drawRoundedRect(ctx, 0, 0, W, H, 40);
    ctx.clip();

    // Base white background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Bottom subtle light-gray band
    const footerY = 532;
    ctx.fillStyle = '#F3F6FA';
    ctx.fillRect(0, footerY, W, H - footerY);

    // Top deep navy header band
    const headerH = 264;
    const headerGrad = ctx.createLinearGradient(0, 0, W, headerH);
    headerGrad.addColorStop(0, '#09346B');
    headerGrad.addColorStop(0.55, '#0D407F');
    headerGrad.addColorStop(1, '#072752');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, W, headerH);

    // Subtle architectural highlight stripes in header
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fillRect(540, 0, 36, headerH);
    ctx.fillRect(600, 0, 22, headerH);
    ctx.fillRect(646, 0, 36, headerH);

    // Institute Logo (top-left)
    const logoX = 48;
    const logoY = 50;
    const logoSize = 156;
    if (logoImg) {
        ctx.save();
        drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 24);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.fill();
        ctx.clip();
        drawContainImage(ctx, logoImg, logoX + 12, logoY + 12, logoSize - 24, logoSize - 24);
        ctx.restore();
    } else {
        // Fallback shield emblem
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 5;
        drawRoundedRect(ctx, logoX + 8, logoY + 8, logoSize - 16, logoSize - 16, 26);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 54px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(getInitials(instituteName), logoX + logoSize / 2, logoY + logoSize / 2);
        ctx.restore();
    }

    // Institute Name (serif uppercase, auto-wrap up to 2 lines)
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    const upperInst = instituteName.toUpperCase();
    const maxTitleW = 470;
    let fontSize = 52;
    ctx.font = `700 ${fontSize}px Georgia, "Playfair Display", serif`;

    const words = upperInst.split(/\s+/);
    let line1 = '';
    let line2 = '';
    if (ctx.measureText(upperInst).width <= maxTitleW || words.length === 1) {
        while (ctx.measureText(upperInst).width > maxTitleW && fontSize > 30) {
            fontSize -= 2;
            ctx.font = `700 ${fontSize}px Georgia, "Playfair Display", serif`;
        }
        line1 = upperInst;
    } else {
        // Split across 2 balanced lines
        const mid = Math.ceil(words.length / 2);
        line1 = words.slice(0, mid).join(' ');
        line2 = words.slice(mid).join(' ');
        while (
            (ctx.measureText(line1).width > maxTitleW || ctx.measureText(line2).width > maxTitleW) &&
            fontSize > 28
        ) {
            fontSize -= 2;
            ctx.font = `700 ${fontSize}px Georgia, "Playfair Display", serif`;
        }
    }

    const titleStartX = 234;
    if (line2) {
        ctx.fillText(line1, titleStartX, 58);
        ctx.fillText(line2, titleStartX, 58 + fontSize + 6);
    } else {
        ctx.fillText(line1, titleStartX, 82);
    }

    // Thin divider rule under institute name
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(titleStartX, 186, 440, 2);

    // Subtle tagline
    ctx.fillStyle = 'rgba(226, 238, 255, 0.88)';
    ctx.font = '600 18px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(tagline.toUpperCase(), titleStartX, 202);
    ctx.restore();

    // Bottom-Left Translucent Institute Logo Watermark (rising subtly above footer line)
    ctx.save();
    ctx.globalAlpha = 0.09;
    const wmSize = 230;
    const wmX = 14;
    const wmY = H - wmSize + 18;
    if (logoImg) {
        drawContainImage(ctx, logoImg, wmX, wmY, wmSize, wmSize);
    } else {
        ctx.strokeStyle = '#0A356B';
        ctx.lineWidth = 8;
        drawRoundedRect(ctx, wmX + 14, wmY + 14, wmSize - 28, wmSize - 28, 36);
        ctx.stroke();
        ctx.fillStyle = '#0A356B';
        ctx.font = 'bold 84px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(getInitials(instituteName), wmX + wmSize / 2, wmY + wmSize / 2);
    }
    ctx.restore();

    // Middle White Band: "STUDENT ID CARD" + vertical divider + Student Name + Student Number
    ctx.save();
    ctx.fillStyle = '#0A356B';
    ctx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('STUDENT', 54, 344);
    ctx.fillText('ID CARD', 54, 390);

    // Vertical divider
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(274, 326, 2, 148);

    // Student Name (uppercase, auto-fit width before portrait box)
    const infoX = 310;
    const maxNameW = 400;
    const upperStudent = student.full_name.toUpperCase();
    let nameFont = 34;
    ctx.font = `800 ${nameFont}px "Plus Jakarta Sans", Arial, sans-serif`;
    while (ctx.measureText(upperStudent).width > maxNameW && nameFont > 22) {
        nameFont -= 2;
        ctx.font = `800 ${nameFont}px "Plus Jakarta Sans", Arial, sans-serif`;
    }
    ctx.fillStyle = '#0A356B';
    ctx.fillText(upperStudent, infoX, 340);

    // Student Number label & value
    ctx.fillStyle = '#2B588C';
    ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('STUDENT NUMBER', infoX, 396);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 34px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(studentCode, infoX, 426);
    ctx.restore();

    // Overlapping Right Student Portrait Photo
    const photoX = 744;
    const photoY = 58;
    const photoW = 360;
    const photoH = 436;

    // White border frame + shadow
    ctx.save();
    ctx.shadowColor = 'rgba(10, 53, 107, 0.22)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    drawRoundedRect(ctx, photoX - 8, photoY - 8, photoW + 16, photoH + 16, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    // Portrait interior
    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 20);
    ctx.clip();
    if (avatarImg) {
        drawCoverImage(ctx, avatarImg, photoX, photoY, photoW, photoH);
    } else {
        const bgGrad = ctx.createLinearGradient(photoX, photoY, photoX, photoY + photoH);
        bgGrad.addColorStop(0, '#E2ECF7');
        bgGrad.addColorStop(1, '#CBD9EA');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(photoX, photoY, photoW, photoH);
        ctx.fillStyle = '#0A356B';
        ctx.font = '700 112px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(getInitials(student.full_name), photoX + photoW / 2, photoY + photoH / 2);
    }
    ctx.restore();

    // Scannable Code 39 Barcode (Bottom-Center)
    const { bars, totalWidth } = buildCode39Bars(studentCode);
    const barcodeBoxW = 370;
    const barcodeBoxH = 88;
    const barcodeX = 278;
    const barcodeY = 562;
    const scaleX = barcodeBoxW / totalWidth;

    ctx.save();
    ctx.fillStyle = '#0F172A';
    for (const b of bars) {
        ctx.fillRect(barcodeX + b.x * scaleX, barcodeY, Math.max(b.w * scaleX, 1.2), barcodeBoxH);
    }
    ctx.font = '600 24px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(studentCode, barcodeX + barcodeBoxW / 2, barcodeY + barcodeBoxH + 14);
    ctx.restore();

    // Issue Date (Bottom-Right)
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#2B588C';
    ctx.font = '700 20px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText('ISSUE DATE', 754, 578);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 32px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.fillText(issueDate, 754, 610);
    ctx.restore();

    // Bottom-Right Dark Navy Diagonal Corner Triangle Accent
    ctx.save();
    ctx.fillStyle = '#0A356B';
    ctx.beginPath();
    ctx.moveTo(W, H - 140);
    ctx.lineTo(W, H);
    ctx.lineTo(W - 140, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
    return canvas.toDataURL('image/png', 1.0);
}

export const StudentIdCard: React.FC<StudentIdCardProps> = ({ student, institute }) => {
    const [exporting, setExporting] = useState(false);

    const instName = institute?.name || student.institute?.name || 'Instivra Academy';
    const instLogo = institute?.logo_url || student.institute?.logo_url || null;
    const tagline = 'LEARN. LEAD. SUCCEED.';
    const studentCode = student.student_code || `STU-${String(student.id).padStart(4, '0')}`;
    const issueDate = formatIssueDate(student.created_at);

    const { bars, totalWidth } = useMemo(() => buildCode39Bars(studentCode), [studentCode]);

    const handleDownloadPng = async () => {
        setExporting(true);
        try {
            const dataUrl = await renderCardToDataUrl(student, instName, instLogo, tagline);
            const link = document.createElement('a');
            link.download = `${studentCode}-${student.full_name.replace(/\s+/g, '_')}-ID-Card.png`;
            link.href = dataUrl;
            link.click();
        } finally {
            setExporting(false);
        }
    };

    const handlePrint = async () => {
        setExporting(true);
        try {
            const dataUrl = await renderCardToDataUrl(student, instName, instLogo, tagline);
            const printWin = window.open('', '_blank', 'width=800,height=600');
            if (!printWin) return;
            printWin.document.write(`<!DOCTYPE html>
<html>
<head>
    <title>Student ID Card - ${student.full_name}</title>
    <style>
        @page { size: auto; margin: 12mm; }
        body {
            margin: 0;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #ffffff;
            font-family: system-ui, sans-serif;
        }
        .card-img {
            width: 85.6mm;
            height: 54mm;
            object-fit: contain;
            border-radius: 3.5mm;
            box-shadow: 0 2px 10px rgba(0,0,0,0.12);
        }
        @media screen {
            .card-img { width: 540px; height: auto; }
        }
    </style>
</head>
<body>
    <img class="card-img" src="${dataUrl}" alt="Student ID Card" />
    <script>
        window.onload = function() {
            setTimeout(function() { window.print(); }, 250);
        };
    </script>
</body>
</html>`);
            printWin.document.close();
        } finally {
            setExporting(false);
        }
    };

    return (
        <div className="space-y-5">
            {/* Live Interactive Student ID Card Preview */}
            <div className="w-full flex justify-center">
                <div
                    className="relative w-full max-w-[580px] aspect-[580/364] rounded-[20px] bg-white shadow-2xl border border-slate-200/90 overflow-hidden select-none"
                    style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                >
                    {/* Top Deep Navy Header Band */}
                    <div
                        className="relative h-[36.3%] w-full px-6 flex items-center gap-4 overflow-hidden"
                        style={{
                            background: 'linear-gradient(135deg, #09346B 0%, #0D407F 55%, #072752 100%)',
                        }}
                    >
                        {/* Subtle architectural background stripes */}
                        <div className="absolute inset-0 pointer-events-none opacity-[0.06] flex justify-center gap-3">
                            <div className="w-4 h-full bg-white" />
                            <div className="w-2.5 h-full bg-white" />
                            <div className="w-4 h-full bg-white" />
                        </div>

                        {/* Institute Logo Emblem */}
                        <div className="relative z-10 w-[72px] h-[72px] sm:w-[78px] sm:h-[78px] rounded-xl bg-white/95 p-1.5 flex items-center justify-center shrink-0 shadow-md">
                            {instLogo ? (
                                <img
                                    src={instLogo}
                                    alt={instName}
                                    className="w-full h-full object-contain"
                                />
                            ) : (
                                <span className="font-serif font-bold text-2xl text-[#0A356B]">
                                    {getInitials(instName)}
                                </span>
                            )}
                        </div>

                        {/* Institute Name & Tagline */}
                        <div className="relative z-10 pr-[34%] min-w-0">
                            <h3 className="font-serif font-bold text-white uppercase tracking-wide text-lg sm:text-[22px] leading-tight line-clamp-2">
                                {instName}
                            </h3>
                            <div className="w-full h-px bg-white/35 my-1.5" />
                            <p className="text-[9px] sm:text-[10px] tracking-[0.22em] font-semibold text-blue-100/90 uppercase">
                                {tagline}
                            </p>
                        </div>
                    </div>

                    {/* Middle White Body */}
                    <div className="relative h-[36.8%] w-full bg-white px-6 flex items-center">
                        <div className="flex items-center gap-4 sm:gap-5 pr-[35%] min-w-0 w-full">
                            {/* Left Label */}
                            <div className="shrink-0">
                                <div className="text-[#0A356B] font-extrabold text-sm sm:text-[19px] leading-[1.15] tracking-tight">
                                    STUDENT
                                    <br />
                                    ID CARD
                                </div>
                            </div>

                            {/* Vertical Divider */}
                            <div className="w-px h-14 sm:h-16 bg-slate-300/80 shrink-0" />

                            {/* Student Name & Number */}
                            <div className="min-w-0 flex-1">
                                <div className="text-[#0A356B] font-extrabold text-sm sm:text-[17px] uppercase tracking-tight truncate">
                                    {student.full_name}
                                </div>
                                <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#2B588C] mt-1">
                                    STUDENT NUMBER
                                </div>
                                <div className="text-slate-900 font-bold text-sm sm:text-[17px] tracking-wide leading-tight">
                                    {studentCode}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Light-Gray Footer Band */}
                    <div className="relative h-[26.9%] w-full bg-[#F3F6FA] px-6 flex items-center justify-between">
                        {/* Spacer on left for watermark */}
                        <div className="w-[18%] shrink-0" />

                        {/* Center Scannable Code 39 Barcode */}
                        <div className="flex flex-col items-center justify-center flex-1 max-w-[200px]">
                            <svg
                                viewBox={`0 0 ${totalWidth} 44`}
                                preserveAspectRatio="none"
                                className="w-full h-9 sm:h-11"
                                aria-label={`Barcode ${studentCode}`}
                            >
                                {bars.map((bar, idx) => (
                                    <rect
                                        key={idx}
                                        x={bar.x}
                                        y={0}
                                        width={bar.w}
                                        height={44}
                                        fill="#0F172A"
                                    />
                                ))}
                            </svg>
                            <div className="text-[10px] sm:text-xs font-mono font-semibold text-slate-800 tracking-widest mt-1">
                                {studentCode}
                            </div>
                        </div>

                        {/* Right Issue Date */}
                        <div className="w-[34%] pl-4 sm:pl-6 shrink-0 z-10">
                            <div className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#2B588C]">
                                ISSUE DATE
                            </div>
                            <div className="text-xs sm:text-[15px] font-bold text-slate-900 mt-0.5">
                                {issueDate}
                            </div>
                        </div>

                        {/* Bottom-Right Navy Corner Triangle Accent */}
                        <div
                            className="absolute right-0 bottom-0 w-14 h-14 sm:w-16 sm:h-16 bg-[#0A356B] pointer-events-none"
                            style={{ clipPath: 'polygon(100% 0, 100% 100%, 0 100%)' }}
                        />
                    </div>

                    {/* Bottom-Left Institute Logo Watermark */}
                    <div className="absolute left-2 -bottom-2 w-24 h-24 sm:w-28 sm:h-28 pointer-events-none opacity-[0.1] grayscale flex items-center justify-center">
                        {instLogo ? (
                            <img
                                src={instLogo}
                                alt=""
                                className="w-full h-full object-contain"
                            />
                        ) : (
                            <div className="w-full h-full rounded-2xl border-4 border-[#0A356B] flex items-center justify-center font-serif font-bold text-3xl text-[#0A356B]">
                                {getInitials(instName)}
                            </div>
                        )}
                    </div>

                    {/* Overlapping Right Student Portrait Photo */}
                    <div className="absolute top-[8%] right-[4.5%] w-[31%] h-[60%] rounded-[14px] border-[4px] border-white bg-slate-100 shadow-lg overflow-hidden z-20">
                        {student.avatar_url ? (
                            <img
                                src={student.avatar_url}
                                alt={student.full_name}
                                className="w-full h-full object-cover object-top"
                            />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-b from-slate-100 to-slate-200 flex items-center justify-center text-[#0A356B] font-extrabold text-3xl sm:text-5xl">
                                {getInitials(student.full_name)}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                    type="button"
                    disabled={exporting}
                    onClick={handlePrint}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-dark-forest text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                    <Printer className="w-4 h-4 text-brand-600" />
                    <span>Print ID Card</span>
                </button>
                <button
                    type="button"
                    disabled={exporting}
                    onClick={handleDownloadPng}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                    <Download className="w-4 h-4" />
                    <span>{exporting ? 'Generating...' : 'Download PNG (High-Res)'}</span>
                </button>
            </div>
        </div>
    );
};
