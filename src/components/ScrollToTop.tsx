import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Jumps to the top of the page whenever a link is followed — including a link
 * to the page you're already on. Browser back/forward keeps its own position,
 * and links to an #anchor are left alone.
 */
export default function ScrollToTop() {
  const { key, hash } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType === 'POP' || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [key]);

  return null;
}
