// src/home/privacy.tsx
import Layout from '@theme/Layout';
import MDXContent from '@theme/MDXContent';
import React from 'react';

import Notice from '../generated/privacy.md';

export default function Privacy() {
    return (
        <Layout
            title="Privacy policy"
            description="How LyreLabs handles contact messages, workspace data and requests to external services."
        >
            <main className="margin-vert--lg">
                <article className="container markdown">
                    <MDXContent>
                        <Notice />
                    </MDXContent>
                </article>
            </main>
        </Layout>
    );
}
