// docs/core/plugins/lyrelabs-runtime/pageContext.ts
// Page-scoped virtual file registry so companion code blocks (for example
// references.bib, styles/theme.typ, or companion data files) are automatically
// available to every compiler and viewer block on the same documentation page.

const PAGE_EVENT = 'lyrelabs-page-files-changed';
const registry = new Map<string, Set<{ path: string; content: string }>>();

function normalizePath(path: string): string {
    return String(path || '')
        .trim()
        .replace(/\\/g, '/')
        .replace(/^\.?\//, '');
}

function pageKey(): string | null {
    if (typeof window === 'undefined') return null;
    return window.location.pathname;
}

export function registerPageFile(path: string, content: string): (() => void) | undefined {
    const scope = pageKey();
    const clean = normalizePath(path);
    if (!scope || !clean || typeof content !== 'string') return;
    const files = registry.get(scope) ?? new Set();
    const entry = { path: clean, content };
    const notify = () => window.dispatchEvent(new CustomEvent(PAGE_EVENT, { detail: scope }));
    files.add(entry);
    registry.set(scope, files);
    notify();
    return () => {
        files.delete(entry);
        if (!files.size) registry.delete(scope);
        notify();
    };
}

export function getPageFiles(excludePath?: string): Map<string, string> {
    const scope = pageKey();
    const out = new Map<string, string>();
    if (!scope) return out;
    const files = registry.get(scope);
    if (!files) return out;
    const excluded = excludePath ? normalizePath(excludePath) : '';
    for (const { path, content } of files) {
        if (path !== excluded) out.set(path, content);
    }
    return out;
}

export function subscribePageFiles(listener: () => void): () => void {
    if (typeof window === 'undefined') return () => {};
    const handler = (event: Event) => {
        const detail = (event as CustomEvent<string>).detail;
        if (!detail || detail === pageKey()) listener();
    };
    window.addEventListener(PAGE_EVENT, handler);
    return () => window.removeEventListener(PAGE_EVENT, handler);
}
