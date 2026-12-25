import type { AnimatedIconProps } from "./types";

export default function PlugConnectedIcon({
  size = 24, color = "currentColor", strokeWidth = 2, className = "",
}: AnimatedIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`group ${className}` }
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path
        d="M7 12l5 5l-1.5 1.5a3.536 3.536 0 1 1 -5 -5l1.5 -1.5z"
        className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
      <path
        d="M17 12l-5 -5l1.5 -1.5a3.536 3.536 0 1 1 5 5l-1.5 1.5z"
        className="transition-transform group-hover:-translate-x-0.5 group-hover:translate-y-0.5"
      />
      <path d="M3 21l2.5 -2.5" className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      <path d="M18.5 5.5l2.5 -2.5" className="transition-transform group-hover:-translate-x-0.5 group-hover:translate-y-0.5" />
      <path
        d="M10 11l-2 2"
        className="transition-opacity group-hover:opacity-0"
      />
      <path
        d="M13 14l-2 2"
        className="transition-opacity group-hover:opacity-0"
      />
    </svg>
  );
}
