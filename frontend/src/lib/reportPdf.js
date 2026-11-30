import { jsPDF } from 'jspdf';

// jsPDF's built-in fonts only cover Latin-1, so normalise common Unicode punctuation first.
const clean = (s = '') =>
  String(s)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u25CF\u25AA]/g, '-')
    .replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, '');

export function exportReportPdf(report) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const maxW = W - M * 2;
  let y = M;

  const ensure = (h) => {
    if (y + h > H - M) {
      doc.addPage();
      y = M;
    }
  };

  const text = (str, { size = 10, bold = false, color = [51, 65, 85], indent = 0, gap = 4 } = {}) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(clean(str), maxW - indent);
    const lh = size * 1.4;
    lines.forEach((line) => {
      ensure(lh);
      doc.text(line, M + indent, y + size);
      y += lh;
    });
    y += gap;
  };

  const heading = (str) => {
    ensure(40);
    y += 8;
    text(str, { size: 13, bold: true, color: [15, 118, 110], gap: 2 });
    doc.setDrawColor(203, 213, 225);
    doc.line(M, y, W - M, y);
    y += 8;
  };

  const bullets = (items, color) => {
    (items || []).forEach((it) => text(`- ${it}`, { indent: 10, gap: 2, color }));
    y += 2;
  };

  // Header band
  doc.setFillColor(15, 118, 110);
  doc.rect(0, 0, W, 92, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Mock Interview Report', M, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(
    clean(`${report.categoryLabel} | ${report.difficulty} | ${new Date(report.date).toLocaleDateString()}`),
    M,
    66,
  );
  y = 116;

  text(`Overall score: ${report.overallScore} / 100  (${report.level})`, { size: 16, bold: true, color: [15, 23, 42], gap: 6 });
  text(
    `Questions answered: ${report.questionsAnswered} of ${report.totalQuestions}    Average score: ${report.averageScore} / 10`,
    { gap: 2 },
  );
  text(
    `Technical knowledge: ${report.technicalScore}/100    Answer clarity: ${report.clarityScore}/100    Concept understanding: ${report.conceptScore}/100`,
  );

  heading('Summary');
  text(report.summary);

  heading('Strongest topics');
  if (report.strongTopics?.length) bullets(report.strongTopics); else text('No topic reached a strong score yet.');

  heading('Weakest topics');
  if (report.weakTopics?.length) bullets(report.weakTopics); else text('No weak topics - great job!');

  heading('Suggested topics to study');
  bullets(report.studyTopics);

  heading('Improvement plan');
  (report.improvementPlan || []).forEach((step, i) => text(`${i + 1}. ${step}`, { indent: 6, gap: 3 }));

  heading('Detailed feedback');
  (report.details || []).forEach((d) => {
    ensure(60);
    text(`Q${d.index}. ${d.question}`, { bold: true, size: 11, color: [15, 23, 42], gap: 2 });
    text(`Topic: ${d.topic}    Score: ${d.score}/10`, { size: 9, color: [100, 116, 139], gap: 2 });
    text(`Your answer: ${d.answer}`, { indent: 8, gap: 3 });
    if (d.correctPoints?.length) { text('What was correct', { bold: true, size: 9, indent: 8, gap: 1 }); bullets(d.correctPoints, [4, 120, 87]); }
    if (d.missingPoints?.length) { text('Missing points', { bold: true, size: 9, indent: 8, gap: 1 }); bullets(d.missingPoints, [180, 83, 9]); }
    if (d.suggestions?.length) { text('Suggestions', { bold: true, size: 9, indent: 8, gap: 1 }); bullets(d.suggestions); }
    if (d.idealAnswer) text(`Ideal answer: ${d.idealAnswer}`, { indent: 8, gap: 8 });
  });

  // Footer with page numbers
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`MockMate AI  -  page ${i} of ${pages}`, W / 2, H - 24, { align: 'center' });
  }

  doc.save(`interview-report-${report.sessionId}.pdf`);
}
