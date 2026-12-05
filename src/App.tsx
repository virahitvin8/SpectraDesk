import { useEffect, useState, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  FileType2,
  Github,
  GraduationCap,
  Layers3,
  Loader2,
  Mail,
  Orbit,
  Pause,
  Play,
  Radio,
  ScanLine,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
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
  const [topicId, setTopicId] = useState<string>(assignmentsFor('RGIS803')[0].id);
  const [degree, setDegree] = useState<string>(DEFAULT_DEGREE);
  const [format, setFormat] = useState<FormatKind>('pdf');
  const [name, setName] = useState('');
  const [pid, setPid] = useState('');
  const [date, setDate] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<BusyKind>(null);
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState<GeneratedFile | null>(null);
  const [emailResult, setEmailResult] = useState<EmailDeliveryResult | null>(null);
  const [motion, setMotion] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const courseInfo = COURSES[course];
  const courseTopics = assignmentsFor(course);
  const selected: AssignmentTopic =
    courseTopics.find((t) => t.id === topicId) ?? courseTopics[0];

  const displayDate = formatDate(date, selected.date);
  const trimmedName = name.trim();
  const trimmedPid = pid.trim();
  const ready = trimmedName.length >= 2 && trimmedPid.length >= 2 && consent;
  const emailConfigured = isEmailDeliveryConfigured();

  const groups = courseTopics.reduce<Record<string, AssignmentTopic[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

  // Revoke object URLs when they are replaced or the page unloads.
  useEffect(() => {
    if (!generated) return;
    const url = generated.url;
    return () => URL.revokeObjectURL(url);
  }, [generated]);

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
    setGenerated(null);
    setEmailResult(null);
    setError('');
  }

  function chooseCourse(next: CourseKey) {
    setCourse(next);
    setTopicId(assignmentsFor(next)[0].id);
    clearOutputs();
  }

  function chooseTopic(id: string) {
    setTopicId(id);
    clearOutputs();
  }

  async function buildSelectedBlob(kind: FormatKind): Promise<{ blob: Blob; filename: string }> {
    const details = {
      name: trimmedName,
      pid: trimmedPid,
      date: displayDate,
      degree,
    };
    const blob =
      kind === 'pdf'
        ? await generatePersonalizedPdf(selected, details)
        : await generatePersonalizedDocx(selected, details);
    const filename = `SHUATS-${selected.course}-${fileStem(trimmedName)}.${kind}`;
    return { blob, filename };
  }

  async function handleDownload(kind: FormatKind = format) {
    if (!selected || !ready) return;
    setBusy(kind);
    setError('');
    setGenerated(null);

    try {
      const { blob, filename } = await buildSelectedBlob(kind);
      const url = URL.createObjectURL(blob);
      setGenerated({ kind, url, size: blob.size, filename });

      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not prepare the file.');
    } finally {
      setBusy(null);
    }
  }

  async function handleSendEmail() {
    if (!selected || !ready) return;
    setBusy('email');
    setError('');
    setEmailResult(null);

    try {
      const { blob, filename } = await buildSelectedBlob(format);
      const result = await sendAssignmentEmail({
        studentName: trimmedName,
        pid: trimmedPid,
        degree,
        course: courseInfo.fullLabel,
        assignment: selected.title,
        attachmentType: format === 'pdf' ? 'PDF' : 'DOCX',
        fileName: filename,
        blob,
        recipientEmail: recipientEmail.trim() || undefined,
      });
      setEmailResult(result);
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

              <div className="section-kicker topic-kicker">02 / CHOOSE THE ASSIGNMENT</div>
              <h2 className="section-title">What are you submitting?</h2>

              <div className="topic-groups">
                {Object.entries(groups).map(([group, items]) => (
                  <div className="topic-group" key={group}>
                    <div className="topic-group-head">
                      <span>{group}</span>
                      <span>{items.length}</span>
                    </div>
                    {items.map((item, index) => {
                      const active = selected.id === item.id;
                      return (
                        <button
                          type="button"
                          key={item.id}
                          className={`topic-card reveal ${active ? 'selected' : ''}`}
                          style={staggerStyle(index)}
                          onClick={() => chooseTopic(item.id)}
                          aria-pressed={active}
                        >
                          <span className="topic-num">{String(index + 1).padStart(2, '0')}</span>
                          <span className="topic-text">
                            <strong>{item.shortTitle}</strong>
                            <small>{item.studyArea}</small>
                          </span>
                          <ChevronRight size={18} className="topic-arrow" />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <aside className="personalize">
              <div className="panel form-card reveal" style={staggerStyle(1)}>
                <div className="section-kicker">03 / YOUR DETAILS</div>
                <h2 className="section-title">Make it yours.</h2>

                <div className="auto-course">
                  <span className="tag tag-live">AUTO COURSE</span>
                  <p>{courseInfo.fullLabel}</p>
                  <small>Course code and title are taken from your selection.</small>
                </div>

                <div className="picked-assignment">
                  <FileText size={20} />
                  <div>
                    <span>SELECTED ASSIGNMENT</span>
                    <p>{selected.shortTitle}</p>
                  </div>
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
                        <Mail size={14} /> Email delivery
                      </span>
                      <span className={`tag ${emailConfigured ? 'tag-live' : ''}`}>
                        {emailConfigured ? 'GMAIL READY' : 'SETUP NEEDED'}
                      </span>
                    </div>
                    <div className="email-row">
                      <input
                        type="email"
                        placeholder="Recipient email (optional)"
                        aria-label="Recipient email (optional)"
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
                            <Send size={15} /> Send {format.toUpperCase()}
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
                        {emailResult.setupInstructions ? (
                          <>
                            <br />
                            <small>{emailResult.setupInstructions}</small>
                          </>
                        ) : null}
                      </p>
                    )}
                  </div>

                  {!ready && (
                    <p className="ready-hint">
                      <ArrowUpRight size={14} /> Add your name, PID and tick the
                      confirmation to unlock download and email.
                    </p>
                  )}
                </form>

                {generated && (
                  <div className="success fade-slide-in" role="status">
                    <p>
                      <CheckCircle2 size={17} /> Your{' '}
                      {generated.kind === 'pdf' ? 'PDF' : 'Word file'} is ready
                    </p>
                    <a className="mini-link" href={generated.url} download={generated.filename}>
                      Save {generated.filename} · {prettySize(generated.size)}
                    </a>
                    <small>
                      The download should have started automatically. If your browser
                      blocked it, use the link above.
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
                assignment={selected}
                course={courseInfo}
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
