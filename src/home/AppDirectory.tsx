// src/home/AppDirectory.tsx
import React, { useState } from 'react';

import { type Tool, tools } from './tools';

export type App = { id: string; title: string; tagline: string };
const shared = { id: 'shared', title: 'Shared tools' };

function ToolList({ title, items, guideBase }: { title: string; items: Tool[]; guideBase: string }) {
    return (
        <div className="lab-tool-group">
            <h3>{title}</h3>
            <div className="lab-tools">
                {items.map(
                    ({
                        name,
                        mark,
                        summary,
                        description,
                        repository,
                        documentation,
                        npm,
                        upstream,
                        experimental,
                    }) => (
                        <details key={repository}>
                            <summary>
                                <span aria-hidden="true" className="lab-tool-mark">
                                    {mark}
                                </span>
                                <span>
                                    <strong>{name}</strong>
                                    {experimental && <small>Experimental</small>}
                                    <span>{summary}</span>
                                </span>
                            </summary>
                            <div>
                                <p>{description}</p>
                                {documentation ? (
                                    <a href={guideBase + documentation}>Documentation →</a>
                                ) : (
                                    <a href={'https://github.com/' + repository}>GitHub ↗</a>
                                )}
                                {npm && <a href={'https://www.npmjs.com/package/' + npm}>npm ↗</a>}
                                {upstream && (
                                    <a href={'https://www.npmjs.com/package/' + upstream}>{upstream} ↗</a>
                                )}
                            </div>
                        </details>
                    ),
                )}
            </div>
        </div>
    );
}

export default function AppDirectory({ apps, guideBase }: { apps: App[]; guideBase: string }) {
    const [directory, setDirectory] = useState(false);
    const [active, setActive] = useState('');
    const [filter, setFilter] = useState('');
    const [query, setQuery] = useState('');
    const groups = [...apps, shared]
        .map(({ id, title }) => ({
            id,
            title: id === shared.id ? title : title + ' tools',
            items: tools.filter((tool) => tool.app === id),
        }))
        .filter(({ items }) => items.length);
    const matches = groups
        .filter(({ id }) => !filter || filter === id)
        .map((group) => ({
            ...group,
            items: group.items.filter((tool) =>
                [
                    group.title,
                    tool.name,
                    tool.summary,
                    tool.description,
                    tool.repository,
                    tool.npm,
                    tool.upstream,
                ]
                    .join(' ')
                    .toLowerCase()
                    .includes(query.trim().toLowerCase()),
            ),
        }))
        .filter(({ items }) => items.length);
    function expand(id: string) {
        const group = groups.find((item) => item.id === id);
        if (!group) return null;
        return (
            <button
                type="button"
                aria-expanded={active === id}
                aria-label={group.title}
                onClick={() => setActive(active === id ? '' : id)}
            >
                {group.items.length} {group.items.length === 1 ? 'tool' : 'tools'}
            </button>
        );
    }
    if (!apps.length) return <p>Choose the tools for your project in the workspace settings.</p>;
    return (
        <>
            <div className="lab-app-heading">
                <h2>{directory ? 'Tools by app' : 'Choose a workspace for one task'}</h2>
                <button
                    className="button button--secondary"
                    type="button"
                    onClick={() => setDirectory(!directory)}
                >
                    {directory
                        ? 'Back to apps'
                        : 'All tools (' + groups.reduce((n, group) => n + group.items.length, 0) + ')'}
                </button>
            </div>
            {directory ? (
                <>
                    <div className="lab-app-filter">
                        <input
                            type="search"
                            placeholder="Search tools"
                            aria-label="Search tools"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                        <select
                            aria-label="Filter by app"
                            value={filter}
                            onChange={(event) => setFilter(event.target.value)}
                        >
                            <option value="">All apps</option>
                            {groups.map(({ id, title }) => (
                                <option key={id} value={id}>
                                    {title}
                                </option>
                            ))}
                        </select>
                    </div>
                    {matches.length === 0 && (
                        <p role="status">No matching tools. Try a different name or app.</p>
                    )}
                    {matches.map((group) => (
                        <ToolList guideBase={guideBase} key={group.id} {...group} />
                    ))}
                </>
            ) : (
                <>
                    <p>
                        Each app opens independently. You can also use its tools in the full LyreLabs
                        workspace.
                    </p>
                    <div className="lab-apps">
                        {apps.map(({ id, title, tagline }) => (
                            <React.Fragment key={id}>
                                <article data-selected={active === id}>
                                    <img
                                        loading="lazy"
                                        src={`/${id}/assets/favicon.svg`}
                                        width="40"
                                        height="40"
                                        alt=""
                                    />
                                    <div>
                                        <h3>
                                            <a href={`/${id}/`}>
                                                {title} <span>↗</span>
                                            </a>
                                        </h3>
                                        <p>{tagline}</p>
                                        <span className="lab-app-actions">
                                            <a aria-label={title + ' documentation'} href={`/docs/${id}/`}>
                                                Documentation →
                                            </a>
                                            {expand(id)}
                                        </span>
                                    </div>
                                </article>
                                {active === id &&
                                    groups
                                        .filter((group) => group.id === id)
                                        .map((group) => (
                                            <ToolList guideBase={guideBase} key={id} {...group} />
                                        ))}
                            </React.Fragment>
                        ))}
                    </div>
                    <div className="lab-app-actions">
                        <strong>{shared.title}</strong>
                        {expand(shared.id)}
                    </div>
                    {active === shared.id &&
                        groups
                            .filter((group) => group.id === shared.id)
                            .map((group) => <ToolList guideBase={guideBase} key={shared.id} {...group} />)}
                </>
            )}
        </>
    );
}
