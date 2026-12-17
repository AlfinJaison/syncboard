import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    width: 16,
    height: 16,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export const GripIcon = (p: IconProps) => (
  <svg {...base(p)} stroke="none" fill="currentColor">
    <circle cx="5.5" cy="3.5" r="1.2" /><circle cx="10.5" cy="3.5" r="1.2" />
    <circle cx="5.5" cy="8" r="1.2" /><circle cx="10.5" cy="8" r="1.2" />
    <circle cx="5.5" cy="12.5" r="1.2" /><circle cx="10.5" cy="12.5" r="1.2" />
  </svg>
);
export const PlusIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M8 3v10M3 8h10" /></svg>
);
export const TrashIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" /></svg>
);
export const PencilIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>
);
export const UndoIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M5.5 3L2.5 6l3 3" /><path d="M2.5 6h7a4 4 0 010 8H7" /></svg>
);
export const RedoIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M10.5 3l3 3-3 3" /><path d="M13.5 6h-7a4 4 0 000 8H9" /></svg>
);
export const BoardIcon = (p: IconProps) => (
  <svg {...base(p)}><rect x="2" y="2.5" width="3.5" height="11" rx="1" /><rect x="6.25" y="2.5" width="3.5" height="7" rx="1" /><rect x="10.5" y="2.5" width="3.5" height="9" rx="1" /></svg>
);
export const ListIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M5.5 4h8M5.5 8h8M5.5 12h8" /><circle cx="2.75" cy="4" r=".6" /><circle cx="2.75" cy="8" r=".6" /><circle cx="2.75" cy="12" r=".6" /></svg>
);
export const ArrowLeftIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M9.5 3.5L5 8l4.5 4.5" /></svg>
);
export const LinkIcon = (p: IconProps) => (
  <svg {...base(p)}><path d="M6.6 9.4l2.8-2.8M5.3 7.9L3.4 9.8a2.4 2.4 0 003.4 3.4l1.9-1.9M10.7 8.1l1.9-1.9a2.4 2.4 0 00-3.4-3.4L7.3 4.7" /></svg>
);
