import { AssignmentTopic, CourseInfo, UNIVERSITY, assetUrl } from '../catalog';

interface Props {
  assignment: AssignmentTopic;
  course: CourseInfo;
  student: { name: string; pid: string; date: string; degree?: string };
}

export function FrontPagePreview({ assignment, course, student }: Props) {
  const name = student.name.trim();
  const pid = student.pid.trim();

  return (
    <div className="paper-wrap">
      <div
        className="paper"
        style={{ aspectRatio: course.key === 'RGIS804' ? '8.5 / 11' : '210 / 297' }}
        aria-label="Live preview of the personalized front page"
      >
        <img className="paper-logo" src={assetUrl('shuats_logo.png')} alt="SHUATS logo" />
        <p className="paper-uni">{UNIVERSITY.name}</p>
        <p className="paper-addr">{UNIVERSITY.address}</p>

        <p className="paper-title">
          <span className="paper-title-label">Title: </span>
          {assignment.title}
        </p>
        {course.key !== 'RGIS803' && (
          <p className="paper-study">Study Area: {assignment.studyArea}</p>
        )}

        <p className="paper-centre">{course.centre}</p>
        <p className="paper-degree">{student.degree?.trim() || course.degree}</p>
        <p className="paper-course">
          {course.code} — {course.title}
        </p>
        <p className="paper-date">{student.date}</p>

        <div className="paper-box">
          <div className="paper-cell">
            <span className="paper-cell-label">Submitted by:</span>
            <strong className={name ? '' : 'placeholder'}>{name || 'Your Name'}</strong>
            <em className={pid ? '' : 'placeholder'}>PID No: {pid || 'Your PID Number'}</em>
          </div>
          <div className="paper-cell paper-cell-right">
            <span className="paper-cell-label">Submitted to:</span>
            <strong>{course.submittedToName}</strong>
            <em>{course.submittedToRole}</em>
          </div>
        </div>
      </div>
      <p className="paper-caption">Live front-page preview — updates as you type</p>
    </div>
  );
}
