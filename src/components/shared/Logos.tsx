import type { SVGProps } from "react";

/* Replace with <Image src="/assets/sparkon-logo.png" ... /> once final brand logo is added */
export function SparkonLogoMark({
  className = "w-8 h-8",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="8"
        fill="#171717"
        stroke="#C8FF2E"
        strokeWidth="2"
      />
      <path
        d="M22.5 8L12.5 21.5H19.5L17.5 32L27.5 18.5H20.5L22.5 8Z"
        fill="#C8FF2E"
      />
    </svg>
  );
}

/* Custom isometric 3D-styled rounded cube centerpiece for SPARKON 2K26 */
export function HeroSparkonCube({
  className = "w-44 h-44 sm:w-52 sm:h-52",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 260 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="SPARKON 2K26 Inter-College Events and Expo Isometric Cube"
      {...props}
    >
      <defs>
        <radialGradient id="cubeFloorGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#C8FF2E" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#C8FF2E" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#C8FF2E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="topFace" x1="50" y1="30" x2="210" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4F4F0" />
          <stop offset="100%" stopColor="#CFCFC7" />
        </linearGradient>
        <linearGradient id="leftFace" x1="38" y1="90" x2="130" y2="220" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D7D7CF" />
          <stop offset="100%" stopColor="#A6A69D" />
        </linearGradient>
        <linearGradient id="rightFace" x1="130" y1="115" x2="222" y2="215" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BDBDB4" />
          <stop offset="100%" stopColor="#8A8A82" />
        </linearGradient>
      </defs>

      {/* Soft lime ambient glow beneath cube */}
      <ellipse cx="130" cy="228" rx="86" ry="20" fill="url(#cubeFloorGlow)" />

      {/* Outer beveled isometric shell */}
      <path
        d="M130 28L216 77C220 79.3 220 84.7 216 87L130 136L44 87C40 84.7 40 79.3 44 77L130 28Z"
        fill="url(#topFace)"
      />
      <path
        d="M42 82L130 132V226L46 178C43.5 176.5 42 173.8 42 171V82Z"
        fill="url(#leftFace)"
      />
      <path
        d="M218 82L130 132V226L214 178C216.5 176.5 218 173.8 218 171V82Z"
        fill="url(#rightFace)"
      />

      {/* Crisp seam highlights */}
      <path
        d="M44 82L130 132L216 82M130 132V224"
        stroke="#171717"
        strokeOpacity="0.32"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Top recessed dark circular medallion */}
      <ellipse cx="130" cy="82" rx="44" ry="25" fill="#171717" stroke="#2D2D2A" strokeWidth="2" />
      <path
        d="M107 79C113 69 131 66 146 72"
        stroke="#C8FF2E"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M148 67L151 74L143 75"
        stroke="#C8FF2E"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="130"
        y="89"
        textAnchor="middle"
        fill="#F4F4F0"
        fontSize="13"
        fontWeight="800"
        fontFamily="var(--font-display), sans-serif"
      >
        2K26
      </text>

      {/* Left face dark code screen + neon-lime </> */}
      <path
        d="M54 103L118 139V204L54 168V103Z"
        fill="#171717"
        stroke="#2F2F2B"
        strokeWidth="2"
      />
      <path
        d="M78 138L68 143L78 153M89 136L83 160M94 147L104 158L94 163"
        stroke="#C8FF2E"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right face dark Sparkon badge */}
      <path
        d="M142 139L206 103V168L142 204V139Z"
        fill="#171717"
        stroke="#2F2F2B"
        strokeWidth="2"
      />
      <ellipse
        cx="174"
        cy="153"
        rx="20"
        ry="25"
        transform="rotate(-24 174 153)"
        fill="#202020"
        stroke="#C8FF2E"
        strokeWidth="2.5"
      />
      <path
        d="M177 137L166 154H174L171 169L183 151H175L177 137Z"
        fill="#C8FF2E"
      />
    </svg>
  );
}

/* Replace with <Image src="/assets/rotaract-logo.png" ... /> once final club logo is provided */
export function RotaractPlaceholderLogo({
  className = "w-11 h-11",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="10"
        fill="#202020"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />
      <circle cx="24" cy="24" r="11" stroke="#C8FF2E" strokeWidth="2.2" strokeDasharray="4 3" />
      <circle cx="24" cy="24" r="4.5" fill="#C8FF2E" />
    </svg>
  );
}

/* Replace with <Image src="/assets/aispark-logo.png" ... /> once final AI Spark logo is provided */
export function AiSparkPlaceholderLogo({
  className = "w-11 h-11",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="10"
        fill="#202020"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />
      <path
        d="M24 11L27.2 20.8L37 24L27.2 27.2L24 37L20.8 27.2L11 24L20.8 20.8L24 11Z"
        stroke="#C8FF2E"
        strokeWidth="2"
        fill="rgba(200,255,46,0.14)"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="2.5" fill="#F4F4F0" />
    </svg>
  );
}

/* Replace with <Image src="/assets/kahe-aids-logo.png" ... /> once department logo is provided */
export function DeptAiDsPlaceholderLogo({
  className = "w-11 h-11",
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="10"
        fill="#202020"
        stroke="rgba(255,255,255,0.14)"
        strokeWidth="1.5"
      />
      <path
        d="M15 31L21 17L27 27L33 17"
        stroke="#C8FF2E"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="15" cy="31" r="2.2" fill="#F4F4F0" />
      <circle cx="21" cy="17" r="2.2" fill="#C8FF2E" />
      <circle cx="27" cy="27" r="2.2" fill="#F4F4F0" />
      <circle cx="33" cy="17" r="2.2" fill="#C8FF2E" />
    </svg>
  );
}
