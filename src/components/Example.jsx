import React, { useEffect, useRef } from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import { useColorMode } from '@docusaurus/theme-common';

/**
 * Shows static/examples/<name>/index.html in an iframe, so d3 v4's globals stay
 * out of the site, with links to the page on its own and to its expected image.
 *
 * The URL always names index.html: a folder URL can be redirected, and the
 * page's relative chart.js then loads from the folder above. The links are
 * plain <a>, not Link: the broken-link checker doesn't know static files, so
 * tests/site.spec.js requests each one instead.
 *
 * The example page (color-scheme: light dark, Canvas colours) is set to the site's
 * colour mode from here, since the iframe's own color-scheme does not reach it.
 *
 * followSite={false} leaves the framed page to its own color-scheme. Use it where the
 * page is the point, as in the dark-pages guide, whose page declares none.
 */
export default function Example({ name, height, followSite = true }) {
  const { colorMode } = useColorMode();
  const page = useBaseUrl(`/examples/${name}/index.html`);
  const expected = useBaseUrl(`/examples/${name}/expected.png`);
  const frame = useRef(null);

  // The iframe element's color-scheme only styles its own backdrop. The example page
  // says `color-scheme: light dark`, so it would follow the browser's preference and
  // ignore the site's toggle. The frame is same-origin, so the page's root gets the
  // site's mode directly, on load and whenever the toggle moves.
  const apply = () => {
    if (!followSite) return;
    try {
      frame.current.contentDocument.documentElement.style.colorScheme = colorMode;
    } catch (e) {
      // Not reachable: the example is left to the browser's own preference. Say so.
      console.warn(`Example "${name}": could not set the iframe colour scheme`, e);
    }
  };
  useEffect(apply, [colorMode, followSite]);

  return (
    <div style={{ marginBottom: 'var(--ifm-leading)' }}>
      <iframe
        ref={frame}
        onLoad={apply}
        src={page}
        title={`${name} example`}
        style={{
          colorScheme: followSite ? colorMode : undefined,
          display: 'block',
          width: '100%',
          height,
          border: '1px solid var(--ifm-color-emphasis-300)',
          borderRadius: 'var(--ifm-global-radius)',
        }}
      />
      <p style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
        <a href={page}>Open the example on its own</a>
        {' · '}
        <a href={expected}>Expected image</a>
      </p>
    </div>
  );
}
