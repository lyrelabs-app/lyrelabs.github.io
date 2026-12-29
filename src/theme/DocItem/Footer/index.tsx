// src/theme/DocItem/Footer/index.tsx

import { useDoc } from '@docusaurus/plugin-content-docs/client';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Footer from '@theme-original/DocItem/Footer';
import React from 'react';

export default function DocFooter(props: React.ComponentProps<typeof Footer>) {
    const { metadata } = useDoc();
    const path = useBaseUrl(`downloads/pages/${metadata.id}.md`);
    return (
        <>
            <div className="doc-download">
                <a href={path} download>
                    ↓ Download this page (.md)
                </a>
            </div>
            <Footer {...props} />
        </>
    );
}
