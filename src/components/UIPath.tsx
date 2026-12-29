// src/components/UIPath.tsx

import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import React from 'react';

type Props = { path: string; href?: string; external?: boolean };

/** A literal control label, or a sequence of labels for a nested UI location. */
export default function UIPath({ path, href, external = false }: Props) {
    const { siteConfig } = useDocusaurusContext();
    const segments = path
        .split(' > ')
        .map((segment) => segment.trim())
        .filter(Boolean);
    const settings = segments[0] === 'Settings';
    if (!segments.length) return null;
    return (
        <span className={`ui-path${settings ? ' settings-path' : ''}`}>
            {settings && (
                <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                >
                    <path d="M10 3h4l.7 2.5 2 .9 2.4-1.2 2 3.5-1.8 1.9v2.8l1.8 1.9-2 3.5-2.4-1.2-2 .9L14 21h-4l-.7-2.5-2-.9-2.4 1.2-2-3.5 1.8-1.9v-2.8L3 8.7l2-3.5 2.4 1.2 2-.9L10 3Z" />
                    <circle cx="12" cy="12" r="3" />
                </svg>
            )}
            {segments.map((segment, index) => (
                <React.Fragment key={index}>
                    {index > 0 && (
                        <span className="ui-path-separator" aria-label="then">
                            ›
                        </span>
                    )}
                    <span className="ui-path-segment">{segment}</span>
                </React.Fragment>
            ))}
            {external && (
                <a
                    href={href ?? String(siteConfig.customFields?.appUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open workspace to find ${path}`}
                    title="Open workspace"
                >
                    ↗
                </a>
            )}
        </span>
    );
}
