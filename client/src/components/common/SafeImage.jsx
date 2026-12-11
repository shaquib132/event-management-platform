import { useEffect, useState } from 'react';

// <img> that shows `fallback` instead of a broken-image icon when the file is missing
// (e.g. uploads wiped by the host). Resets whenever the src changes.
export default function SafeImage({ src, alt = '', className = '', fallback = null }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return fallback;
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
}
