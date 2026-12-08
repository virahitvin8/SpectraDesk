import { useEffect, useState, type FormEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Github,
  GraduationCap,
  Layers3,
  Loader2,
  Pause,
  Play,
  Plus,
  Radio,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ASSIGNMENTS,
  COURSE_ORDER,
  COURSES,
  DEFAULT_DEGREE,
  DEGREE_OPTIONS,
  assignmentsFor,
  formatDate,
  type AssignmentTopic,
  type CourseKey,
  type DegreeKey,
} from './catalog';
import { generatePersonalizedPdf, PAGE_STYLES } from './pdfGenerator';
import { PageStylePreview } from './components/PageStylePreview';
import {
  getEmailWebhookUrl,
  isEmailDeliveryConfigured,
  sendAssignmentEmail,
  type EmailDeliveryResult,
} from './emailClient';
import { CursorCrew } from './components/CursorCrew';
import { KingfisherLoader } from './components/KingfisherLoader';

type StepKind = 'home' | 'select' | 'details' | 'thanks';
type BusyKind = 'email' | null;

interface RecentExplorer {
  id: string;
  initials: string;
  name: string;
  course: string;
  time: string;
}

interface QrAutoDownloadState {
  status: 'preparing' | 'ready' | 'error';
  assignmentTitle: string;
  filename: string;
  blobUrl?: string;
  error?: string;
}

const RECENT_STORAGE_KEY = 'spectradesk_recent_explorers_v1';

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EX';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function fileStem(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'Student';
}

let lastPointer = { x: 0, y: 0, t: 0 };

function handleSnakePointerMove(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  const sx = ((x - 50) * 0.14).toFixed(1);
  const sy = ((y - 50) * 0.14).toFixed(1);
  event.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
  event.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
  event.currentTarget.style.setProperty('--sx', `${sx}px`);
  event.currentTarget.style.setProperty('--sy', `${sy}px`);

  const now = performance.now();
  const dt = Math.max(8, now - lastPointer.t);
  const dist = Math.hypot(event.clientX - lastPointer.x, event.clientY - lastPointer.y);
  const speed = Math.min(3.5, dist / dt);
  lastPointer = { x: event.clientX, y: event.clientY, t: now };

  const hueShift = Math.round((speed * 48) % 140);
  const sat = Math.round(64 + Math.min(30, speed * 14));
  event.currentTarget.style.setProperty('--chameleon-hue', `${hueShift}deg`);
  event.currentTarget.style.setProperty('--chameleon-sat', `${sat}%`);
}

export default function App() {
  const [step, setStep] = useState<StepKind>('home');
  const [openCourses, setOpenCourses] = useState<Record<CourseKey, boolean>>({
    RGIS803: false,
    RGIS804: false,
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [styleByAssignment, setStyleByAssignment] = useState<Record<string, string>>({});
  const [previewIndex, setPreviewIndex] = useState(0);
  const [degreeKey, setDegreeKey] = useState<DegreeKey>('M.Sc.');
  const [degree, setDegree] = useState<string>(DEFAULT_DEGREE);
  const [phdCourseName, setPhdCourseName] = useState<string>(
    'M.Tech. Remote Sensing and GIS (2nd Year, IIIrd Sem)',
  );
  const [name, setName] = useState('');
  const [pid, setPid] = useState('');
  const [date, setDate] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<BusyKind>(null);
  const [error, setError] = useState('');
  const [emailResult, setEmailResult] = useState<EmailDeliveryResult | null>(null);
  const [qrDownload, setQrDownload] = useState<QrAutoDownloadState | null>(null);
  const [recentExplorers, setRecentExplorers] = useState<RecentExplorer[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as RecentExplorer[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.slice(0, 8);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });
  const [motion, setMotion] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const selectedAssignments = selectedIds
    .map((id) => ASSIGNMENTS.find((a) => a.id === id))
    .filter((a): a is AssignmentTopic => Boolean(a));

  const displayDate = formatDate(date, selectedAssignments[0]?.date ?? 'December 2026');
  const trimmedName = name.trim();
  const trimmedPid = pid.trim().toUpperCase();
  const trimmedEmail = recipientEmail.trim();
  const effectiveDegree = degreeKey === 'Ph.D.' ? phdCourseName.trim() : degree;
  const ready =
    trimmedName.length >= 2 &&
    trimmedPid.length >= 2 &&
    trimmedEmail.includes('@') &&
    (degreeKey !== 'Ph.D.' || phdCourseName.trim().length >= 2) &&
    consent &&
    selectedAssignments.length > 0;
  const emailConfigured = isEmailDeliveryConfigured();

  // Auto-download personalized PDF when opened from a printed QR code (?dl=1&a=...&n=...&p=...&deg=...&dt=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('dl') !== '1') return;

    const assignmentId = params.get('a')?.trim() ?? '';
    const matched = ASSIGNMENTS.find((item) => item.id === assignmentId);
    if (!matched) {
      setQrDownload({
        status: 'error',
        assignmentTitle: 'Unknown assignment',
        filename: '',
        error: 'The QR code assignment ID could not be found.',
      });
      return;
    }

    const rawName = (params.get('n') ?? '').trim();
    const rawPid = (params.get('p') ?? '').trim().toUpperCase();
    const rawDeg = (params.get('deg') ?? '').trim();
    const rawDate = (params.get('dt') ?? '').trim();

    const matchedDegree = DEGREE_OPTIONS.find(
      (opt) => opt.key === rawDeg || opt.fullLabel === rawDeg,
    );
    const resolvedDegree = matchedDegree ? matchedDegree.fullLabel : rawDeg || DEFAULT_DEGREE;
    const resolvedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? formatDate(rawDate, matched.date)
      : rawDate || matched.date;

    setSelectedIds([matched.id]);
    if (rawName) setName(rawName);
    if (rawPid) setPid(rawPid);
    if (matchedDegree) {
      setDegreeKey(matchedDegree.key);
      setDegree(matchedDegree.fullLabel);
    } else if (rawDeg) {
      setDegreeKey('Ph.D.');
      setPhdCourseName(rawDeg);
    } else {
      setDegreeKey('M.Sc.');
      setDegree(DEFAULT_DEGREE);
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) setDate(rawDate);

    if (!rawName || !rawPid) {
      setQrDownload({
        status: 'error',
        assignmentTitle: matched.shortTitle,
        filename: '',
        error: 'The QR code is missing student name or PID details.',
      });
      return;
    }

    const shortSlug = matched.id.replace(/[^a-zA-Z0-9]+/g, '-');
    const filename = `Assignment-${matched.course}-${shortSlug}-${fileStem(rawName)}.pdf`;
    let cancelled = false;
    let createdUrl = '';

    setQrDownload({
      status: 'preparing',
      assignmentTitle: matched.shortTitle,
      filename,
    });

    generatePersonalizedPdf(matched, {
      name: rawName,
      pid: rawPid,
      date: resolvedDate,
      degree: resolvedDegree,
    })
      .then((blob) => {
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setQrDownload({
          status: 'ready',
          assignmentTitle: matched.shortTitle,
          filename,
          blobUrl: createdUrl,
        });
        const link = document.createElement('a');
        link.href = createdUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
      })
      .catch((cause) => {
        if (cancelled) return;
        setQrDownload({
          status: 'error',
          assignmentTitle: matched.shortTitle,
          filename,
          error: cause instanceof Error ? cause.message : 'Could not generate PDF from QR link.',
        });
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, []);

  // Scroll-speed chameleon hue shift
  useEffect(() => {
    if (!motion) return;
    let lastY = window.scrollY;
    let lastT = performance.now();
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const now = performance.now();
        const dy = Math.abs(window.scrollY - lastY);
        const dt = Math.max(16, now - lastT);
        const speed = Math.min(3, dy / dt);
        lastY = window.scrollY;
        lastT = now;
        const hue = Math.round((window.scrollY * 0.12 + speed * 45) % 120);
        document.documentElement.style.setProperty('--scroll-hue', `${hue}deg`);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [motion]);

  // Load recent users from Google Apps Script on mount for CursorCrew
  useEffect(() => {
    const url = getEmailWebhookUrl();
    if (!url) return;
    fetch(url)
      .then((r) => r.json())
      .then((data: { recentUsers?: RecentExplorer[] }) => {
        if (Array.isArray(data.recentUsers) && data.recentUsers.length > 0) {
          setRecentExplorers(data.recentUsers);
          try {
            localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(data.recentUsers));
          } catch {
            // ignore
          }
        }
      })
      .catch(() => {
        // ignore network errors
      });
  }, []);

  function clearOutputs() {
    setEmailResult(null);
    setError('');
  }

  function pickRandomStyleId(excludeId?: string): string {
    const candidates = excludeId
      ? PAGE_STYLES.filter((s) => s.id !== excludeId)
      : PAGE_STYLES;
    const pool = candidates.length > 0 ? candidates : PAGE_STYLES;
    return pool[Math.floor(Math.random() * pool.length)].id;
  }

  function ensureStyleForAssignment(id: string) {
    setStyleByAssignment((prev) =>
      prev[id] ? prev : { ...prev, [id]: pickRandomStyleId() },
    );
  }

  function refreshStyleForAssignment(id: string) {
    setStyleByAssignment((prev) => ({
      ...prev,
      [id]: pickRandomStyleId(prev[id]),
    }));
  }

  function toggleCourse(key: CourseKey) {
    setOpenCourses((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function toggleAssignment(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      ensureStyleForAssignment(id);
      return [...prev, id];
    });
    clearOutputs();
  }

  function removeAssignment(id: string) {
    setSelectedIds((prev) => {
      const next = prev.filter((item) => item !== id);
      setPreviewIndex((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      return next;
    });
    clearOutputs();
  }

  async function buildAssignmentBlob(
    item: AssignmentTopic,
  ): Promise<{ blob: Blob; filename: string }> {
    const itemDate = formatDate(date, item.date);
    const details = {
      name: trimmedName,
      pid: trimmedPid,
      date: itemDate,
      degree: effectiveDegree,
    };
    const blob = await generatePersonalizedPdf(
      item,
      details,
      styleByAssignment[item.id],
    );
    const shortSlug = item.id.replace(/[^a-zA-Z0-9]+/g, '-');
    const filename = `Assignment-${item.course}-${shortSlug}-${fileStem(trimmedName)}.pdf`;
    return { blob, filename };
  }

  async function handleSendEmail() {
    if (!ready) return;
    setBusy('email');
    setError('');
    setEmailResult(null);

    try {
      let sentCount = 0;
      let downloadedFallback = 0;
      for (const item of selectedAssignments) {
        const { blob, filename } = await buildAssignmentBlob(item);
        const itemCourse = COURSES[item.course];
        const result = await sendAssignmentEmail({
          studentName: trimmedName,
          pid: trimmedPid,
          degree: effectiveDegree,
          course: itemCourse.fullLabel,
          assignment: item.title,
          attachmentType: 'PDF',
          fileName: filename,
          blob,
          recipientEmail: trimmedEmail,
        });
        if (!result.ok) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          downloadedFallback += 1;
          continue;
        }
        sentCount += 1;
      }

      if (sentCount === 0 && downloadedFallback > 0) {
        setEmailResult({
          ok: true,
          configured: true,
          message: `${downloadedFallback} large file${downloadedFallback > 1 ? 's' : ''} exceeded Gmail's attachment limit, so ${downloadedFallback > 1 ? 'they were' : 'it was'} downloaded directly to your device instead.`,
        });
      } else if (downloadedFallback > 0) {
        setEmailResult({
          ok: true,
          configured: true,
          message: `Sent ${sentCount} file${sentCount > 1 ? 's' : ''} to ${trimmedEmail}, and downloaded ${downloadedFallback} large file${downloadedFallback > 1 ? 's' : ''} directly.`,
        });
      } else {
        setEmailResult({
          ok: true,
          configured: true,
          message: `Sent ${sentCount} personalized PDF assignment${sentCount > 1 ? 's' : ''} to ${trimmedEmail}. (If not in Primary Inbox within 30s, please check Spam or Updates.)`,
        });
      }

      const firstName = trimmedName.split(/\s+/)[0] || trimmedName;
      const newEntry: RecentExplorer = {
        id: `${Date.now()}`,
        initials: getInitials(trimmedName),
        name: firstName,
        course: COURSES[selectedAssignments[0].course].code,
        time: 'Just now',
      };
      setRecentExplorers((prev) => {
        const next = [newEntry, ...prev].slice(0, 8);
        try {
          localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      setStep('thanks');
    } catch (cause) {
      setEmailResult({
        ok: false,
        configured: emailConfigured,
        message: cause instanceof Error ? cause.message : 'Could not send email.',
      });
    } finally {
      setBusy(null);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    void handleSendEmail();
  }

  return (
    <div className="world" data-motion={motion ? 'on' : 'off'}>
      <CursorCrew enabled={motion} names={recentExplorers.map((u) => u.name)} />
      <KingfisherLoader
        visible={busy === 'email'}
        formatLabel="PDF"
        recipientEmail={trimmedEmail}
      />
      <div className="world-glow" aria-hidden="true" />
      <div className="stars" aria-hidden="true" />

      <div className="shell shell-compact">
        <nav className="site-nav">
          <button
            type="button"
            className="brand brand-btn"
            onClick={() => setStep('home')}
          >
            <span className="brand-icon">
              <img src="./spectradesk-icon.svg" alt="SpectraDesk" width={26} height={26} />
            </span>
            <span>
              SpectraDesk<span className="brand-dot">.</span>
            </span>
          </button>
          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => setMotion((value) => !value)}
              aria-label={motion ? 'Pause animations' : 'Play animations'}
              title={motion ? 'Pause animations' : 'Play animations'}
            >
              {motion ? <Pause size={16} /> : <Play size={16} />}
            </button>
          </div>
        </nav>

        <main className="step-main">
          {qrDownload && (
            <section className="panel qr-banner fade-slide-in" aria-live="polite">
              <div className="qr-banner-info">
                {qrDownload.status === 'preparing' && <Loader2 size={18} className="spin" />}
                {qrDownload.status === 'ready' && <CheckCircle2 size={18} />}
                {qrDownload.status === 'error' && <AlertTriangle size={18} />}
                <div>
                  <strong>
                    {qrDownload.status === 'preparing' && `Preparing ${qrDownload.assignmentTitle}…`}
                    {qrDownload.status === 'ready' && `Your PDF is ready: ${qrDownload.filename}`}
                    {qrDownload.status === 'error' && 'QR Download Issue'}
                  </strong>
                  <div className="qr-banner-sub">
                    {qrDownload.status === 'preparing' &&
                      'Generating your personalized PDF soft copy automatically.'}
                    {qrDownload.status === 'ready' &&
                      'If your mobile browser blocked automatic download, tap Download PDF.'}
                    {qrDownload.status === 'error' && qrDownload.error}
                  </div>
                </div>
              </div>
              <div className="qr-banner-actions">
                {qrDownload.status === 'ready' && qrDownload.blobUrl && (
                  <a
                    href={qrDownload.blobUrl}
                    download={qrDownload.filename}
                    className="btn btn-primary"
                  >
                    <Download size={16} /> Download PDF
                  </a>
                )}
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Dismiss QR download banner"
                  onClick={() => {
                    if (qrDownload.blobUrl) URL.revokeObjectURL(qrDownload.blobUrl);
                    setQrDownload(null);
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            </section>
          )}

          {step === 'home' && (
            <section className="step-home fade-slide-in" aria-label="Welcome">
              <div className="home-logo-wrap">
                <img src="./spectradesk-icon.svg" alt="SpectraDesk Logo" width={64} height={64} />
              </div>
              <span className="hero-badge">
                <span className="status-dot" />
                SPECTRADESK · ASSIGNMENT PORTAL
              </span>
              <h1>
                Pick the paper.
                <br />
                <span className="accent">Put your name on it.</span>
              </h1>
              <p className="hero-description home-desc">
                Select your assignments, enter your details, and receive your
                personalized <strong>PDF</strong> directly in your email.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-lg snake-surface"
                data-tone="action"
                onPointerMove={handleSnakePointerMove}
                onClick={() => setStep('select')}
              >
                Choose Assignments <ArrowRight size={18} />
              </button>
            </section>
          )}

          {step === 'select' && (
            <section className="step-container fade-slide-in" aria-label="Choose Assignments">
              <div className="step-top-row">
                <button
                  type="button"
                  className="back-link"
                  onClick={() => setStep('home')}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <span className="step-pill">Step 1 of 3</span>
              </div>

              <div className="section-kicker">CHOOSE COURSE &amp; ASSIGNMENTS</div>
              <h2 className="section-title">Click to add to your list</h2>

              <div className="course-accordion-list">
                {COURSE_ORDER.map((key) => {
                  const info = COURSES[key];
                  const isOpen = openCourses[key];
                  const topics = assignmentsFor(key);
                  const selectedInCourse = topics.filter((t) => selectedIds.includes(t.id)).length;
                  const groups = topics.reduce<Record<string, AssignmentTopic[]>>((acc, item) => {
                    (acc[item.group] ??= []).push(item);
                    return acc;
                  }, {});

                  return (
                    <div
                      key={key}
                      className={`panel course-accordion ${isOpen ? 'open' : ''}`}
                    >
                      <button
                        type="button"
                        className="course-accordion-head snake-surface"
                        data-tone={key === 'RGIS803' ? 'rgis803' : 'rgis804'}
                        onPointerMove={handleSnakePointerMove}
                        onClick={() => toggleCourse(key)}
                        aria-expanded={isOpen}
                      >
                        <div className="course-accordion-left">
                          <span className="course-icon">
                            {key === 'RGIS804' ? <Radio size={20} /> : <Layers3 size={20} />}
                          </span>
                          <div>
                            <span className="course-code">{info.code}</span>
                            <h3>{info.title}</h3>
                            <small>
                              {topics.length} assignments
                              {selectedInCourse > 0 ? ` · ${selectedInCourse} selected` : ''}
                            </small>
                          </div>
                        </div>
                        <ChevronDown
                          size={20}
                          className={`accordion-chevron ${isOpen ? 'rotated' : ''}`}
                        />
                      </button>

                      {isOpen && (
                        <div className="course-accordion-body">
                          {Object.entries(groups).map(([group, items]) => (
                            <div className="topic-group" key={group}>
                              <div className="topic-group-head">
                                <span>{group}</span>
                                <span>{items.length}</span>
                              </div>
                              {items.map((item, index) => {
                                const isSelected = selectedIds.includes(item.id);
                                return (
                                  <button
                                    type="button"
                                    key={item.id}
                                    className={`topic-card snake-surface ${isSelected ? 'topic-card-selected' : ''}`}
                                    data-tone={item.course === 'RGIS803' ? 'rgis803' : 'rgis804'}
                                    onPointerMove={handleSnakePointerMove}
                                    onClick={() => toggleAssignment(item.id)}
                                    aria-pressed={isSelected}
                                  >
                                    <span className="topic-num">
                                      {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <span className="topic-text">
                                      <strong>{item.shortTitle}</strong>
                                      {item.course !== 'RGIS803' && <small>{item.studyArea}</small>}
                                    </span>
                                    <span className={`topic-check ${isSelected ? 'checked' : ''}`}>
                                      {isSelected ? <Check size={16} /> : <Plus size={16} />}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {selectedIds.length > 0 && (
                <div className="proceed-bar fade-slide-in">
                  <span>
                    <strong>{selectedIds.length}</strong> assignment
                    {selectedIds.length > 1 ? 's' : ''} selected
                  </span>
                  <button
                    type="button"
                    className="btn btn-primary snake-surface"
                    data-tone="action"
                    onPointerMove={handleSnakePointerMove}
                    onClick={() => setStep('details')}
                  >
                    Proceed <ArrowRight size={17} />
                  </button>
                </div>
              )}
            </section>
          )}

          {step === 'details' && (
            <section className="step-container fade-slide-in" aria-label="Your Details">
              <div className="step-top-row">
                <button
                  type="button"
                  className="back-link"
                  onClick={() => setStep('select')}
                >
                  <ArrowLeft size={16} /> Back
                </button>
                <span className="step-pill">Step 2 of 3</span>
              </div>

              <div className="panel form-card">
                <div className="section-kicker">YOUR DETAILS</div>
                <h2 className="section-title">Make it yours.</h2>

                <div className="selected-strip-wrap">
                  <div className="selected-basket-head">
                    <span>Assignment PDF files</span>
                    <span>{selectedAssignments.length}</span>
                  </div>
                  {selectedAssignments.length === 0 ? (
                    <p className="empty-basket">
                      No assignments selected.{' '}
                      <button
                        type="button"
                        className="inline-link-btn"
                        onClick={() => setStep('select')}
                      >
                        Go back to choose assignments
                      </button>
                    </p>
                  ) : (
                    <div className="selected-hscroll" role="list">
                      {selectedAssignments.map((item) => (
                        <div
                          key={item.id}
                          className="selected-hchip snake-surface"
                          data-tone="action"
                          role="listitem"
                          onPointerMove={handleSnakePointerMove}
                        >
                          <div className="selected-hchip-text">
                            <span className="selected-item-code">{COURSES[item.course].code}</span>
                            <span className="selected-item-title">{item.shortTitle}</span>
                          </div>
                          <button
                            type="button"
                            className="remove-chip-btn"
                            aria-label={`Remove ${item.shortTitle}`}
                            onClick={() => removeAssignment(item.id)}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <PageStylePreview
                  assignments={selectedAssignments}
                  activeIndex={previewIndex}
                  onChangeIndex={setPreviewIndex}
                  styleByAssignment={styleByAssignment}
                  onRefreshStyle={refreshStyleForAssignment}
                  onPointerMove={handleSnakePointerMove}
                />

                <form onSubmit={onSubmit} className="form-fields">
                  <div className="field">
                    <span>
                      Degree programme <small>(2nd Year, IIIrd Sem)</small>
                    </span>
                    <div className="segmented" role="group" aria-label="Degree programme">
                      {DEGREE_OPTIONS.map((opt) => {
                        const active = degreeKey === opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={`seg-btn snake-surface ${active ? 'active' : ''}`}
                            aria-pressed={active}
                            onPointerMove={handleSnakePointerMove}
                            onClick={() => {
                              setDegreeKey(opt.key);
                              setDegree(opt.fullLabel);
                              clearOutputs();
                            }}
                          >
                            <GraduationCap size={14} /> {opt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <small className="field-note">{effectiveDegree || 'Enter Ph.D. programme / course name below'}</small>
                  </div>

                  {degreeKey === 'Ph.D.' && (
                    <label className="field">
                      <span>Ph.D. Course / Programme Name</span>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        placeholder="e.g. M.Tech. Remote Sensing and GIS (2nd Year, IIIrd Sem)"
                        value={phdCourseName}
                        onChange={(event) => {
                          setPhdCourseName(event.target.value);
                          clearOutputs();
                        }}
                      />
                    </label>
                  )}

                  <label className="field">
                    <span>Full name</span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="name"
                      placeholder="Name as it should appear on the cover"
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        clearOutputs();
                      }}
                    />
                  </label>

                  <label className="field">
                    <span>PID number</span>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      autoCapitalize="characters"
                      placeholder="e.g. 25MSRSGIS001"
                      value={pid}
                      onChange={(event) => {
                        setPid(event.target.value.toUpperCase());
                        clearOutputs();
                      }}
                    />
                  </label>

                  <label className="field">
                    <span>
                      Assignment date <small>(optional)</small>
                    </span>
                    <input
                      type="date"
                      value={date}
                      onChange={(event) => {
                        setDate(event.target.value);
                        clearOutputs();
                      }}
                    />
                    <small className="field-note">Printed as: {displayDate}</small>
                  </label>

                  <label className="field">
                    <span>Email ID</span>
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="you@example.com"
                      value={recipientEmail}
                      onChange={(event) => {
                        setRecipientEmail(event.target.value);
                        setEmailResult(null);
                      }}
                    />
                  </label>

                  <label className="consent">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => setConsent(event.target.checked)}
                    />
                    <span>
                      These details are mine, or I have permission to use them. I
                      understand the portal keeps no copy.
                    </span>
                  </label>

                  {error && (
                    <div className="alert fade-slide-in" role="alert">
                      <AlertTriangle size={16} /> {error}
                    </div>
                  )}

                  {emailResult && !emailResult.ok && (
                    <div className="email-status fade-slide-in err" role="status">
                      <AlertTriangle size={15} /> {emailResult.message}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary btn-block snake-surface"
                    data-tone="action"
                    onPointerMove={handleSnakePointerMove}
                    disabled={!ready || busy !== null}
                  >
                    {busy === 'email' ? (
                      <>
                        <Loader2 size={17} className="spin" /> Sending PDF to your email…
                      </>
                    ) : (
                      <>
                        <Send size={17} /> Send PDF to Email
                      </>
                    )}
                  </button>
                </form>

                <p className="privacy">
                  <ShieldCheck size={15} /> Nothing is stored. Your personalized PDF is
                  assembled in your browser and sent directly to your email.
                </p>
              </div>
            </section>
          )}

          {step === 'thanks' && (
            <section className="step-container step-thanks fade-slide-in" aria-label="Thank You">
              <div className="panel thanks-hero">
                <div className="thanks-icon">
                  <CheckCircle2 size={32} />
                </div>
                <h2>Thank you!</h2>
                {emailResult?.message && (
                  <p className="thanks-status">{emailResult.message}</p>
                )}
                <h3 className="thanks-subtitle">
                  Curious minds. <span className="accent">Your next portal awaits.</span>
                </h3>
              </div>

              <div className="portal-grid">
                <article
                  className="panel portal-card snake-surface"
                  data-tone="portal"
                  onPointerMove={handleSnakePointerMove}
                >
                  <div className="portal-top">
                    <img className="project-logo" src="./seva-gis-logo.png" alt="Seva GIS logo" />
                    <span className="tag">EARTH OBSERVATION</span>
                  </div>
                  <h3>Seva GIS</h3>
                  <p>
                    Explore a geospatial portal for your area of interest, with satellite
                    observations, vegetation, terrain, soil, and weather tools.
                  </p>
                  <div className="portal-actions">
                    <a
                      className="btn btn-primary"
                      href="https://sevagis.dpdns.org/"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Try Seva GIS <ArrowUpRight size={16} />
                    </a>
                  </div>
                </article>

                <article
                  className="panel portal-card snake-surface"
                  data-tone="portal"
                  onPointerMove={handleSnakePointerMove}
                >
                  <div className="portal-top">
                    <img
                      className="project-logo"
                      src="./stepguide-studio-logo.svg"
                      alt="StepGuide Studio logo"
                    />
                    <span className="tag">CAPTURE → CREATE</span>
                  </div>
                  <h3>StepGuide Studio</h3>
                  <p>
                    Turn your desktop workflow into a step-by-step guide. Record,
                    annotate, and export clean documentation effortlessly.
                  </p>
                  <div className="portal-actions">
                    <a
                      className="btn btn-ghost"
                      href="https://github.com/virahitvin8/StepGuide-Studio"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Try StepGuide Studio <ArrowUpRight size={16} />
                    </a>
                  </div>
                </article>
              </div>

              <div className="thanks-again">
                <button
                  type="button"
                  className="btn btn-primary snake-surface"
                  data-tone="action"
                  onPointerMove={handleSnakePointerMove}
                  onClick={() => {
                    setSelectedIds([]);
                    setStyleByAssignment({});
                    setPreviewIndex(0);
                    setEmailResult(null);
                    setError('');
                    setStep('home');
                  }}
                >
                  Send Another Assignment
                </button>
              </div>
            </section>
          )}
        </main>

        <footer className="site-footer">
          <p className="footer-note">
            SpectraDesk · Built for M.Sc. &amp; M.Tech. Remote Sensing &amp; GIS students.
          </p>
          <a
            className="footer-github-link"
            href="https://github.com/virahitvin8/SpectraDesk"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="SpectraDesk on GitHub"
          >
            <Github size={16} />
            <span>GitHub</span>
          </a>
        </footer>
      </div>
    </div>
  );
}
