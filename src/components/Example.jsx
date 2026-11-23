import React from 'react';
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
 * The iframe's color-scheme follows the site's colour mode, and the example
 * page (color-scheme: light dark, Canvas colours) follows the iframe.
 */
export default function Example({ name, height }) {
  const { colorMode } = useColorMode();
  const page = useBaseUrl(`/examples/${name}/index.html`);
  const expected = useBaseUrl(`/examples/${name}/expected.png`);

  return (
    <div style={{ marginBottom: 'var(--ifm-leading)' }}>
      <iframe
        src={page}
        title={`${name} example`}
        style={{
          colorScheme: colorMode,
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
