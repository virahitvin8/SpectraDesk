import React from 'react';

interface UniverseLoaderProps {
  visible: boolean;
  formatLabel: string;
  recipientEmail: string;
}

export const UniverseLoader: React.FC<UniverseLoaderProps> = ({
  visible,
  formatLabel,
  recipientEmail,
}) => {
  if (!visible) return null;

  return (
    <div className="universe-overlay" role="status" aria-live="polite">
      <div className="universe-card">
        <div className="solar-system" aria-hidden="true">
          <div className="sun" />

          <div className="orbit orbit-mercury">
            <div className="planet planet-mercury" />
          </div>
          <div className="orbit orbit-venus">
            <div className="planet planet-venus" />
          </div>
          <div className="orbit orbit-earth">
            <div className="planet planet-earth" />
          </div>
          <div className="orbit orbit-mars">
            <div className="planet planet-mars" />
          </div>
          <div className="orbit orbit-jupiter">
            <div className="planet planet-jupiter" />
          </div>
          <div className="orbit orbit-saturn">
            <div className="planet planet-saturn">
              <span className="saturn-ring" />
            </div>
          </div>
          <div className="orbit orbit-uranus">
            <div className="planet planet-uranus" />
          </div>
          <div className="orbit orbit-neptune">
            <div className="planet planet-neptune" />
          </div>
        </div>

        <div className="universe-copy">
          <h3>Launching Your {formatLabel} Across the Cosmos…</h3>
          <p>
            Personalizing your front page and sending directly to{' '}
            <strong>{recipientEmail}</strong>. Please wait a few seconds.
          </p>
        </div>
      </div>
    </div>
  );
};
