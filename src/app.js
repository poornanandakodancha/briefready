import { analyzeRequest, calculateReadiness, nextStatus, buildQuestionForField, STATUS } from './analyzer.js';
import { BRIEF_FIELDS, EXAMPLE_PROJECT_NAME, EXAMPLE_REQUEST } from './fields.js';
import {
  buildBriefFilename,
  downloadMarkdownFile,
  formatClientEmail,
  formatMarkdownBrief,
} from './export.js';
import { isAiAvailable } from './ai.js';

const STATUS_GLYPH = {
  [STATUS.CONFIRMED]: '✓',
  [STATUS.UNCLEAR]: '?',
  [STATUS.MISSING]: '!',
};

const appState = {
  hasGenerated: false,
  activeStep: 1,
  projectName: 'Untitled Client Brief',
  projectNameEdited: false,
  fields: [],
  questionOverrides: {},
  dismissedFieldIds: new Set(),
  customQuestions: [],
  nextCustomId: 1,
};

const el = {
  stepButtons: Array.from(document.querySelectorAll('.step-button')),
  requestInput: document.getElementById('request-input'),
  inputStats: document.getElementById('input-stats'),
  inputFeedback: document.getElementById('input-feedback'),
  generateBtn: document.getElementById('generate-btn'),
  exampleBtn: document.getElementById('example-btn'),
  clearBtn: document.getElementById('clear-btn'),
  resultsSection: document.getElementById('results-section'),
  projectNameInput: document.getElementById('project-name-input'),
  readinessScoreText: document.getElementById('readiness-score-text'),
  readinessProgressbar: document.getElementById('readiness-progressbar'),
  readinessFill: document.getElementById('readiness-fill'),
  readinessVerdict: document.getElementById('readiness-verdict'),
  countConfirmed: document.getElementById('count-confirmed'),
  countUnclear: document.getElementById('count-unclear'),
  countMissing: document.getElementById('count-missing'),
  briefCards: document.getElementById('brief-cards'),
  questionsCountPill: document.getElementById('questions-count-pill'),
  questionsList: document.getElementById('questions-list'),
  addQuestionForm: document.getElementById('add-question-form'),
  customQuestionInput: document.getElementById('custom-question-input'),
  copyBriefBtn: document.getElementById('copy-brief-btn'),
  copyEmailBtn: document.getElementById('copy-email-btn'),
  downloadMdBtn: document.getElementById('download-md-btn'),
  exportStatus: document.getElementById('export-status'),
  clipboardFallback: document.getElementById('clipboard-fallback'),
  fallbackTextarea: document.getElementById('fallback-textarea'),
  fallbackCloseBtn: document.getElementById('fallback-close-btn'),
  aiModeNote: document.getElementById('ai-mode-note'),
  srAnnouncer: document.getElementById('sr-announcer'),
};

function announce(message) {
  el.srAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    el.srAnnouncer.textContent = message;
  });
}

function setActiveStep(stepNumber) {
  appState.activeStep = stepNumber;
  for (const button of el.stepButtons) {
    const step = Number(button.dataset.step);
    const isActive = step === stepNumber;
    button.classList.toggle('is-active', isActive);
    button.classList.toggle('is-complete', appState.hasGenerated && step < stepNumber);
    if (isActive) {
      button.setAttribute('aria-current', 'step');
    } else {
      button.removeAttribute('aria-current');
    }
  }
}

function updateInputStats() {
  const value = el.requestInput.value;
  const charCount = value.length;
  el.inputStats.textContent = `${charCount} character${charCount === 1 ? '' : 's'}`;
}

function inferProjectName(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) return 'Untitled Client Brief';
  if (trimmed === EXAMPLE_REQUEST.trim()) return EXAMPLE_PROJECT_NAME;

  const firstLine = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !/^(hi|hello|hey|dear)\b/i.test(line));

  if (!firstLine) return 'Client Project Brief';
  const words = firstLine
    .replace(/[^\w\s-]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 6);
  const candidate = words.join(' ');
  return candidate.length >= 4 ? candidate : 'Client Project Brief';
}

function getActiveQuestions() {
  const fieldQuestions = [];

  for (const field of appState.fields) {
    if (field.status === STATUS.CONFIRMED) continue;
    if (appState.dismissedFieldIds.has(field.id)) continue;

    const override = appState.questionOverrides[field.id];
    const text = typeof override === 'string' ? override : field.question;
    if (!text || !text.trim()) continue;

    fieldQuestions.push({
      id: `q-${field.id}`,
      fieldId: field.id,
      fieldLabel: field.label,
      text,
      isCustom: false,
    });
  }

  return [...fieldQuestions, ...appState.customQuestions];
}

function renderSummary() {
  const { counts, score, readinessLabel, readinessTier } = calculateReadiness(appState.fields);

  el.readinessScoreText.textContent = `${score}%`;
  el.readinessProgressbar.setAttribute('aria-valuenow', String(score));
  el.readinessFill.style.width = `${score}%`;
  el.readinessFill.className = `progress-fill tier-${readinessTier}`;
  el.readinessVerdict.textContent = readinessLabel;

  el.countConfirmed.textContent = `${STATUS_GLYPH.Confirmed} ${counts.confirmed} Confirmed`;
  el.countUnclear.textContent = `${STATUS_GLYPH.Unclear} ${counts.unclear} Unclear`;
  el.countMissing.textContent = `${STATUS_GLYPH.Missing} ${counts.missing} Missing`;
}

function renderBriefCards() {
  const fragment = document.createDocumentFragment();

  for (const field of appState.fields) {
    const statusLower = field.status.toLowerCase();

    const card = document.createElement('article');
    card.className = `field-card field-card--${statusLower}`;

    const top = document.createElement('div');
    top.className = 'field-card-top';

    const titleWrap = document.createElement('div');
    const title = document.createElement('h3');
    title.className = 'field-title';
    title.textContent = field.label;

    const hint = document.createElement('p');
    hint.className = 'field-hint';
    hint.textContent = field.hint;

    titleWrap.append(title, hint);

    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `status-chip status-chip--${statusLower}`;
    chip.textContent = `${STATUS_GLYPH[field.status]} ${field.status}`;
    chip.setAttribute(
      'aria-label',
      `${field.label} status is ${field.status}. Click to cycle status.`
    );

    chip.addEventListener('click', () => {
      cycleFieldStatus(field.id);
    });

    top.append(titleWrap, chip);

    const textareaId = `brief-field-${field.id}`;
    const label = document.createElement('label');
    label.className = 'sr-only';
    label.htmlFor = textareaId;
    label.textContent = `${field.label} details`;

    const textarea = document.createElement('textarea');
    textarea.id = textareaId;
    textarea.className = 'field-textarea';
    textarea.rows = 3;
    textarea.placeholder = 'No details captured yet. Type notes or click the status chip to update.';
    textarea.value = field.value;

    textarea.addEventListener('input', () => {
      field.value = textarea.value;
      setActiveStep(2);
    });

    card.append(top, label, textarea);

    if (field.status === STATUS.UNCLEAR && field.vagueWord) {
      const vagueNote = document.createElement('p');
      vagueNote.className = 'vague-note';
      vagueNote.textContent = `Vague wording flagged: "${field.vagueWord}"`;
      card.appendChild(vagueNote);
    }

    fragment.appendChild(card);
  }

  el.briefCards.replaceChildren(fragment);
}

function renderQuestions() {
  const questions = getActiveQuestions();
  const count = questions.length;
  el.questionsCountPill.textContent = `${count} question${count === 1 ? '' : 's'}`;

  if (count === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'questions-empty';
    emptyBox.textContent = 'No open questions — all points are confirmed or resolved.';
    el.questionsList.replaceChildren(emptyBox);
    return;
  }

  const fragment = document.createDocumentFragment();

  questions.forEach((question, index) => {
    const item = document.createElement('div');
    item.className = 'question-item';

    const top = document.createElement('div');
    top.className = 'question-item-top';

    const source = document.createElement('span');
    source.className = 'question-source';
    source.textContent = question.isCustom
      ? `Q${index + 1} · Custom`
      : `Q${index + 1} · ${question.fieldLabel}`;

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-small btn-ghost';
    removeBtn.textContent = 'Remove';
    removeBtn.setAttribute('aria-label', `Remove question ${index + 1}`);

    removeBtn.addEventListener('click', () => {
      removeQuestion(question);
    });

    top.append(source, removeBtn);

    const textareaId = `question-input-${question.id}`;
    const label = document.createElement('label');
    label.className = 'sr-only';
    label.htmlFor = textareaId;
    label.textContent = `Edit question ${index + 1}`;

    const textarea = document.createElement('textarea');
    textarea.id = textareaId;
    textarea.className = 'question-textarea';
    textarea.rows = 2;
    textarea.value = question.text;

    textarea.addEventListener('input', () => {
      setActiveStep(3);
      if (question.isCustom) {
        const target = appState.customQuestions.find((q) => q.id === question.id);
        if (target) target.text = textarea.value;
      } else {
        appState.questionOverrides[question.fieldId] = textarea.value;
      }
    });

    item.append(top, label, textarea);
    fragment.appendChild(item);
  });

  el.questionsList.replaceChildren(fragment);
}

function cycleFieldStatus(fieldId) {
  const field = appState.fields.find((item) => item.id === fieldId);
  const fieldDef = BRIEF_FIELDS.find((item) => item.id === fieldId);
  if (!field || !fieldDef) return;

  const updatedStatus = nextStatus(field.status);
  field.status = updatedStatus;

  if (updatedStatus === STATUS.CONFIRMED) {
    field.question = '';
    appState.dismissedFieldIds.delete(fieldId);
  } else {
    appState.dismissedFieldIds.delete(fieldId);
    field.question = buildQuestionForField(fieldDef, updatedStatus, field.vagueWord);
    if (typeof appState.questionOverrides[fieldId] !== 'string') {
      delete appState.questionOverrides[fieldId];
    }
  }

  renderSummary();
  renderBriefCards();
  renderQuestions();
  setActiveStep(2);

  announce(`${field.label} marked as ${updatedStatus}.`);
}

function removeQuestion(question) {
  if (question.isCustom) {
    appState.customQuestions = appState.customQuestions.filter((q) => q.id !== question.id);
  } else if (question.fieldId) {
    appState.dismissedFieldIds.add(question.fieldId);
  }

  renderQuestions();
  setActiveStep(3);
  announce('Question removed.');
}

function handleGenerateBrief() {
  const rawText = el.requestInput.value;
  if (!rawText.trim()) {
    el.inputFeedback.textContent =
      'Please paste a client request first, or click "Use example" to try a sample.';
    el.inputFeedback.classList.add('is-error');
    el.requestInput.focus();
    return;
  }

  el.inputFeedback.textContent = '';
  el.inputFeedback.classList.remove('is-error');

  const analysis = analyzeRequest(rawText);
  appState.hasGenerated = true;
  appState.fields = analysis.fields;
  appState.questionOverrides = {};
  appState.dismissedFieldIds = new Set();

  if (!appState.projectNameEdited) {
    appState.projectName = inferProjectName(rawText);
    el.projectNameInput.value = appState.projectName;
  }

  el.resultsSection.hidden = false;
  el.clipboardFallback.hidden = true;
  el.exportStatus.textContent = '';

  renderSummary();
  renderBriefCards();
  renderQuestions();
  setActiveStep(2);

  announce(
    `Brief generated. Readiness ${analysis.score} percent: ${analysis.readinessLabel}.`
  );
  el.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function handleUseExample() {
  el.requestInput.value = EXAMPLE_REQUEST;
  appState.projectNameEdited = false;
  updateInputStats();
  el.inputFeedback.textContent = 'Sample bakery request loaded. Generating brief...';
  el.inputFeedback.classList.remove('is-error');
  handleGenerateBrief();
}

function handleClear() {
  el.requestInput.value = '';
  appState.hasGenerated = false;
  appState.fields = [];
  appState.questionOverrides = {};
  appState.dismissedFieldIds = new Set();
  appState.customQuestions = [];
  appState.projectName = 'Untitled Client Brief';
  appState.projectNameEdited = false;
  el.projectNameInput.value = appState.projectName;
  el.resultsSection.hidden = true;
  el.clipboardFallback.hidden = true;
  el.exportStatus.textContent = '';
  el.inputFeedback.textContent = 'Cleared.';
  el.inputFeedback.classList.remove('is-error');
  updateInputStats();
  setActiveStep(1);
  el.requestInput.focus();
}

function getExportState() {
  return {
    projectName: el.projectNameInput.value.trim() || 'Untitled Client Brief',
    fields: appState.fields,
    questions: getActiveQuestions(),
  };
}

async function copyTextWithFallback(text, successMessage) {
  el.clipboardFallback.hidden = true;
  el.exportStatus.classList.remove('is-error');

  try {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      throw new Error('Clipboard API unavailable');
    }
    await navigator.clipboard.writeText(text);
    el.exportStatus.textContent = successMessage;
    setActiveStep(3);
  } catch {
    el.fallbackTextarea.value = text;
    el.clipboardFallback.hidden = false;
    el.fallbackTextarea.focus();
    el.fallbackTextarea.select();
    el.exportStatus.textContent =
      'Automatic copy is blocked in this browser. Copy the selected text below.';
    el.exportStatus.classList.add('is-error');
    setActiveStep(3);
  }
}

function initEventListeners() {
  el.stepButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const step = Number(button.dataset.step);
      const targetId = button.dataset.target;
      const targetEl = document.getElementById(targetId);

      if ((step === 2 || step === 3) && !appState.hasGenerated) {
        el.inputFeedback.textContent =
          'Generate a brief from Step 1 first (or click "Use example").';
        el.inputFeedback.classList.add('is-error');
        el.requestInput.focus();
        return;
      }

      setActiveStep(step);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  el.requestInput.addEventListener('input', updateInputStats);
  el.requestInput.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      handleGenerateBrief();
    }
  });

  el.generateBtn.addEventListener('click', handleGenerateBrief);
  el.exampleBtn.addEventListener('click', handleUseExample);
  el.clearBtn.addEventListener('click', handleClear);

  el.projectNameInput.addEventListener('input', () => {
    appState.projectNameEdited = true;
    appState.projectName = el.projectNameInput.value;
  });

  el.addQuestionForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = el.customQuestionInput.value.trim();
    if (!text) {
      el.customQuestionInput.focus();
      return;
    }

    appState.customQuestions.push({
      id: `custom-${appState.nextCustomId++}`,
      fieldId: null,
      fieldLabel: 'Custom',
      text,
      isCustom: true,
    });

    el.customQuestionInput.value = '';
    renderQuestions();
    setActiveStep(3);
    announce('Custom question added.');
  });

  el.copyBriefBtn.addEventListener('click', () => {
    const markdown = formatMarkdownBrief(getExportState());
    copyTextWithFallback(markdown, 'Markdown brief copied to clipboard.');
  });

  el.copyEmailBtn.addEventListener('click', () => {
    const email = formatClientEmail(getExportState());
    copyTextWithFallback(email, 'Client follow-up email copied to clipboard.');
  });

  el.downloadMdBtn.addEventListener('click', () => {
    const exportState = getExportState();
    const markdown = formatMarkdownBrief(exportState);
    const filename = buildBriefFilename(exportState.projectName);
    downloadMarkdownFile(filename, markdown);
    el.exportStatus.classList.remove('is-error');
    el.exportStatus.textContent = `Downloaded ${filename}.`;
    setActiveStep(3);
  });

  el.fallbackCloseBtn.addEventListener('click', () => {
    el.clipboardFallback.hidden = true;
  });
}

function init() {
  el.aiModeNote.textContent = isAiAvailable()
    ? 'AI refine: enabled'
    : 'AI refine: off by default';
  updateInputStats();
  initEventListeners();
}

init();
