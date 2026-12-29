import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Same mark as icon.svg, at the size iOS uses for home-screen shortcuts.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#21170f" }}>
        <svg viewBox="0 0 32 32" width="180" height="180">
          <g fill="#f2ede4">
            <rect x="7.5" y="7.5" width="17" height="3.2" />
            <rect x="7.5" y="7.5" width="1.6" height="5.4" />
            <rect x="22.9" y="7.5" width="1.6" height="5.4" />
            <rect x="14.3" y="7.5" width="3.4" height="17" />
            <rect x="11.8" y="22.9" width="8.4" height="1.6" />
          </g>
        </svg>
      </div>
    ),
    size,
  );
}
