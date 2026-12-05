export function ExplorerScene() {
  return (
    <div
      className="explorer-scene reveal"
      role="img"
      aria-label="Original block-style space explorer with a floating satellite and terrain tiles"
    >
      <div className="scene-coordinate">ORBITAL PLAYGROUND / SECTOR 01</div>
      <div className="scene-grid" />
      <svg viewBox="0 0 480 420" className="scene-svg" aria-hidden="true">
        <defs>
          <linearGradient id="suit" x2="1" y2="1">
            <stop stopColor="currentColor" stopOpacity=".35" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".08" />
          </linearGradient>
          <pattern id="terrain" width="25" height="25" patternUnits="userSpaceOnUse">
            <path d="M25 0H0V25" fill="none" stroke="currentColor" strokeOpacity=".2" />
          </pattern>
        </defs>
        <g className="terrain-island">
          <path d="m62 295 175-64 181 70-177 79Z" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="2" />
          <path d="m62 295 179 69 177-63v28l-177 66-179-70Z" fill="currentColor" fillOpacity=".22" stroke="currentColor" />
          <path d="m62 295 175-64 181 70-177 79Z" fill="url(#terrain)" />
          <path d="m100 284 47-17 38 14-47 18Z" fill="currentColor" fillOpacity=".5" />
          <path d="m318 310 33-12 28 11-34 12Z" fill="currentColor" fillOpacity=".5" />
        </g>
        <g className="explorer-character" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
          <path d="m176 249-4 55 38 10 10-61m23-3 8 56 39-13-15-53" fill="url(#suit)" />
          <path d="m170 297-7 20 45 13 6-22m36-8 6 22 45-15-14-19" fill="currentColor" fillOpacity=".3" />
          <path d="m170 168 58-18 57 18-10 88-52 16-53-20Z" fill="url(#suit)" />
          <path d="m170 169-33 18-16 61 29 11 28-58m107-31 29 15 21 57-27 15-27-55" fill="url(#suit)" />
          <path d="m121 244-5 23 25 10 10-23m157-3 8 23 24-12-7-24" fill="currentColor" fillOpacity=".3" />
          <path d="m176 81 51-20 56 20 2 70-57 22-53-22Z" fill="url(#suit)" />
          <path d="m183 95 44-15 48 15v45l-48 18-44-17Z" fill="currentColor" fillOpacity=".14" />
          <path d="m184 95 10-12 9 7 11-14 12 10 13-10 11 14 12-4 12 10" fill="currentColor" fillOpacity=".5" />
          <path d="m192 116 15-5 8 9-18 6Zm45 4 8-10 17 5-4 12Z" fill="currentColor" stroke="none" />
          <path d="m220 138 10 2 9-4" fill="none" />
          <path d="m196 192 31-10 31 10-3 37-28 10-30-9Z" fill="currentColor" fillOpacity=".15" />
          <path d="m215 204 12-5 13 5-13 16Z" fill="currentColor" />
          <path d="m217 86 9-2 9 2" strokeOpacity=".5" />
          <path d="m174 106-13 4v29l13 7m111-40 12 5v29l-12 5" fill="currentColor" fillOpacity=".25" />
        </g>
        <g className="satellite-drone" stroke="currentColor" strokeWidth="2">
          <path d="m330 80 25-12 23 11-25 13Z" fill="currentColor" fillOpacity=".3" />
          <path d="m353 92v23l25-13V79m-48 1v23l23 12" fill="currentColor" fillOpacity=".1" />
          <path d="m328 87-27-9-18 12 29 10Zm51-1 27-13 23 10-31 14Z" fill="currentColor" fillOpacity=".2" />
          <path d="m352 68 1-20m-8 0h16" />
          <path d="m353 120-8 15m13-13 8 13" strokeDasharray="4 4" />
        </g>
        <g className="scene-sparkles" fill="currentColor">
          <path d="m88 110 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" />
          <path d="m371 205 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
          <rect x="113" y="191" width="5" height="5" />
          <rect x="313" y="40" width="5" height="5" />
        </g>
      </svg>
      <div className="scene-chip scene-chip-left">
        <span className="status-dot" />
        EXPLORER ONLINE
      </div>
      <div className="scene-chip scene-chip-right">+ SPECTRAL VISION</div>
    </div>
  );
}
