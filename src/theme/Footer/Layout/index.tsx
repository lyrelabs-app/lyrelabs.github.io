// src/theme/Footer/Layout/index.tsx
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme-original/Footer/Layout';
import type { Props } from '@theme/Footer/Layout';
import React, { useEffect, useRef, useState } from 'react';

import BrandMark from '../../../components/BrandMark';

function WorkspaceStatus() {
    const {
        siteConfig: { customFields },
    } = useDocusaurusContext();
    const url = new URL('manifest.webmanifest', String(customFields?.appUrl).replace(/\/?$/, '/'));
    const ref = useRef<HTMLButtonElement>(null);
    const [attempt, retry] = useState(0);
    const [status, setStatus] = useState('Check workspace');
    const endpoint = url.href;
    useEffect(() => {
        const controller = new AbortController();
        let timer: number;
        let active = true;
        const check = async () => {
            observer.disconnect();
            setStatus('Checking workspace…');
            timer = window.setTimeout(() => controller.abort(), 6000);
            try {
                const response = await fetch(endpoint, {
                    method: 'HEAD',
                    cache: 'no-store',
                    credentials: 'omit',
                    signal: controller.signal,
                });
                if (active) setStatus(response.ok ? 'Workspace online' : 'Workspace unavailable');
            } catch {
                if (active) setStatus('Could not verify workspace');
            } finally {
                clearTimeout(timer);
            }
        };
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting) void check();
        });
        observer.observe(ref.current!);
        return () => {
            active = false;
            observer.disconnect();
            clearTimeout(timer);
            controller.abort();
        };
    }, [attempt, endpoint]);
    return (
        <button
            ref={ref}
            type="button"
            className="workspace-status"
            disabled={status === 'Checking workspace…'}
            data-online={status === 'Workspace online'}
            title="Check the workspace connection again"
            aria-live="polite"
            onClick={() => retry(attempt + 1)}
        >
            {status}
        </button>
    );
}

export default function FooterLayout(props: Props) {
    return (
        <Layout
            {...props}
            copyright={
                <div className="site-signature">
                    <BrandMark size={28} />
                    {props.copyright}
                    <WorkspaceStatus />
                </div>
            }
        />
    );
}
