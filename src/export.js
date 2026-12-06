import { calculateReadiness } from './analyzer.js';

/**
 * Format the current brief state as a clean Markdown document.
 * @param {{ projectName: string, fields: Array, questions: Array }} state
 * @returns {string}
 */
export function formatMarkdownBrief(state) {
  const projectName = (state.projectName || 'Untitled Client Brief').trim();
  const { counts, score, readinessLabel } = calculateReadiness(state.fields || []);

  const lines = [
    `# Project Brief: ${projectName}`,
    '',
    `**Readiness:** ${score}% — ${readinessLabel}  `,
    `**Summary:** ${counts.confirmed} Confirmed · ${counts.unclear} Unclear · ${counts.missing} Missing`,
    '',
    '## Brief Details',
    '',
  ];

  for (const field of state.fields || []) {
    const valueText = (field.value || '').trim() || '_Not provided yet_';
    lines.push(`### ${field.label} [${field.status}]`);
    lines.push(valueText);
    lines.push('');
  }

  const activeQuestions = (state.questions || []).filter((q) => q.text && q.text.trim());
  lines.push('## Open Questions for Client');
  lines.push('');

  if (activeQuestions.length === 0) {
    lines.push('_No open questions — all points are confirmed._');
  } else {
    activeQuestions.forEach((q, index) => {
      lines.push(`${index + 1}. ${q.text.trim()}`);
    });
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * Format a polite, ready-to-send client follow-up email containing open questions.
 * @param {{ projectName: string, fields: Array, questions: Array }} state
 * @returns {string}
 */
export function formatClientEmail(state) {
  const projectName = (state.projectName || 'your project').trim();
  const activeQuestions = (state.questions || []).filter((q) => q.text && q.text.trim());

  const confirmedFields = (state.fields || []).filter(
    (f) => f.status === 'Confirmed' && f.value && f.value.trim()
  );

  const lines = [
    `Subject: Quick follow-up questions for ${projectName}`,
    '',
    'Hi there,',
    '',
    `Thank you for sharing the details for ${projectName}. We have put together an initial brief so we can move forward smoothly.`,
    '',
  ];

  if (confirmedFields.length > 0) {
    lines.push('Here is what we have noted so far:');
    for (const field of confirmedFields) {
      lines.push(`- ${field.label}: ${field.value.trim()}`);
    }
    lines.push('');
  }

  if (activeQuestions.length > 0) {
    lines.push('Before we finalize scope and estimates, could you clarify a few quick points?');
    lines.push('');
    activeQuestions.forEach((q, index) => {
      lines.push(`${index + 1}. ${q.text.trim()}`);
    });
    lines.push('');
  } else {
    lines.push('Everything in the brief looks confirmed on our end — we are ready to proceed with the next steps!');
    lines.push('');
  }

  lines.push('Once you reply with these details, we will lock in the brief and share the next milestones.');
  lines.push('');
  lines.push('Best regards,');
  lines.push('[Your Name]');

  return lines.join('\n');
}

/**
 * Generate a safe lowercase filename slug from a project name.
 * @param {string} projectName
 * @returns {string}
 */
export function buildBriefFilename(projectName) {
  const slug = (projectName || 'project-brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${slug || 'project-brief'}.md`;
}

/**
 * Trigger a browser download for the given text content.
 * @param {string} filename
 * @param {string} content
 */
export function downloadMarkdownFile(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
