import React from "react";
export default function Image({ src, alt, fill, priority, quality, placeholder, blurDataURL, loader, unoptimized, ...rest }) {
  const url = typeof src === "string" ? src : (src && src.src) || "";
  const style = fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...(rest.style || {}) } : rest.style;
  return React.createElement("img", { src: url, alt: alt || "", loading: "lazy", ...rest, style });
}
