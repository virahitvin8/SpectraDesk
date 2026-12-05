import { useEffect, useState, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileType2,
  Github,
  GraduationCap,
  Layers3,
  Loader2,
  Mail,
  Orbit,
  Pause,
  Play,
  Plus,
  Radio,
  ScanLine,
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
} from './catalog';
import { generatePersonalizedPdf } from './pdfGenerator';
import { generatePersonalizedDocx } from './docxGenerator';
import {
  isEmailDeliveryConfigured,
  sendAssignmentEmail,
  type EmailDeliveryResult,
} from './emailClient';
import { ExplorerScene } from './components/ExplorerScene';
import { FrontPagePreview } from './components/FrontPagePreview';
import { CommunityPortals } from './components/CommunityPortals';

type FormatKind = 'pdf' | 'docx';
type BusyKind = FormatKind | 'email' | null;

interface GeneratedFile {
  kind: FormatKind;
  url: string;
  size: number;
  filename: string;
}

const GITHUB_PROFILE = 'https://github.com/virahitvin8';

function fileStem(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'Student';
}

function prettySize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function handleCardPointerMove(event: PointerEvent<HTMLButtonElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 100;
  const y = ((event.clientY - rect.top) / rect.height) * 100;
  event.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}%`);
  event.currentTarget.style.setProperty('--my', `${y.toFixed(1)}%`);
}

function staggerStyle(index: number): CSSProperties {
  return { '--stagger': index } as CSSProperties;
}

export default function App() {
  const [course, setCourse] = useState<CourseKey>('RGIS803');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewId, setPreviewId] = useState<string>(assignmentsFor('RGIS803')[0].id);
  const [degree, setDegree] = useState<string>(DEFAULT_DEGREE);
  const [format, setFormat] = useState<FormatKind>('pdf');
  const [name, setName] = useState('');
  const [pid, setPid] = useState('');
  const [date, setDate] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<BusyKind>(null);
  const [error, setError] = useState('');
  const [generatedList, setGeneratedList] = useState<GeneratedFile[]>([]);
  const [emailResult, setEmailResult] = useState<EmailDeliveryResult | null>(null);
  const [motion, setMotion] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const courseInfo = COURSES[course];
  const courseTopics = assignmentsFor(course);
  const availableTopics = courseTopics.filter((t) => !selectedIds.includes(t.id));
  const selectedAssignments = selectedIds
    .map((id) => ASSIGNMENTS.find((a) => a.id === id))
    .filter((a): a is AssignmentTopic => Boolean(a));

  const previewAssignment: AssignmentTopic =
    ASSIGNMENTS.find((t) => t.id === previewId) ??
    selectedAssignments[0] ??
    courseTopics[0];
  const previewCourseInfo = COURSES[previewAssignment.course];

  const displayDate = formatDate(date, previewAssignment.date);
  const trimmedName = name.trim();
  const trimmedPid = pid.trim();
  const trimmedEmail = recipientEmail.trim();
  const ready =
    trimmedName.length >= 2 &&
    trimmedPid.length >= 2 &&
    consent &&
    selectedAssignments.length > 0;
  const emailConfigured = isEmailDeliveryConfigured();

  const groups = availableTopics.reduce<Record<string, AssignmentTopic[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  // Revoke object URLs when they are replaced or the page unloads.
  useEffect(() => {
    if (generatedList.length === 0) return;
    const urls = generatedList.map((g) => g.url);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [generatedList]);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (!motion || !('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('revealed'));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
    );
    elements.forEach((el) => {
      if (!el.classList.contains('revealed')) {
        observer.observe(el);
      }
    });
    return () => observer.disconnect();
  }, [motion, course]);

  function clearOutputs() {
    setGeneratedList([]);
    setEmailResult(null);
    setError('');
  }

  function chooseCourse(next: CourseKey) {
    setCourse(next);
    const firstAvailable = assignmentsFor(next).find((t) => !selectedIds.includes(t.id));
    if (firstAvailable && selectedIds.length === 0) {
      setPreviewId(firstAvailable.id);
    }
    clearOutputs();
  }

  function addAssignment(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setPreviewId(id);
    clearOutputs();
  }

  function removeAssignment(id: string) {
    setSelectedIds((prev) => {
      const next = prev.filter((item) => item !== id);
      if (previewId === id) {
        setPreviewId(next[0] ?? assignmentsFor(course)[0].id);
      }
      return next;
    });
    clearOutputs();
  }

  async function buildAssignmentBlob(
    item: AssignmentTopic,
    kind: FormatKind,
  ): Promise<{ blob: Blob; filename: string }> {
    const itemDate = formatDate(date, item.date);
    const details = {
      name: trimmedName,
      pid: trimmedPid,
      date: itemDate,
      degree,
    };
    const blob =
      kind === 'pdf'
        ? await generatePersonalizedPdf(item, details)
        : await generatePersonalizedDocx(item, details);
    const shortSlug = item.id.replace(/[^a-zA-Z0-9]+/g, '-');
    const filename = `SHUATS-${item.course}-${shortSlug}-${fileStem(trimmedName)}.${kind}`;
    return { blob, filename };
  }

  async function handleDownload(kind: FormatKind = format) {
    if (!ready) return;
    setBusy(kind);
    setError('');
    setGeneratedList([]);

    try {
      const created: GeneratedFile[] = [];
      for (const item of selectedAssignments) {
        const { blob, filename } = await buildAssignmentBlob(item, kind);
        const url = URL.createObjectURL(blob);
        created.push({ kind, url, size: blob.size, filename });

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
      setGeneratedList(created);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not prepare the file.');
    } finally {
      setBusy(null);
    }
  }

  async function handleSendEmail() {
    if (!ready) return;
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setEmailResult({
        ok: false,
        configured: emailConfigured,
        message: 'Please enter a valid email address to receive your assignments.',
      });
      return;
    }
    setBusy('email');
    setError('');
    setEmailResult(null);

    try {
      let sentCount = 0;
      for (const item of selectedAssignments) {
        const { blob, filename } = await buildAssignmentBlob(item, format);
        const itemCourse = COURSES[item.course];
        const result = await sendAssignmentEmail({
          studentName: trimmedName,
          pid: trimmedPid,
          degree,
          course: itemCourse.fullLabel,
          assignment: item.title,
          attachmentType: format === 'pdf' ? 'PDF' : 'DOCX',
          fileName: filename,
          blob,
          recipientEmail: trimmedEmail,
        });
        if (!result.ok) {
          setEmailResult(result);
          return;
        }
        sentCount += 1;
      }
      setEmailResult({
        ok: true,
        configured: true,
        message: `Sent ${sentCount} personalized ${format.toUpperCase()} assignment${sentCount > 1 ? 's' : ''} to ${trimmedEmail}.`,
      });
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
    void handleDownload(format);
  }

  return (
    <div className="world" data-motion={motion ? 'on' : 'off'}>
      <div className="scroll-progress" aria-hidden="true" />
      <div className="world-glow" aria-hidden="true" />
      <div className="stars" aria-hidden="true" />

      <div className="shell">
        <nav className="site-nav">
          <a className="brand" href="#top">
            <span className="brand-icon">
              <Orbit size={22} />
            </span>
            <span>
              SpectraDesk<span className="brand-dot">.</span>
            </span>
          </a>
          <div className="nav-actions">
            <a className="nav-link" href="#build">
              Build
            </a>
            <a className="nav-link" href="#portals">
              Portals
            </a>
            <a
              className="nav-link nav-github"
              href={GITHUB_PROFILE}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Github size={15} /> GitHub
            </a>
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

        <main>
          <section className="hero" id="top">
            <div className="hero-copy reveal" style={staggerStyle(0)}>
              <span className="hero-badge">
                <span className="status-dot" />
                SHUATS · CENTRE FOR GEOSPATIAL TECHNOLOGIES
              </span>
              <h1>
                Pick the paper.
                <br />
                <span className="accent">Put your name on it.</span>
              </h1>
              <p className="hero-description">
                Choose an RGIS 803 or RGIS 804 assignment, select your degree, enter
                your name, PID and date, and download or email a ready-to-submit{' '}
                <strong>PDF</strong> or <strong>Word (.docx)</strong> file with your
                own front page and the original body untouched.
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#build">
                  Start your download <ArrowDown size={17} />
                </a>
                <a className="btn btn-ghost" href="#portals">
                  Discover portals
                </a>
              </div>
              <div className="hero-pills">
                <span>
                  <GraduationCap size={16} /> 10 assignments ready
                </span>
                <span>
                  <ScanLine size={16} /> M.Sc. &amp; M.Tech. supported
                </span>
                <span>
                  <ShieldCheck size={16} /> Generated in your browser
                </span>
              </div>
            </div>
            <ExplorerScene />
          </section>

          <div className="quest-strip reveal" style={staggerStyle(1)}>
            <div>
              <span className="quest-number">01</span>
              <span>PICK YOUR COURSE</span>
            </div>
            <span className="quest-line" />
            <div>
              <span className="quest-number">02</span>
              <span>PICK YOUR ASSIGNMENT</span>
            </div>
            <span className="quest-line" />
            <div>
              <span className="quest-number">03</span>
              <span>DOWNLOAD OR EMAIL</span>
            </div>
          </div>

          <section className="workspace" id="build">
            <div className="picker reveal" style={staggerStyle(0)}>
              <div className="section-kicker">01 / CHOOSE THE COURSE</div>
              <h2 className="section-title">Two worlds. Ten missions.</h2>

              <div className="course-grid">
                {COURSE_ORDER.map((key, idx) => {
                  const info = COURSES[key];
                  const active = course === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      className={`course-card reveal ${active ? 'selected' : ''}`}
                      style={staggerStyle(idx)}
                      onClick={() => chooseCourse(key)}
                      onPointerMove={handleCardPointerMove}
                      aria-pressed={active}
                    >
                      <div className="course-card-top">
                        <span className="course-icon">
                          {key === 'RGIS804' ? <Radio size={22} /> : <Layers3 size={22} />}
                        </span>
                        <span className={`tag ${active ? 'tag-live' : ''}`}>
                          {active ? 'SELECTED' : 'SELECT'}
                        </span>
                      </div>
                      <span className="course-code">{info.code}</span>
                      <h3>{info.title}</h3>
                      <p>{assignmentsFor(key).length} assignments available</p>
                    </button>
                  );
                })}
              </div>

              <div className="section-kicker topic-kicker">02 / CHOOSE ASSIGNMENTS</div>
              <h2 className="section-title">Click to add to your list</h2>

              {Object.keys(groups).length === 0 ? (
                <div className="panel" style={{ padding: '18px', marginTop: '14px' }}>
                  <p className="empty-basket">
                    All assignments in <strong>{courseInfo.code}</strong> are in your
                    Selected Assignments list. Click <strong>×</strong> on any item in
                    Selected Assignments to move it back here.
                  </p>
                </div>
              ) : (
                <div className="topic-groups">
                  {Object.entries(groups).map(([group, items]) => (
                    <div className="topic-group" key={group}>
                      <div className="topic-group-head">
                        <span>{group}</span>
                        <span>{items.length}</span>
                      </div>
                      {items.map((item, index) => (
                        <button
                          type="button"
                          key={item.id}
                          className="topic-card reveal revealed"
                          style={staggerStyle(index)}
                          onClick={() => addAssignment(item.id)}
                        >
                          <span className="topic-num">{String(index + 1).padStart(2, '0')}</span>
                          <span className="topic-text">
                            <strong>{item.shortTitle}</strong>
                            <small>{item.studyArea}</small>
                          </span>
                          <Plus size={18} className="topic-arrow" />
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <aside className="personalize">
              <div className="panel form-card reveal" style={staggerStyle(1)}>
                <div className="section-kicker">03 / YOUR DETAILS</div>
                <h2 className="section-title">Make it yours.</h2>

                <div className="auto-course">
                  <span className="tag tag-live">ACTIVE SUBJECT</span>
                  <p>{courseInfo.fullLabel}</p>
                  <small>Switch subjects on the left to add from both RGIS 803 &amp; 804.</small>
                </div>

                <div className="selected-basket">
                  <div className="selected-basket-head">
                    <span>Selected Assignments</span>
                    <span>{selectedAssignments.length}</span>
                  </div>
                  {selectedAssignments.length === 0 ? (
                    <p className="empty-basket">
                      No assignments selected yet. Click any assignment on the left to add it here.
                    </p>
                  ) : (
                    <div className="selected-list">
                      {selectedAssignments.map((item) => {
                        const isPreviewing = previewAssignment.id === item.id;
                        return (
                          <div
                            key={item.id}
                            className={`selected-item ${isPreviewing ? 'previewing' : ''}`}
                          >
                            <button
                              type="button"
                              className="selected-item-btn"
                              onClick={() => setPreviewId(item.id)}
                              title="Click to preview front page"
                            >
                              <span className="selected-item-code">{COURSES[item.course].code}</span>
                              <span className="selected-item-title">{item.shortTitle}</span>
                            </button>
                            <button
                              type="button"
                              className="remove-chip-btn"
                              aria-label={`Remove ${item.shortTitle}`}
                              title="Cancel and return to Choose Assignments"
                              onClick={() => removeAssignment(item.id)}
                            >
                              <X size={15} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <form onSubmit={onSubmit} className="form-fields">
                  <div className="field">
                    <span>Degree programme</span>
                    <div className="segmented" role="group" aria-label="Degree programme">
                      {DEGREE_OPTIONS.map((opt) => {
                        const active = degree === opt.fullLabel;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            className={`seg-btn ${active ? 'active' : ''}`}
                            aria-pressed={active}
                            onClick={() => {
                              setDegree(opt.fullLabel);
                              clearOutputs();
                            }}
                          >
                            <GraduationCap size={14} /> {opt.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                    <small className="field-note">{degree}</small>
                  </div>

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
                      placeholder="e.g. 25MSRSGIS001"
                      value={pid}
                      onChange={(event) => {
                        setPid(event.target.value);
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

                  <div className="field">
                    <span>Output format</span>
                    <div className="segmented" role="group" aria-label="Output format">
                      <button
                        type="button"
                        className={`seg-btn ${format === 'pdf' ? 'active' : ''}`}
                        aria-pressed={format === 'pdf'}
                        onClick={() => {
                          setFormat('pdf');
                          clearOutputs();
                        }}
                      >
                        <Download size={14} /> PDF (.pdf)
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${format === 'docx' ? 'active' : ''}`}
                        aria-pressed={format === 'docx'}
                        onClick={() => {
                          setFormat('docx');
                          clearOutputs();
                        }}
                      >
                        <FileType2 size={14} /> Word (.docx)
                      </button>
                    </div>
                  </div>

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

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={!ready || busy !== null}
                  >
                    {busy === 'pdf' || busy === 'docx' ? (
                      <>
                        <Loader2 size={17} className="spin" /> Building your{' '}
                        {format === 'pdf' ? 'PDF' : 'Word file'}…
                      </>
                    ) : format === 'pdf' ? (
                      <>
                        <Download size={17} /> Download PDF
                      </>
                    ) : (
                      <>
                        <FileType2 size={17} /> Download Word (.docx)
                      </>
                    )}
                  </button>

                  <div className="email-box">
                    <div className="email-box-head">
                      <span>
                        <Mail size={14} /> Direct Email Delivery
                      </span>
                      <span className="tag tag-live">AUTO GMAIL</span>
                    </div>
                    <div className="email-row">
                      <input
                        type="email"
                        placeholder="Enter your email address"
                        aria-label="Enter your email address"
                        value={recipientEmail}
                        onChange={(event) => {
                          setRecipientEmail(event.target.value);
                          setEmailResult(null);
                        }}
                      />
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={!ready || busy !== null}
                        onClick={() => void handleSendEmail()}
                      >
                        {busy === 'email' ? (
                          <>
                            <Loader2 size={15} className="spin" /> Sending…
                          </>
                        ) : (
                          <>
                            <Send size={15} /> Email {format.toUpperCase()}
                          </>
                        )}
                      </button>
                    </div>
                    {emailResult && (
                      <p
                        className={`email-status fade-slide-in ${emailResult.ok ? 'ok' : 'err'}`}
                        role="status"
                      >
                        {emailResult.message}
                      </p>
                    )}
                  </div>

                  {!ready && (
                    <p className="ready-hint">
                      <ArrowUpRight size={14} /> Select at least 1 assignment, add your
                      name, PID and tick the confirmation to unlock download and email.
                    </p>
                  )}
                </form>

                {generatedList.length > 0 && (
                  <div className="success fade-slide-in" role="status">
                    <p>
                      <CheckCircle2 size={17} /> {generatedList.length}{' '}
                      {generatedList[0].kind === 'pdf' ? 'PDF' : 'Word'}{' '}
                      {generatedList.length > 1 ? 'files are' : 'file is'} ready
                    </p>
                    {generatedList.map((g) => (
                      <a
                        key={g.filename}
                        className="mini-link"
                        href={g.url}
                        download={g.filename}
                      >
                        Save {g.filename} · {prettySize(g.size)}
                      </a>
                    ))}
                    <small>
                      Your downloads should start automatically. Use the links above if
                      your browser blocked multiple downloads.
                    </small>
                  </div>
                )}

                <p className="privacy">
                  <ShieldCheck size={15} /> Nothing is stored. The front page is
                  assembled inside your browser and the original assignment body is
                  copied without changes.
                </p>

                <p className="manual-note">
                  <ArrowRight size={14} /> Large manuals (RGIS 804) can take a few
                  seconds to prepare because the whole file is processed locally.
                </p>
              </div>

              <FrontPagePreview
                assignment={previewAssignment}
                course={previewCourseInfo}
                student={{ name: trimmedName, pid: trimmedPid, date: displayDate, degree }}
              />
            </aside>
          </section>

          <CommunityPortals />
        </main>

        <footer className="site-footer">
          <div>
            <a className="brand footer-brand" href="#top">
              <span className="brand-icon">
                <Orbit size={18} />
              </span>
              <span>SpectraDesk.</span>
            </a>
            <p>
              Built for the SHUATS Remote Sensing &amp; GIS batch (M.Sc. &amp; M.Tech.).
              Keep exploring.
            </p>
          </div>
          <div className="footer-links">
            <a href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">
              <Github size={14} /> GitHub
            </a>
            <a href="#build">Build a copy</a>
            <a href="#portals">Portals</a>
            <span className="footer-tag">RGIS 803 · RGIS 804</span>
          </div>
          <p className="footer-note">
            SpectraDesk adds only the standard front page. Assignment content remains
            the work of its authors. Logos and linked projects belong to their owners.
          </p>
        </footer>
      </div>
    </div>
  );
}
