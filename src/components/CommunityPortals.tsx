import { ArrowUpRight, Github, Sparkles } from 'lucide-react';

export function CommunityPortals() {
  return (
    <section className="community-section reveal" id="portals">
      <div className="section-kicker">04 / KEEP EXPLORING</div>
      <div className="community-heading">
        <h2>
          Curious minds.
          <br />
          <span className="accent">Your next portal awaits.</span>
        </h2>
        <p>
          Keep the curiosity going. Try Seva GIS, build a guide with StepGuide
          Studio, or read the source of this portal on GitHub.
        </p>
      </div>

      <div className="portal-grid">
        <article className="panel portal-card">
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
            <a className="btn btn-primary" href="https://sevagis.dpdns.org" target="_blank" rel="noopener noreferrer">
              Try Seva GIS <ArrowUpRight size={16} />
            </a>
            <a className="repo-link" href="https://github.com/virahitvin8/seva-gis" target="_blank" rel="noopener noreferrer">
              <Github size={14} /> View repository <ArrowUpRight size={12} />
            </a>
          </div>
        </article>

        <article className="panel portal-card">
          <div className="portal-top">
            <img className="project-logo" src="./stepguide-studio-logo.svg" alt="StepGuide Studio logo" />
            <span className="tag">CAPTURE → CREATE</span>
          </div>
          <h3>StepGuide Studio</h3>
          <p>
            Turn your desktop workflow into a step-by-step guide. Record, annotate,
            and export PDF, Word, PowerPoint, HTML, or Markdown.
          </p>
          <div className="portal-actions">
            <a className="btn btn-ghost" href="https://github.com/virahitvin8/StepGuide-Studio/releases/latest" target="_blank" rel="noopener noreferrer">
              Try StepGuide Studio <ArrowUpRight size={16} />
            </a>
            <a className="repo-link" href="https://github.com/virahitvin8/StepGuide-Studio" target="_blank" rel="noopener noreferrer">
              <Github size={14} /> View repository <ArrowUpRight size={12} />
            </a>
          </div>
        </article>
      </div>

      <div className="workflow-note">
        <span className="tag">THE STEPGUIDE WORKFLOW</span>
        <p>
          <strong>Record in StepGuide Studio</strong> → Export the finished PDF →
          Upload it to the portal → Let every student personalize their own front page.
        </p>
      </div>

      <p className="community-note">
        <Sparkles size={14} /> Logos and project descriptions come from their
        repositories. The explorer illustration was drawn for SpectraDesk; it is not
        an official Roblox asset.
      </p>
    </section>
  );
}
