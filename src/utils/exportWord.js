import { BOOK_STATUS_META } from '../types/schema';
import { formatFullChineseDate, getLocalDateStr } from './date';

function sanitizeFilename(name) {
  return (name || '未命名書籍').replace(/[\\/:*?"<>|]/g, '_').trim();
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 150);
}

/**
 * Export a Book Review to a formatted Word (.docx) file using dynamically-imported `docx`.
 * Lazy-loaded so the main PWA bundle remains fast and lightweight.
 * @param {object} book
 * @param {number} [readingMinutes]
 */
export async function exportBookReviewToDocx(book, readingMinutes = 0) {
  if (!book) return;

  const {
    BorderStyle,
    Document,
    HeadingLevel,
    Packer,
    Paragraph,
    TextRun,
  } = await import('docx');

  const makeSectionParagraphs = (heading, bodyText) => {
    const paragraphs = [
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 280, after: 120 },
        border: {
          bottom: {
            color: 'E6DFD3',
            space: 4,
            style: BorderStyle.SINGLE,
            size: 6,
          },
        },
        children: [
          new TextRun({
            text: heading,
            bold: true,
            color: '6D8B74',
            size: 26,
          }),
        ],
      }),
    ];

    const lines = (bodyText || '（暫未填寫）').split('\n');
    for (const line of lines) {
      paragraphs.push(
        new Paragraph({
          spacing: { after: 120, line: 340 },
          children: [
            new TextRun({
              text: line.trim() === '' ? ' ' : line,
              color: '3A3532',
              size: 22,
            }),
          ],
        })
      );
    }
    return paragraphs;
  };

  const statusLabel = BOOK_STATUS_META[book.status]?.label || '閱讀筆記';
  const stars = book.rating > 0 ? '★'.repeat(book.rating) + '☆'.repeat(5 - book.rating) : '未評分';
  const todayStr = formatFullChineseDate(getLocalDateStr());

  const metaParts = [
    `作者：${book.author || '未填寫'}`,
    `分類：${book.category || '未分類'}`,
    `狀態：${statusLabel}`,
    `評分：${stars}`,
    `累計閱讀：${readingMinutes} 分鐘`,
  ];
  if (book.finishedAt) {
    metaParts.push(`完成日期：${formatFullChineseDate(book.finishedAt)}`);
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            heading: HeadingLevel.TITLE,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `《${book.title}》閱書後感`,
                bold: true,
                color: '3A3532',
                size: 36,
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 280 },
            children: [
              new TextRun({
                text: metaParts.join('  ｜  '),
                color: '8A8177',
                size: 20,
              }),
            ],
          }),
          ...makeSectionParagraphs('一、閱讀感覺（Feeling）', book.review?.feeling),
          ...makeSectionParagraphs('二、核心筆記與啟發（Takeaways）', book.review?.takeaways),
          ...makeSectionParagraphs('三、生活實踐與 Insights', book.review?.insights),
          new Paragraph({
            spacing: { before: 400 },
            children: [
              new TextRun({
                text: `由 Life OS 個人生活手帳匯出 · ${todayStr}`,
                italics: true,
                color: '8A8177',
                size: 18,
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `閱書後感_${sanitizeFilename(book.title)}.docx`);
}

/**
 * Export a Book Review to UTF-8 Markdown (.md).
 * @param {object} book
 * @param {number} [readingMinutes]
 */
export function exportBookReviewToMarkdown(book, readingMinutes = 0) {
  if (!book) return;
  const statusLabel = BOOK_STATUS_META[book.status]?.label || '閱讀筆記';
  const stars = book.rating > 0 ? `${book.rating} / 5` : '未評分';
  const todayStr = formatFullChineseDate(getLocalDateStr());

  const lines = [
    `# 《${book.title}》閱書後感`,
    '',
    `- **作者**：${book.author || '未填寫'}`,
    `- **分類**：${book.category || '未分類'}`,
    `- **狀態**：${statusLabel}`,
    `- **評分**：${stars}`,
    `- **累計閱讀**：${readingMinutes} 分鐘`,
    book.finishedAt ? `- **完成日期**：${formatFullChineseDate(book.finishedAt)}` : null,
    '',
    '## 一、閱讀感覺（Feeling）',
    '',
    book.review?.feeling?.trim() || '（暫未填寫）',
    '',
    '## 二、核心筆記與啟發（Takeaways）',
    '',
    book.review?.takeaways?.trim() || '（暫未填寫）',
    '',
    '## 三、生活實踐與 Insights',
    '',
    book.review?.insights?.trim() || '（暫未填寫）',
    '',
    '---',
    `*由 Life OS 個人生活手帳匯出 · ${todayStr}*`,
    '',
  ]
    .filter((line) => line !== null)
    .join('\n');

  const blob = new Blob([lines], { type: 'text/markdown;charset=utf-8' });
  downloadBlob(blob, `閱書後感_${sanitizeFilename(book.title)}.md`);
}
