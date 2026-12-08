import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUpRight,
  CheckCircle2,
  Download,
  Github,
  GraduationCap,
  Layers3,
  Loader2,
  Pause,
  Play,
  Plus,
  Radio,
  ScanLine,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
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
import {
  getEmailWebhookUrl,
  isEmailDeliveryConfigured,
  sendAssignmentEmail,
  type EmailDeliveryResult,
} from './emailClient';
import { CommunityPortals } from './components/CommunityPortals';
import { CursorCrew } from './components/CursorCrew';
import { UniverseLoader } from './components/UniverseLoader';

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
const GITHUB_PROFILE = 'https://github.com/virahitvin8';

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
  const [degree, setDegree] = useState<string>(DEFAULT_DEGREE);
  const [name, setName] = useState('');
  const [pid, setPid] = useState('');
  const [date, setDate] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<BusyKind>(null);
  const [error, setError] = useState('');
  const [emailResult, setEmailResult] = useState<EmailDeliveryResult | null>(null);
  const [qrDownload, setQrDownload] = useState<QrAutoDownloadState | null>(null);
  const [scrollMotion, setScrollMotion] = useState({ p: 0, eyeX: 0, eyeY: 0, rot: 0 });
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
  const [videoMuted, setVideoMuted] = useState(true);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);
  const [motion, setMotion] = useState(
    () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  const courseInfo = COURSES[course];
  const courseTopics = assignmentsFor(course);
  const availableTopics = courseTopics.filter((t) => !selectedIds.includes(t.id));
  const selectedAssignments = selectedIds
    .map((id) => ASSIGNMENTS.find((a) => a.id === id))
    .filter((a): a is AssignmentTopic => Boolean(a));

  const displayDate = formatDate(date, selectedAssignments[0]?.date ?? courseTopics[0].date);
  const trimmedName = name.trim();
  const trimmedPid = pid.trim();
  const trimmedEmail = recipientEmail.trim();
  const ready =
    trimmedName.length >= 2 &&
    trimmedPid.length >= 2 &&
    trimmedEmail.includes('@') &&
    consent &&
    selectedAssignments.length > 0;
  const emailConfigured = isEmailDeliveryConfigured();

  const groups = availableTopics.reduce<Record<string, AssignmentTopic[]>>((acc, item) => {
    (acc[item.group] ??= []).push(item);
    return acc;
  }, {});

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
    const rawPid = (params.get('p') ?? '').trim();
    const rawDeg = (params.get('deg') ?? '').trim();
    const rawDate = (params.get('dt') ?? '').trim();

    const matchedDegree = DEGREE_OPTIONS.find(
      (opt) => opt.key === rawDeg || opt.fullLabel === rawDeg,
    );
    const resolvedDegree = matchedDegree ? matchedDegree.fullLabel : rawDeg || DEFAULT_DEGREE;
    const resolvedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
      ? formatDate(rawDate, matched.date)
      : rawDate || matched.date;

    setCourse(matched.course);
    setSelectedIds([matched.id]);
    if (rawName) setName(rawName);
    if (rawPid) setPid(rawPid);
    setDegree(resolvedDegree);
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

  // Load real users from Google Apps Script on mount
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

  // Sync hero video play/pause with motion toggle
  useEffect(() => {
    const vid = heroVideoRef.current;
    if (!vid) return;
    if (motion) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [motion]);

  // Scroll-driven directional & revolving neon motion
  useEffect(() => {
    if (!motion) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const angle = p * Math.PI * 4;
      setScrollMotion({
        p,
        eyeX: Math.sin(angle) * 26,
        eyeY: Math.cos(angle * 0.75) * 18,
        rot: p * 360,
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [motion]);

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
    setEmailResult(null);
    setError('');
  }

  function chooseCourse(next: CourseKey) {
    setCourse(next);
    clearOutputs();
  }

  function addAssignment(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    clearOutputs();
  }

  function removeAssignment(id: string) {
    setSelectedIds((prev) => prev.filter((item) => item !== id));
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
      degree,
    };
    const blob = await generatePersonalizedPdf(item, details);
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
          degree,
          course: itemCourse.fullLabel,
          assignment: item.title,
          attachmentType: 'PDF',
          fileName: filename,
          blob,
          recipientEmail: trimmedEmail,
        });
        if (!result.ok) {
          // Automatic fallback download so large files (e.g. 13 MB LULC manual) never leave the user stuck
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
      <UniverseLoader
        visible={busy === 'email'}
        formatLabel="PDF"
        recipientEmail={trimmedEmail}
      />
      <div className="scroll-progress" aria-hidden="true" />
      <div className="world-glow" aria-hidden="true" />
      <div className="stars" aria-hidden="true" />

      <div className="shell">
        <nav className="site-nav">
          <a className="brand" href="#top">
            <span className="brand-icon">
              <img src="./spectradesk-icon.svg" alt="SpectraDesk" width={26} height={26} />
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
          {qrDownload && (
            <section
              className="panel fade-slide-in"
              style={{
                marginTop: '18px',
                padding: '16px 20px',
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
              aria-live="polite"
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {qrDownload.status === 'preparing' && <Loader2 size={18} className="spin" />}
                {qrDownload.status === 'ready' && <CheckCircle2 size={18} />}
                {qrDownload.status === 'error' && <AlertTriangle size={18} />}
                <div>
                  <strong>
                    {qrDownload.status === 'preparing' && `Preparing ${qrDownload.assignmentTitle}…`}
                    {qrDownload.status === 'ready' && `Your PDF is ready: ${qrDownload.filename}`}
                    {qrDownload.status === 'error' && 'QR Download Issue'}
                  </strong>
                  <div style={{ fontSize: '0.88rem', opacity: 0.8 }}>
                    {qrDownload.status === 'preparing' &&
                      'Generating your personalized PDF soft copy automatically.'}
                    {qrDownload.status === 'ready' &&
                      'If your mobile browser blocked automatic download, tap Download PDF.'}
                    {qrDownload.status === 'error' && qrDownload.error}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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

          <section className="hero" id="top">
            <div className="hero-copy reveal" style={staggerStyle(0)}>
              <span className="hero-badge">
                <span className="status-dot" />
                SPECTRADESK · ASSIGNMENT PORTAL
              </span>
              <h1>
                Pick the paper.
                <br />
                <span className="accent">Put your name on it.</span>
              </h1>
              <p className="hero-description">
                Choose an assignment, select your degree, enter your name, PID and date,
                and receive your personalized <strong>PDF</strong> file directly in your email.
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="#build">
                  Choose assignments <ArrowDown size={17} />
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
                  <ShieldCheck size={16} /> Direct email delivery
                </span>
              </div>
            </div>

            <div className="hero-glass-stage reveal" aria-label="SpectraDesk Animated Visual">
              <div
                className="glass-orb orb-a"
                style={{ transform: `translate(${scrollMotion.eyeX * 0.5}px, ${scrollMotion.eyeY * 0.5}px)` }}
              />
              <div
                className="glass-orb orb-b"
                style={{ transform: `translate(${-scrollMotion.eyeX * 0.4}px, ${-scrollMotion.eyeY * 0.4}px)` }}
              />
              <div
                className="leaf-glass-card"
                style={{ transform: `translateY(${scrollMotion.eyeY * 0.3}px)` }}
              >
                <video
                  ref={heroVideoRef}
                  className="leaf-hero-img"
                  src="./hero-preview.mp4"
                  poster="./hero-poster.jpg"
                  autoPlay={motion}
                  loop
                  muted={videoMuted}
                  playsInline
                  preload="metadata"
                  aria-label="SpectraDesk portal demo video"
                />
                <div className="leaf-glass-overlay">
                  <span className="leaf-chip">PDF</span>
                  <button
                    type="button"
                    className="leaf-chip leaf-audio-btn"
                    onClick={() => {
                      const next = !videoMuted;
                      setVideoMuted(next);
                      if (heroVideoRef.current) {
                        heroVideoRef.current.muted = next;
                        heroVideoRef.current.play().catch(() => {});
                      }
                    }}
                    aria-label={videoMuted ? 'Unmute demo audio' : 'Mute demo audio'}
                  >
                    {videoMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    <span>{videoMuted ? 'UNMUTE' : 'AUDIO ON'}</span>
                  </button>
                </div>
              </div>
            </div>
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
              <span>SEND TO EMAIL</span>
            </div>
          </div>

          <section className="portal-viz-panel reveal" style={staggerStyle(1)} aria-label="Portal Telemetry and Badges">
            <div className="portal-badges-row">
              <a
                href="https://github.com/virahitvin8/SpectraDesk/actions/workflows/deploy.yml"
                target="_blank"
                rel="noreferrer"
                className="badge-link"
              >
                <img
                  src="https://github.com/virahitvin8/SpectraDesk/actions/workflows/deploy.yml/badge.svg"
                  alt="Deploy to GitHub Pages"
                  loading="lazy"
                />
              </a>
              <a
                href="https://repoclip.io/v/d21ae741-d428-43eb-8f56-a1f7216571df"
                target="_blank"
                rel="noreferrer"
                className="badge-link"
              >
                <img
                  src="https://repoclip.io/api/badge/d21ae741-d428-43eb-8f56-a1f7216571df"
                  alt="SpectraDesk Assignment Portal Video"
                  loading="lazy"
                />
              </a>
              <a
                href="https://github.com/virahitvin8/SpectraDesk"
                target="_blank"
                rel="noreferrer"
                className="badge-link"
              >
                <img
                  src="https://img.shields.io/github/last-commit/virahitvin8/SpectraDesk?style=flat-square&color=10b981&label=Updated"
                  alt="Last Commit"
                  loading="lazy"
                />
              </a>
              <img src="./badges/spectradesk-live.svg" alt="SpectraDesk 24/7 Cloud Live" className="custom-svg-badge" />
              <img src="./badges/assignments-ready.svg" alt="10 Papers Ready" className="custom-svg-badge" />
              <img src="./badges/zero-cost.svg" alt="100% Free and Fast" className="custom-svg-badge" />
              <span className="viz-pill">
                <span className="status-dot" />
                24/7 Cloud Webhook
              </span>
              <span className="viz-pill">
                Queue: <strong>{selectedIds.length}</strong> / {ASSIGNMENTS.length}
              </span>
              <span className="viz-pill">
                Engine: <strong>PDF</strong>
              </span>
            </div>

            <div className="viz-bars-grid">
              <div className="viz-bar-card">
                <div className="viz-bar-head">
                  <span>RGIS: 803 · Hyperspectral RS</span>
                  <strong>8 / 10 papers</strong>
                </div>
                <div className="viz-track">
                  <div className="viz-fill viz-fill-emerald" style={{ width: '80%' }} />
                </div>
              </div>
              <div className="viz-bar-card">
                <div className="viz-bar-head">
                  <span>RGIS: 804 · Microwave RS</span>
                  <strong>2 / 10 papers</strong>
                </div>
                <div className="viz-track">
                  <div className="viz-fill viz-fill-sky" style={{ width: '20%' }} />
                </div>
              </div>
              <div className="viz-bar-card">
                <div className="viz-bar-head">
                  <span>Selected Queue Progress</span>
                  <strong>{Math.round((selectedIds.length / ASSIGNMENTS.length) * 100)}%</strong>
                </div>
                <div className="viz-track">
                  <div
                    className="viz-fill viz-fill-amber"
                    style={{ width: `${Math.max(4, Math.round((selectedIds.length / ASSIGNMENTS.length) * 100))}%` }}
                  />
                </div>
              </div>
            </div>
          </section>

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
                      {selectedAssignments.map((item) => (
                        <div key={item.id} className="selected-item">
                          <div className="selected-item-btn">
                            <span className="selected-item-code">{COURSES[item.course].code}</span>
                            <span className="selected-item-title">{item.shortTitle}</span>
                          </div>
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
                      ))}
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

                  <label className="field">
                    <span>Your email address</span>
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

                  <button
                    type="submit"
                    className="btn btn-primary btn-block"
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

                  {emailResult && (
                    <div
                      className={`email-status fade-slide-in ${emailResult.ok ? 'ok' : 'err'}`}
                      role="status"
                    >
                      {emailResult.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />}{' '}
                      {emailResult.message}
                    </div>
                  )}

                  {!ready && (
                    <p className="ready-hint">
                      <ArrowUpRight size={14} /> Select at least 1 assignment, enter your
                      name, PID, email, and tick the confirmation to send.
                    </p>
                  )}
                </form>

                <p className="privacy">
                  <ShieldCheck size={15} /> Nothing is stored. Your personalized front
                  page is assembled in your browser and sent directly to your email.
                </p>
              </div>
            </aside>
          </section>

          <CommunityPortals />
        </main>

        <footer className="site-footer">
          <div>
            <a className="brand footer-brand" href="#top">
              <span className="brand-icon">
                <img src="./spectradesk-icon.svg" alt="SpectraDesk" width={20} height={20} />
              </span>
              <span>SpectraDesk.</span>
            </a>
            <p>
              Built for M.Sc. &amp; M.Tech. students. Keep exploring.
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
