import { useEffect, useState, type FormEvent } from 'react';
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
  Orbit,
  Pause,
  Play,
  Radio,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import {
  COURSE_ORDER,
  COURSES,
  assignmentsFor,
  formatDate,
  type AssignmentTopic,
  type CourseKey,
} from './catalog';
import { generatePersonalizedPdf } from './pdfGenerator';
import { generatePersonalizedDocx } from './docxGenerator';
import { ExplorerScene } from './components/ExplorerScene';
import { FrontPagePreview } from './components/FrontPagePreview';
import { CommunityPortals } from './components/CommunityPortals';

type BusyKind = 'pdf' | 'docx' | null;
type DoneKind = 'pdf' | 'docx';

interface GeneratedFile {
  kind: DoneKind;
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

export default function App() {
  const [course, setCourse] = useState<CourseKey>('RGIS803');
  const [topicId, setTopicId] = useState<string>(assignmentsFor('RGIS803')[0].id);
  const [name, setName] = useState('');
  const [pid, setPid] = useState('');
  const [date, setDate] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<BusyKind>(null);
  const [error, setError] = useState('');
  const [generated, setGenerated] = useState<GeneratedFile | null>(null);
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
    if (!motion) {
      document.querySelectorAll<HTMLElement>('.reveal').forEach((el) => el.classList.add('revealed'));
      return;
    }
    const elements = Array.from(document.querySelectorAll<HTMLElement>('.reveal'));
    if (!('IntersectionObserver' in window)) {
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
      { threshold: 0.08 },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [motion]);

  function chooseCourse(next: CourseKey) {
    setCourse(next);
    setTopicId(assignmentsFor(next)[0].id);
    setGenerated(null);
    setError('');
  }

  function chooseTopic(id: string) {
    setTopicId(id);
    setGenerated(null);
    setError('');
  }

  async function handleDownload(kind: DoneKind) {
    if (!selected || !ready) return;
    setBusy(kind);
    setError('');
    setGenerated(null);

    try {
      const details = { name: trimmedName, pid: trimmedPid, date: displayDate };
      const blob =
        kind === 'pdf'
          ? await generatePersonalizedPdf(selected, details)
          : await generatePersonalizedDocx(selected, details);

      const filename = `SHUATS-${selected.course}-${fileStem(trimmedName)}.${kind}`;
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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    void handleDownload('pdf');
  }

  return (
    <div className="world" data-motion={motion ? 'on' : 'off'}>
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
            <a className="nav-link nav-github" href={GITHUB_PROFILE} target="_blank" rel="noopener noreferrer">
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
            <div className="hero-copy reveal">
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
                Choose an RGIS 803 or RGIS 804 assignment, type your name, PID and
                date, and download a ready-to-submit <strong>PDF</strong> or{' '}
                <strong>Word</strong> file with your own front page and the original
                body untouched.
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
                  <ScanLine size={16} /> Course title auto-fills
                </span>
                <span>
                  <ShieldCheck size={16} /> Generated in your browser
                </span>
              </div>
            </div>
            <ExplorerScene />
          </section>

          <div className="quest-strip reveal">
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
              <span>DOWNLOAD YOUR COPY</span>
            </div>
          </div>

          <section className="workspace" id="build">
            <div className="picker reveal">
              <div className="section-kicker">01 / CHOOSE THE COURSE</div>
              <h2 className="section-title">Two worlds. Ten missions.</h2>

              <div className="course-grid">
                {COURSE_ORDER.map((key) => {
                  const info = COURSES[key];
                  const active = course === key;
                  return (
                    <button
                      type="button"
                      key={key}
                      className={`course-card ${active ? 'selected' : ''}`}
                      onClick={() => chooseCourse(key)}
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
                          className={`topic-card ${active ? 'selected' : ''}`}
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
              <div className="panel form-card reveal">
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
                        setGenerated(null);
                        setError('');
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
                        setGenerated(null);
                        setError('');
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
                        setGenerated(null);
                        setError('');
                      }}
                    />
                    <small className="field-note">
                      Printed as: {displayDate}
                    </small>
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
                    <div className="alert" role="alert">
                      <AlertTriangle size={16} /> {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={!ready || busy !== null}
                  >
                    {busy === 'pdf' ? (
                      <>
                        <Loader2 size={17} className="spin" /> Building your PDF…
                      </>
                    ) : (
                      <>
                        <Download size={17} /> Download PDF
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="btn btn-ghost btn-block"
                    disabled={!ready || busy !== null}
                    onClick={() => handleDownload('docx')}
                  >
                    {busy === 'docx' ? (
                      <>
                        <Loader2 size={17} className="spin" /> Building your Word file…
                      </>
                    ) : (
                      <>
                        <FileType2 size={17} /> Download Word (.docx)
                      </>
                    )}
                  </button>

                  {!ready && (
                    <p className="ready-hint">
                      <ArrowUpRight size={14} /> Add your name, PID and tick the
                      confirmation to unlock both downloads.
                    </p>
                  )}
                </form>

                {generated && (
                  <div className="success" role="status">
                    <p>
                      <CheckCircle2 size={17} /> Your {generated.kind === 'pdf' ? 'PDF' : 'Word file'} is
                      ready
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
                  <ShieldCheck size={15} /> Nothing is uploaded. The front page is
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
                student={{ name: trimmedName, pid: trimmedPid, date: displayDate }}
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
            <p>Built for the SHUATS M.Sc. Remote Sensing &amp; GIS batch. Keep exploring.</p>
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
