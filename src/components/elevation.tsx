export default function Elevation() {
  return (
    <svg
      className="elevation"
      viewBox="0 0 362 180"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
    >
      <defs>
        <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse">
          <path
            d="M18 0H0V18"
            fill="none"
            stroke="#8db5a1"
            strokeWidth=".6"
            opacity=".27"
          />
        </pattern>
        <pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse">
          <path
            d="m0 4 4-4"
            stroke="#a4c2a3"
            strokeOpacity=".3"
            strokeWidth=".65"
          />
        </pattern>
        <g id="win">
          <path d="M0 13V1q4-3 8 0v12zM4 0v13M0 6h8m-9 8H9" strokeWidth=".8" />
          <path d="M-1 1q5-5 10 0" strokeWidth=".6" />
        </g>
        <g id="dorm">
          <path d="m-2 1 6-7 7 7m-11 0v10h9V1zm1 8V2q3-3 6 0v7m-3-8v8m-6 3h12" />
        </g>
      </defs>
      <rect width="362" height="180" fill="url(#grid)" />
      <g
        stroke="#accba9"
        fill="none"
        strokeWidth=".9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="m28 159 1-94 7-5 12-29 217-8 51 26 13 33v66l-47 16z"
          fill="#184f40"
        />
        <path
          d="m34 61 15-28 216-8 13 32zM266 25l49 26 12 29-47-22z"
          fill="url(#hatch)"
        />
        <path d="m46 30 219-8 53 27m-287 15 247-7 52 25-1 4-51-24-248 8zm0 8 247-7v97l51-13M29 156l248 2 51-15m-301 19 251 3 53-16m-307 16 255 3 55-16" />
        {[84, 105, 125, 145].map((v, i) => (
          <path
            key={v}
            d={
              "M30 " +
              v +
              "l247 " +
              (-6 + i) +
              " 51 " +
              (20 - i * 10) +
              "m-298 " +
              (-18 + i * 10) +
              " 247 " +
              (-6 + i) +
              " 51 " +
              (20 - i * 10)
            }
            opacity=".72"
          />
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <g
            key={i}
            transform={"translate(" + (40 + i * 22) + "," + -i * 0.4 + ")"}
          >
            <use href="#dorm" y="47" />
            {[73, 94, 115, 136].map((v) => (
              <use key={v} href="#win" y={v} />
            ))}
            <path
              d="M-4 69v84m-1-41 15-.5m-13 0v4H9v-4"
              opacity=".55"
              strokeWidth=".7"
            />
          </g>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <g
            key={k}
            transform={
              "matrix(.69,.35,0,1," + (286 + k * 10) + "," + (72 + k * 5) + ")"
            }
          >
            {[0, 18, 36, 54].map((y) => (
              <use key={y} href="#win" y={y} />
            ))}
          </g>
        ))}
        <path d="M130 157v-21l30-11 35 9v23z" fill="#184f40" />
        <path d="m127 136 32-12 39 10-1 4-68 3zM134 141v16m6 0v-10q5-14 10-1v11m3 0v-11q5-14 10 0v10m4 0v-10q5-14 10 0v10m7 0v-15m-55 18 67-1 4 3-75 2zM64 31V18h6v12m-8-14h10v3m132 5V12h6v11m-8-12h10v3m29 9V9h7v14m-9-15h11v3" />
        <g opacity=".7">
          <path d="M13 160v-34m0 17c-9 3-10-6-7-10-3-5 0-9 2-12-1-5 3-10 5-16 1 8 7 12 5 17 3 5 4 8 2 13 3 6-2 10-7 8zM343 153v-29m0 17c-9 1-8-5-6-9-3-5 1-9 2-13 0-3 2-8 4-11 2 6 7 12 5 17 3 5 3 8 1 11 2 4-2 7-6 5z" />
        </g>
        <path
          strokeOpacity=".38"
          d="M3 171h343m-328 4h267M21 160V33m-3 1h7m-7 29h7m-7 95h7m10 10v6m245-9v6"
        />
      </g>
    </svg>
  );
}
