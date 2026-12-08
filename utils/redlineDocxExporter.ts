import {
    Document,
    Packer,
    Paragraph,
    TextRun,
    InsertedTextRun,
    DeletedTextRun,
    HeadingLevel,
    AlignmentType,
    Table,
    TableRow,
    TableCell,
    WidthType,
    BorderStyle,
} from 'docx';
import FileSaver from 'file-saver';
import type {
    ContractRedlineReport,
    Language,
    ReviewTable,
    VaultDocument,
    BlacklineCompareReport,
    MatterIntelligenceReport,
    MatterDeadlineItem,
    PrivilegeLogEntry,
} from '../types';
import { hasRtlCharacters } from './markdownProcessor';

export async function downloadRedlinedContractDocx(
    report: ContractRedlineReport,
    uiLang: Language
): Promise<void> {
    const isRtl = uiLang === 'fa' || report.responseLanguage === 'fa' || hasRtlCharacters(report.executiveSummary);
    const alignment = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
    const nowIso = new Date().toISOString();
    const authorName = 'KheradYar Legal AI';
    let revId = 1;

    const children: Array<Paragraph | Table> = [];

    children.push(
        new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl
                        ? `گزارش ویرایش خط‌به‌خط و اصلاح قرارداد: ${report.documentName}`
                        : `Contract Redline & Track Changes Report: ${report.documentName}`,
                    bold: true,
                    size: 32,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 160 },
        })
    );

    children.push(
        new Paragraph({
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl
                        ? `کتابچه معیارهای مبنا: ${report.playbookName} | قلمرو حقوقی: ${report.jurisdiction} | سمت نمایندگی: ${report.partySide === 'first_party' ? 'طرف اول / موکل' : report.partySide === 'counterparty' ? 'طرف مقابل' : 'داور / بی‌طرف'}`
                        : `Playbook: ${report.playbookName} | Jurisdiction: ${report.jurisdiction} | Party Side: ${report.partySide}`,
                    size: 22,
                    color: '475569',
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 200 },
        })
    );

    children.push(
        new Paragraph({
            heading: HeadingLevel.HEADING_2,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl ? 'خلاصه اجرایی ممیزی' : 'Executive Review Summary',
                    bold: true,
                    size: 28,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { before: 120, after: 100 },
        })
    );

    children.push(
        new Paragraph({
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: report.executiveSummary || '-',
                    size: 24,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 240 },
        })
    );

    children.push(
        new Paragraph({
            heading: HeadingLevel.HEADING_2,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl ? 'متن اصلاح‌شده با ردگیری تغییرات (ورد)' : 'Redlined Clauses (Native Word Track Changes)',
                    bold: true,
                    size: 28,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { before: 140, after: 120 },
        })
    );

    for (const clause of report.clauses) {
        const clauseIsRtl = hasRtlCharacters(clause.originalText || clause.proposedText) || isRtl;
        const clauseAlign = clauseIsRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

        const statusBadge =
            clause.status === 'red_line_violation'
                ? clauseIsRtl
                    ? '[نقض خط قرمز]'
                    : '[RED LINE VIOLATION]'
                : clause.status === 'negotiate'
                ? clauseIsRtl
                    ? '[نیازمند اصلاح / مذاکره]'
                    : '[NEGOTIATE]'
                : clauseIsRtl
                ? '[منطبق با کتابچه معیارها]'
                : '[ACCEPTABLE]';

        children.push(
            new Paragraph({
                heading: HeadingLevel.HEADING_3,
                alignment: clauseAlign,
                bidirectional: clauseIsRtl,
                children: [
                    new TextRun({
                        text: `${clause.clauseTitle} — ${statusBadge} (${clause.pageOrParagraphRef})`,
                        bold: true,
                        size: 25,
                        color: clause.status === 'red_line_violation' ? 'B91C1C' : clause.status === 'negotiate' ? 'B45309' : '047857',
                        rightToLeft: clauseIsRtl,
                    }),
                ],
                spacing: { before: 180, after: 80 },
            })
        );

        const chosenReplacement =
            clause.decision === 'fallback_selected' && clause.fallbackText
                ? clause.fallbackText
                : clause.proposedText;

        if (clause.decision === 'rejected' || clause.status === 'acceptable') {
            children.push(
                new Paragraph({
                    alignment: clauseAlign,
                    bidirectional: clauseIsRtl,
                    children: [
                        new TextRun({
                            text: clause.originalText || chosenReplacement || '-',
                            size: 23,
                            rightToLeft: clauseIsRtl,
                        }),
                    ],
                    spacing: { after: 80 },
                })
            );
        } else {
            // Native OOXML Track Changes: DeletedTextRun (<w:del>) + InsertedTextRun (<w:ins>)
            const runs: Array<DeletedTextRun | InsertedTextRun | TextRun> = [];
            if (clause.originalText) {
                runs.push(
                    new DeletedTextRun({
                        id: revId++,
                        author: authorName,
                        date: nowIso,
                        text: clause.originalText + ' ',
                        rightToLeft: clauseIsRtl,
                    })
                );
            }
            if (chosenReplacement) {
                runs.push(
                    new InsertedTextRun({
                        id: revId++,
                        author: authorName,
                        date: nowIso,
                        text: chosenReplacement,
                        rightToLeft: clauseIsRtl,
                    })
                );
            }
            children.push(
                new Paragraph({
                    alignment: clauseAlign,
                    bidirectional: clauseIsRtl,
                    children: runs,
                    spacing: { after: 100 },
                })
            );
        }

        // Legal Margin Rationale & Fallback Comment Box
        children.push(
            new Paragraph({
                alignment,
                bidirectional: isRtl,
                children: [
                    new TextRun({
                        text: isRtl ? 'استدلال حقوقی و جایگاه مذاکره‌ای: ' : 'Legal Rationale & Playbook Note: ',
                        bold: true,
                        size: 21,
                        color: '1E3A8A',
                        rightToLeft: isRtl,
                    }),
                    new TextRun({
                        text: clause.legalRationale,
                        size: 21,
                        color: '334155',
                        rightToLeft: isRtl,
                    }),
                ],
                spacing: { after: 60 },
            })
        );

        if (clause.fallbackText) {
            children.push(
                new Paragraph({
                    alignment: clauseAlign,
                    bidirectional: clauseIsRtl,
                    children: [
                        new TextRun({
                            text: clauseIsRtl ? 'بند جایگزین (Fallback Position): ' : 'Fallback Position: ',
                            bold: true,
                            size: 20,
                            color: '475569',
                            rightToLeft: clauseIsRtl,
                        }),
                        new TextRun({
                            text: clause.fallbackText,
                            italics: true,
                            size: 20,
                            color: '475569',
                            rightToLeft: clauseIsRtl,
                        }),
                    ],
                    spacing: { after: 140 },
                })
            );
        }
    }

    const doc = new Document({
        creator: authorName,
        title: `Redline - ${report.documentName}`,
        sections: [
            {
                properties: {
                    page: { margin: { top: 850, right: 850, bottom: 850, left: 850 } },
                },
                children,
            },
        ],
    });

    const blob = await Packer.toBlob(doc);
    const cleanBase = report.documentName.replace(/\.[^.]+$/, '');
    FileSaver.saveAs(blob, `Redline_${cleanBase}.docx`);
}

export function downloadReviewTableCsv(table: ReviewTable, docs: VaultDocument[], uiLang: Language): void {
    const isFa = uiLang === 'fa';
    const headers = [
        isFa ? 'نام سند' : 'Document',
        ...table.columns.flatMap((c) => [
            c.title,
            `${c.title} (${isFa ? 'ریسک' : 'Risk'})`,
            `${c.title} (${isFa ? 'مستند و صفحه' : 'Quote & Page'})`,
        ]),
    ];

    const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;

    const rows = docs.map((doc) => {
        const cols = table.columns.flatMap((col) => {
            const cell = table.cells[`${doc.id}::${col.id}`];
            return [
                cell?.value || '-',
                cell?.riskLevel || '-',
                cell ? `${cell.pageOrSectionRef}: ${cell.clauseQuote}` : '-',
            ];
        });
        return [doc.name, ...cols].map(escapeCsv).join(',');
    });

    const csvBody = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csvBody], { type: 'text/csv;charset=utf-8;' });
    FileSaver.saveAs(blob, `ReviewTable_${table.title.replace(/\s+/g, '_')}.csv`);
}

export async function downloadReviewTableDocx(
    table: ReviewTable,
    docs: VaultDocument[],
    uiLang: Language
): Promise<void> {
    const isRtl = uiLang === 'fa';
    const alignment = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

    const headerCells = [
        new TableCell({
            children: [
                new Paragraph({
                    alignment,
                    bidirectional: isRtl,
                    children: [new TextRun({ text: isRtl ? 'سند / پرونده' : 'Document', bold: true, size: 22, rightToLeft: isRtl })],
                }),
            ],
        }),
        ...table.columns.map(
            (c) =>
                new TableCell({
                    children: [
                        new Paragraph({
                            alignment,
                            bidirectional: isRtl,
                            children: [new TextRun({ text: c.title, bold: true, size: 22, rightToLeft: isRtl })],
                        }),
                    ],
                })
        ),
    ];

    const dataRows = docs.map(
        (doc) =>
            new TableRow({
                children: [
                    new TableCell({
                        children: [
                            new Paragraph({
                                alignment,
                                bidirectional: isRtl,
                                children: [new TextRun({ text: doc.name, bold: true, size: 20, rightToLeft: isRtl })],
                            }),
                        ],
                    }),
                    ...table.columns.map((col) => {
                        const cell = table.cells[`${doc.id}::${col.id}`];
                        const content = cell
                            ? `${cell.value}\n[${cell.riskLevel.toUpperCase()} · ${cell.pageOrSectionRef}]\n«${cell.clauseQuote}»`
                            : '—';
                        return new TableCell({
                            children: [
                                new Paragraph({
                                    alignment,
                                    bidirectional: isRtl,
                                    children: [new TextRun({ text: content, size: 19, rightToLeft: isRtl })],
                                }),
                            ],
                        });
                    }),
                ],
            })
    );

    const wordTable = new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: {
            top: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
            bottom: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
            left: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
            right: { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' },
            insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
            insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'E2E8F0' },
        },
        rows: [new TableRow({ children: headerCells }), ...dataRows],
    });

    const wordDoc = new Document({
        creator: 'KheradYar Legal AI',
        title: table.title,
        sections: [
            {
                properties: {
                    page: { margin: { top: 750, right: 750, bottom: 750, left: 750 } },
                },
                children: [
                    new Paragraph({
                        heading: HeadingLevel.HEADING_1,
                        alignment,
                        bidirectional: isRtl,
                        children: [
                            new TextRun({
                                text: isRtl ? `جدول مرور ساختاریافته: ${table.title}` : `Review Table Matrix: ${table.title}`,
                                bold: true,
                                size: 30,
                                rightToLeft: isRtl,
                            }),
                        ],
                        spacing: { after: 200 },
                    }),
                    wordTable,
                ],
            },
        ],
    });

    const blob = await Packer.toBlob(wordDoc);
    FileSaver.saveAs(blob, `ReviewTable_${table.title.replace(/\s+/g, '_')}.docx`);
}

export async function downloadBlacklineCompareDocx(
    report: BlacklineCompareReport,
    uiLang: Language
): Promise<void> {
    const isRtl = uiLang === 'fa' || hasRtlCharacters(report.executiveSummary);
    const alignment = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
    const nowIso = new Date().toISOString();
    const authorName = 'KheradYar Blackline AI';
    let revId = 1;

    const children: Array<Paragraph | Table> = [
        new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl
                        ? `گزارش مقایسه دو نسخه قرارداد و خلأهای بندها: ${report.docV1Name} ⟷ ${report.docV2Name}`
                        : `Blackline Contract Comparison & Gap Report: ${report.docV1Name} vs ${report.docV2Name}`,
                    bold: true,
                    size: 30,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 160 },
        }),
        new Paragraph({
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: report.executiveSummary || '-',
                    size: 23,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 200 },
        }),
    ];

    for (const chg of report.clauseChanges) {
        children.push(
            new Paragraph({
                heading: HeadingLevel.HEADING_3,
                alignment,
                bidirectional: isRtl,
                children: [
                    new TextRun({
                        text: `${chg.clauseTitle} [${chg.changeType.toUpperCase()} · ${chg.riskDelta.toUpperCase()}]`,
                        bold: true,
                        size: 24,
                        rightToLeft: isRtl,
                    }),
                ],
                spacing: { before: 140, after: 60 },
            })
        );
        const diffChildren: any[] = [];
        if (chg.v1Excerpt) {
            diffChildren.push(
                new DeletedTextRun({
                    text: chg.v1Excerpt + ' ',
                    id: revId++,
                    author: authorName,
                    date: nowIso,
                })
            );
        }
        if (chg.v2Excerpt) {
            diffChildren.push(
                new InsertedTextRun({
                    text: chg.v2Excerpt,
                    id: revId++,
                    author: authorName,
                    date: nowIso,
                })
            );
        }
        if (diffChildren.length > 0) {
            children.push(
                new Paragraph({
                    alignment,
                    bidirectional: isRtl,
                    children: diffChildren,
                    spacing: { after: 80 },
                })
            );
        }
        children.push(
            new Paragraph({
                alignment,
                bidirectional: isRtl,
                children: [
                    new TextRun({
                        text: chg.legalImpactAnalysis,
                        size: 21,
                        color: '334155',
                        rightToLeft: isRtl,
                    }),
                ],
                spacing: { after: 120 },
            })
        );
    }

    if (report.missingClauses.length > 0) {
        children.push(
            new Paragraph({
                heading: HeadingLevel.HEADING_2,
                alignment,
                bidirectional: isRtl,
                children: [
                    new TextRun({
                        text: isRtl ? 'بندهای مفقوده و خلأهای حفاظتی قرارداد' : 'Missing Clause Gaps & Recommended Insertions',
                        bold: true,
                        size: 26,
                        rightToLeft: isRtl,
                    }),
                ],
                spacing: { before: 200, after: 120 },
            })
        );
        for (const gap of report.missingClauses) {
            children.push(
                new Paragraph({
                    alignment,
                    bidirectional: isRtl,
                    children: [
                        new TextRun({
                            text: `[${gap.importance.toUpperCase()}] ${gap.clauseTitle}: `,
                            bold: true,
                            size: 22,
                            rightToLeft: isRtl,
                        }),
                        new TextRun({
                            text: `${gap.statutoryRationale}\n${isRtl ? 'متن پیشنهادی:' : 'Suggested Clause:'} ${gap.suggestedModelClause}`,
                            size: 21,
                            rightToLeft: isRtl,
                        }),
                    ],
                    spacing: { after: 120 },
                })
            );
        }
    }

    const doc = new Document({
        creator: 'KheradYar Blackline AI',
        title: `Blackline_${report.docV1Name}_vs_${report.docV2Name}`,
        sections: [{ properties: { page: { margin: { top: 800, right: 800, bottom: 800, left: 800 } } }, children }],
    });
    const blob = await Packer.toBlob(doc);
    FileSaver.saveAs(blob, `Blackline_${report.docV1Name}_vs_${report.docV2Name}.docx`.replace(/\s+/g, '_'));
}

export async function downloadMatterIntelligenceDocx(
    report: MatterIntelligenceReport,
    uiLang: Language
): Promise<void> {
    const isRtl = uiLang === 'fa' || hasRtlCharacters(report.executiveSummary);
    const alignment = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

    const children: Array<Paragraph | Table> = [
        new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl
                        ? `گزارش زمان‌نگار وقایع، تناقضات و مواعد پرونده: ${report.vaultTitle}`
                        : `Matter Chronology, Contradictions & Deadlines: ${report.vaultTitle}`,
                    bold: true,
                    size: 30,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 140 },
        }),
        new Paragraph({
            alignment,
            bidirectional: isRtl,
            children: [new TextRun({ text: report.executiveSummary || '-', size: 22, rightToLeft: isRtl })],
            spacing: { after: 200 },
        }),
        new Paragraph({
            heading: HeadingLevel.HEADING_2,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl ? 'جدول زمان‌نگار و کشف تعارضات' : 'Chronology & Contradiction Matrix',
                    bold: true,
                    size: 26,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { after: 100 },
        }),
    ];

    for (const item of report.chronology) {
        const line = `${item.dateOrPeriod} | ${item.actorOrParty} | ${item.sourceDocName} (${item.pageOrRef})${item.contradictionFlag ? (isRtl ? ' [تعارض/تناقض]' : ' [CONTRADICTION]') : ''}\n${item.eventSummary}${item.contradictionFlag && item.contradictionNote ? `\n${isRtl ? 'تعارض:' : 'Conflict:'} ${item.contradictionNote}` : ''}${item.crossExamQuestion ? `\n${isRtl ? 'پرسش تقابلی/قضایی:' : 'Cross-Exam:'} ${item.crossExamQuestion}` : ''}`;
        children.push(
            new Paragraph({
                alignment,
                bidirectional: isRtl,
                children: [new TextRun({ text: line, size: 21, rightToLeft: isRtl })],
                spacing: { after: 120 },
            })
        );
    }

    children.push(
        new Paragraph({
            heading: HeadingLevel.HEADING_2,
            alignment,
            bidirectional: isRtl,
            children: [
                new TextRun({
                    text: isRtl ? 'مواعد قانونی و تعهدات زمان‌بندی‌شده' : 'Obligations & Statutory Deadlines',
                    bold: true,
                    size: 26,
                    rightToLeft: isRtl,
                }),
            ],
            spacing: { before: 180, after: 100 },
        })
    );

    for (const d of report.deadlines) {
        const line = `[${d.severity.toUpperCase()}] ${d.obligationTitle} — ${d.dueDateOrWindow} (${d.responsibleParty})\n${d.statutoryOrContractBasis} | ${d.sourceDocName}\n${d.actionRequired}`;
        children.push(
            new Paragraph({
                alignment,
                bidirectional: isRtl,
                children: [new TextRun({ text: line, size: 21, rightToLeft: isRtl })],
                spacing: { after: 120 },
            })
        );
    }

    const doc = new Document({
        creator: 'KheradYar Matter Intelligence',
        title: report.vaultTitle,
        sections: [{ properties: { page: { margin: { top: 800, right: 800, bottom: 800, left: 800 } } }, children }],
    });
    const blob = await Packer.toBlob(doc);
    FileSaver.saveAs(blob, `MatterIntelligence_${report.vaultTitle.replace(/\s+/g, '_')}.docx`);
}

export function downloadMatterDeadlinesIcs(
    deadlines: MatterDeadlineItem[],
    vaultTitle: string
): void {
    const cleanText = (s: string) =>
        String(s || '')
            .replace(/\\/g, '\\\\')
            .replace(/\r?\n/g, '\\n')
            .replace(/,/g, '\\,')
            .replace(/;/g, '\\;');

    const dtStamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const todayIso = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const lines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//KheradYar Legal AI//Deadlines Tracker//EN',
        'CALSCALE:GREGORIAN',
    ];

    deadlines.forEach((d, idx) => {
        const match = (d.isoDateHint || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const dtStart = match ? `${match[1]}${match[2]}${match[3]}` : todayIso;
        lines.push('BEGIN:VEVENT');
        lines.push(`UID:kheradyar-${idx}-${Date.now()}@kheradyar.local`);
        lines.push(`DTSTAMP:${dtStamp}`);
        lines.push(`DTSTART;VALUE=DATE:${dtStart}`);
        lines.push(`SUMMARY:${cleanText(`[${d.severity.toUpperCase()}] ${d.obligationTitle} (${vaultTitle})`)}`);
        lines.push(
            `DESCRIPTION:${cleanText(
                `Window: ${d.dueDateOrWindow}\nBasis: ${d.statutoryOrContractBasis}\nResponsible: ${d.responsibleParty}\nSource: ${d.sourceDocName}\nAction: ${d.actionRequired}`
            )}`
        );
        lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    FileSaver.saveAs(blob, `Deadlines_${vaultTitle.replace(/\s+/g, '_')}.ics`);
}

export function downloadPrivilegeLogCsv(
    entries: PrivilegeLogEntry[],
    vaultTitle: string
): void {
    const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Document', 'Privilege Category', 'Redaction Count', 'Masked Entity Types', 'Legal Basis']
        .map(esc)
        .join(',');
    const rows = entries.map((e) =>
        [
            e.docName,
            e.privilegeCategory,
            String(e.redactionCount),
            e.redactedTypes.join(' | ') || '-',
            e.legalBasis,
        ]
            .map(esc)
            .join(',')
    );
    const csv = '\uFEFF' + [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    FileSaver.saveAs(blob, `PrivilegeLog_${vaultTitle.replace(/\s+/g, '_')}.csv`);
}
