// docs/core/plugins/lyrelabs-runtime/Block.tsx
// Unified CodeBlock renderer backed by the single LyreLabs browser runtime API
// (compilers/typesetters, Explore/IDE viewers, page-context files, and JS/TS runner).

import { usePluginData } from '@docusaurus/useGlobalData';
import Original from '@theme-original/CodeBlock';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type * as TypeScript from 'typescript';

import { getPageFiles, registerPageFile, subscribePageFiles } from './pageContext';
import {
    type LyreLabsMountedViewer,
    type RuntimePaths,
    type LyreLabsViewerDescriptor,
    ensureViewerStyles,
    loadLyreLabsRuntime,
    useRuntimePaths,
} from './runtime';

interface RuntimePluginData {
    ready: boolean;
    compilers: string[];
    viewers: string[];
    hasTypeScript: boolean;
}

const COMPILABLE_DEFAULTS: Record<
    string,
    { path: string; compilerKey: string; defaultFormat: string; label: string }
> = {
    latex: { path: 'main.tex', compilerKey: 'latex', defaultFormat: 'pdf', label: 'LaTeX · BusyTeX' },
    tex: { path: 'main.tex', compilerKey: 'latex', defaultFormat: 'pdf', label: 'LaTeX · BusyTeX' },
    typst: { path: 'main.typ', compilerKey: 'typst', defaultFormat: 'pdf', label: 'Typst' },
    asciidoc: {
        path: 'main.adoc',
        compilerKey: 'asciidoc',
        defaultFormat: 'html',
        label: 'AsciiDoc',
    },
    adoc: { path: 'main.adoc', compilerKey: 'asciidoc', defaultFormat: 'html', label: 'AsciiDoc' },
    djot: { path: 'main.dj', compilerKey: 'djot', defaultFormat: 'html', label: 'Djot · Pandoc' },
    markdown: {
        path: 'main.md',
        compilerKey: 'markdown',
        defaultFormat: 'html',
        label: 'Markdown · Pandoc',
    },
    md: {
        path: 'main.md',
        compilerKey: 'markdown',
        defaultFormat: 'html',
        label: 'Markdown · Pandoc',
    },
    quarto: {
        path: 'main.qmd',
        compilerKey: 'quarto',
        defaultFormat: 'html',
        label: 'Quarto · Pandoc',
    },
    qmd: {
        path: 'main.qmd',
        compilerKey: 'quarto',
        defaultFormat: 'html',
        label: 'Quarto · Pandoc',
    },
};

const ENGINE_LABELS: Record<string, { engine: string; label: string }> = {
    pdflatex: { engine: 'pdftex', label: 'pdfLaTeX' },
    pdftex: { engine: 'pdftex', label: 'pdfLaTeX' },
    xelatex: { engine: 'xetex', label: 'XeLaTeX' },
    xetex: { engine: 'xetex', label: 'XeLaTeX' },
    lualatex: { engine: 'luatex', label: 'LuaLaTeX' },
    luatex: { engine: 'luatex', label: 'LuaLaTeX' },
};

const FORMAT_LABELS: Record<string, string> = {
    pdf: 'PDF',
    svg: 'SVG',
    html: 'HTML',
    'html-paged': 'HTML (paged)',
};

function pdfLabel(profile: string) {
    return profile
        .split('+')
        .map((id) => {
            const [family, level] = id.split('-');
            return level ? `PDF/${family.toUpperCase()}-${level}` : `PDF ${id}`;
        })
        .join(' + ');
}

function parseAttr(meta: string, key: string): string | undefined {
    const match = meta.match(new RegExp(`\\b${key}=(?:"([^"]+)"|'([^']+)'|([^\\s]+))`));
    return match ? match[1] || match[2] || match[3] : undefined;
}

function parseList(value: string | undefined): string[] {
    if (!value) return [];
    return [...new Set(value.split(',').map((s) => s.trim()).filter(Boolean))];
}

let tsCompilerPromise: Promise<typeof TypeScript> | undefined;
function loadTsCompiler(src: string) {
    if (!tsCompilerPromise) {
        tsCompilerPromise = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = () => {
                const ts = (window as Window & { ts?: typeof TypeScript }).ts;
                if (ts) resolve(ts);
                else reject(Error('TypeScript compiler unavailable'));
            };
            script.onerror = () => reject(Error('Unable to load TypeScript compiler'));
            document.head.appendChild(script);
        }).catch((error) => {
            tsCompilerPromise = undefined;
            throw error;
        }) as Promise<typeof TypeScript>;
    }
    return tsCompilerPromise;
}

const jsFrameSource = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; connect-src 'none'"><script>
addEventListener('message', event => {
  if (event.source !== parent || event.data?.kind !== 'run') return;
  const code = event.data.code;
  const token = event.data.token;
  const workerScript = "const send=(...args)=>postMessage({kind:'line',text:args.map(v=>{try{return typeof v==='string'?v:JSON.stringify(v)}catch{return String(v)}}).join(' ')});const console={log:send,info:send,warn:send,error:send};(async()=>{try{\\n"+code+"\\n;postMessage({kind:'done'})}catch(e){postMessage({kind:'error',text:String(e)})}})();";
  const url=URL.createObjectURL(new Blob([workerScript],{type:'text/javascript'}));
  const worker=new Worker(url);
  worker.onmessage= e => {parent.postMessage({...e.data,token},'*');if(e.data.kind==='done'||e.data.kind==='error'){worker.terminate();URL.revokeObjectURL(url);}};
  worker.onerror= e => {parent.postMessage({kind:'error',text:e.message,token},'*');worker.terminate();URL.revokeObjectURL(url);};
});
</script>`;

function CodeRunner({
    props,
    language,
    source,
    runtimePaths,
}: {
    props: React.ComponentProps<typeof Original>;
    language: string;
    source: string;
    runtimePaths: RuntimePaths;
}) {
    const compilerUrl = `${runtimePaths.assets}vendor/typescript.js`;
    const [lines, setLines] = useState<string[]>([]);
    const [running, setRunning] = useState(false);
    const [job, setJob] = useState<{ code: string; token: string } | null>(null);
    const frame = useRef<HTMLIFrameElement>(null);
    const busy = useRef(false);

    useEffect(() => {
        if (!job) return;
        const finish = () => {
            busy.current = false;
            setRunning(false);
            setJob(null);
        };
        const listener = (event: MessageEvent) => {
            if (event.source !== frame.current?.contentWindow || event.data?.token !== job.token)
                return;
            if (event.data.kind === 'line' || event.data.kind === 'error') {
                setLines((previous) =>
                    previous.length >= 100
                        ? previous
                        : [...previous, String(event.data.text).slice(0, 4000)],
                );
            }
            if (event.data.kind === 'error' || event.data.kind === 'done') {
                if (event.data.kind === 'done')
                    setLines((previous) => (previous.length ? previous : ['Completed.']));
                finish();
            }
        };
        window.addEventListener('message', listener);
        const timeout = window.setTimeout(() => {
            setLines((previous) => [...previous, 'Execution stopped: time limit exceeded.']);
            finish();
        }, 5000);
        return () => {
            window.clearTimeout(timeout);
            window.removeEventListener('message', listener);
        };
    }, [job]);

    async function run() {
        if (busy.current) return;
        busy.current = true;
        setRunning(true);
        setLines([]);
        try {
            let code = source;
            if (/^(ts|typescript)$/.test(language)) {
                const ts = await loadTsCompiler(compilerUrl);
                const result = ts.transpileModule(source, {
                    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
                    reportDiagnostics: true,
                });
                const errors =
                    result.diagnostics?.filter((d) => d.category === ts.DiagnosticCategory.Error) ||
                    [];
                if (errors.length)
                    throw Error(
                        errors
                            .map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
                            .join('\n'),
                    );
                code = result.outputText;
            }
            setJob({
                code,
                token: Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
                    byte.toString(16).padStart(2, '0'),
                ).join(''),
            });
        } catch (error) {
            setLines([String(error)]);
            setRunning(false);
            busy.current = false;
        }
    }

    return (
        <div className="runnable-code">
            <Original {...props} />
            <div className="code-run-toolbar">
                <span>
                    LyreLabs runtime · {language.startsWith('t') ? 'TypeScript' : 'JavaScript'}
                </span>
                <button
                    className="button button--primary button--sm"
                    type="button"
                    disabled={running}
                    onClick={run}
                >
                    {running ? 'Running…' : language.startsWith('t') ? 'Compile & run' : 'Run code'}
                </button>
            </div>
            {lines.length > 0 && (
                <pre aria-live="polite" className="code-output">
                    {lines.join('\n')}
                </pre>
            )}
            {job && (
                <iframe
                    hidden
                    sandbox="allow-scripts"
                    title="Isolated documentation code runner"
                    ref={frame}
                    srcDoc={jsFrameSource}
                    onLoad={() =>
                        frame.current?.contentWindow?.postMessage({ kind: 'run', ...job }, '*')
                    }
                />
            )}
        </div>
    );
}

function DocumentCompilerBlock({
    props,
    language,
    source,
    meta,
    runtimePaths,
    pluginData,
}: {
    props: React.ComponentProps<typeof Original>;
    language: string;
    source: string;
    meta: string;
    runtimePaths: RuntimePaths;
    pluginData: RuntimePluginData;
}) {
    const spec = COMPILABLE_DEFAULTS[language];
    const path = parseAttr(meta, 'file') || parseAttr(meta, 'title') || spec.path;
    const isLatex = spec.compilerKey === 'latex';
    const isTypst = spec.compilerKey === 'typst';

    const engines = useMemo(() => {
        if (!isLatex) return [];
        const requested = parseList(parseAttr(meta, 'engine'));
        return requested.length ? requested : ['pdflatex'];
    }, [isLatex, meta]);

    const formats = useMemo(() => {
        const requested = parseList(parseAttr(meta, 'format'));
        return requested.length ? requested : [spec.defaultFormat];
    }, [meta, spec.defaultFormat]);

    const preferredCompiler = parseAttr(meta, 'compiler');
    const bundle = parseAttr(meta, 'bundle');
    const endpoint = isLatex && parseAttr(meta, 'endpoint');
    const profiles = isTypst ? parseList(parseAttr(meta, 'pdf')) : [];
    const [profile, setProfile] = useState(profiles[0]);
    const previewHeight = Number(parseAttr(meta, 'height') || parseAttr(meta, 'pdfheight') || 460);

    const [selectedEngine, setSelectedEngine] = useState(engines[0] || 'pdflatex');
    const [selectedFormat, setSelectedFormat] = useState(formats[0] || spec.defaultFormat);
    const [companionNames, setCompanionNames] = useState<string[]>([]);
    const [output, setOutput] = useState<{
        kind: 'pdf' | 'html' | 'svg';
        url?: string;
        text?: string;
        downloadName: string;
        compilerLabel: string;
    } | null>(null);
    const [logs, setLogs] = useState<string[]>([]);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const controllerRef = useRef<AbortController | null>(null);

    useEffect(() => {
        const sync = () => setCompanionNames([...getPageFiles(path).keys()]);
        sync();
        return subscribePageFiles(sync);
    }, [path]);

    useEffect(() => () => controllerRef.current?.abort(), []);
    useEffect(
        () => () => {
            if (output?.url) URL.revokeObjectURL(output.url);
        },
        [output],
    );

    const available = pluginData.ready && pluginData.compilers.includes(spec.compilerKey);

    async function runCompile(engineOverride?: string, formatOverride?: string, pdf = profile) {
        controllerRef.current?.abort();
        const controller = new AbortController();
        controllerRef.current = controller;
        const activeEngine = engineOverride ?? selectedEngine;
        const activeFormat = formatOverride ?? selectedFormat;

        setOutput(null);
        setBusy(true);
        setError('');
        setLogs([]);
        try {
            const api = await loadLyreLabsRuntime(runtimePaths);
            const files = getPageFiles(path);
            const options: Record<string, string | number | boolean> = {};
            if (isLatex) {
                const mapped = ENGINE_LABELS[activeEngine.toLowerCase()];
                options.engine = mapped ? mapped.engine : 'pdftex';
                if (bundle) options.bundle = bundle;
                if (endpoint) options.endpoint = endpoint;
            }
            if (isTypst && activeFormat === 'pdf' && pdf) {
                options.pdfStandard = pdf.replaceAll('+', ',');
            }
            const collectedLogs: string[] = [];
            const res = await api.compilers.compile({
                path,
                source,
                files,
                compiler: preferredCompiler,
                format: activeFormat,
                options,
                signal: controller.signal,
                log: (line) => {
                    collectedLogs.push(line);
                    if (collectedLogs.length <= 200) setLogs([...collectedLogs]);
                },
            });
            if (controller.signal.aborted) return;
            const mime = res.mime || res.blob?.type || '';
            const baseStem = path.replace(/\.[^.]+$/, '');
            if (activeFormat === 'svg' || mime.includes('svg')) {
                const svgText = res.blob ? await res.blob.text() : '';
                const url = res.blob ? URL.createObjectURL(res.blob) : undefined;
                setOutput({
                    kind: 'svg',
                    text: svgText,
                    url,
                    downloadName: `${baseStem}.svg`,
                    compilerLabel: res.compiler.label,
                });
            } else if (activeFormat.includes('html') || mime.includes('html')) {
                const htmlText = res.blob ? await res.blob.text() : '';
                const url = res.blob ? URL.createObjectURL(res.blob) : undefined;
                setOutput({
                    kind: 'html',
                    text: htmlText,
                    url,
                    downloadName: `${baseStem}.html`,
                    compilerLabel: res.compiler.label,
                });
            } else if (res.blob) {
                setOutput({
                    kind: 'pdf',
                    url: URL.createObjectURL(res.blob),
                    downloadName: `${baseStem}.pdf`,
                    compilerLabel: res.compiler.label,
                });
            }
        } catch (cause) {
            if (!controller.signal.aborted) setError(String(cause));
        } finally {
            if (controllerRef.current === controller) {
                controllerRef.current = null;
                setBusy(false);
            }
        }
    }

    const actionLabel = busy
        ? 'Cancel'
        : selectedFormat === 'pdf'
          ? 'Compile PDF'
          : `Compile ${FORMAT_LABELS[selectedFormat] || selectedFormat.toUpperCase()}`;

    return (
        <div className="runnable-code">
            <Original {...props} />
            <div className="code-run-toolbar lyre-runtime-toolbar">
                <div className="lyre-toolbar-meta">
                    <span>
                        {spec.label} · <code>{path}</code>
                    </span>
                    {bundle && <span className="lyre-pill">TeX Live {bundle}</span>}
                    {endpoint && <span className="lyre-pill">Packages from {endpoint}</span>}
                    {companionNames.map((name) => (
                        <span
                            key={name}
                            className="lyre-pill"
                            title="Included automatically from page context"
                        >
                            + {name}
                        </span>
                    ))}
                </div>
                <div className="lyre-toolbar-actions">
                    {engines.length > 1 && (
                        <div className="lyre-segmented" role="group" aria-label="LaTeX engine">
                            {engines.map((eng) => (
                                <button
                                    key={eng}
                                    type="button"
                                    aria-pressed={selectedEngine === eng}
                                    disabled={busy}
                                    onClick={() => {
                                        setSelectedEngine(eng);
                                        if (output) void runCompile(eng, selectedFormat);
                                    }}
                                >
                                    {ENGINE_LABELS[eng.toLowerCase()]?.label ?? eng}
                                </button>
                            ))}
                        </div>
                    )}
                    {selectedFormat === 'pdf' && profiles.length > 0 && (
                        <label className="lyre-pdf-standard">
                            PDF standard
                            <select
                                value={profile}
                                disabled={busy || profiles.length === 1}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    setProfile(value);
                                    if (output) void runCompile(undefined, undefined, value);
                                }}
                            >
                                {profiles.map((id) => (
                                    <option key={id} value={id}>
                                        {pdfLabel(id)}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    {formats.length > 1 && (
                        <div className="lyre-segmented" role="group" aria-label="Output format">
                            {formats.map((fmt) => (
                                <button
                                    key={fmt}
                                    type="button"
                                    aria-pressed={selectedFormat === fmt}
                                    disabled={busy}
                                    onClick={() => {
                                        setSelectedFormat(fmt);
                                        if (output) void runCompile(selectedEngine, fmt);
                                    }}
                                >
                                    {FORMAT_LABELS[fmt] ?? fmt.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    )}
                    {available ? (
                        <button
                            className="button button--primary button--sm"
                            type="button"
                            onClick={() => (busy ? controllerRef.current?.abort() : runCompile())}
                        >
                            {actionLabel}
                        </button>
                    ) : (
                        <span className="lyre-unavailable-note">
                            Open in LyreLabs to compile this example.
                        </span>
                    )}
                    {output?.url && (
                        <a
                            className="button button--secondary button--sm"
                            href={output.url}
                            download={output.downloadName}
                        >
                            Download
                        </a>
                    )}
                </div>
            </div>
            {error && (
                <pre className="code-output" role="alert">
                    {error}
                </pre>
            )}
            {output?.kind === 'pdf' && output.url && (
                <iframe
                    className="lyre-preview-frame"
                    width="100%"
                    height={previewHeight}
                    src={output.url}
                    title={`Compiled preview of ${path}`}
                />
            )}
            {output?.kind === 'html' && output.text && (
                <iframe
                    className="lyre-preview-frame lyre-preview-html"
                    width="100%"
                    height={previewHeight}
                    sandbox="allow-scripts"
                    srcDoc={output.text}
                    title={`Compiled HTML preview of ${path}`}
                />
            )}
            {output?.kind === 'svg' && output.text && (
                <div
                    className="lyre-preview-svg"
                    style={{ maxHeight: previewHeight }}
                    dangerouslySetInnerHTML={{ __html: output.text }}
                />
            )}
            {logs.length > 0 && (
                <details className="lyre-build-log">
                    <summary>Compiler log ({logs.length} lines)</summary>
                    <pre className="code-output">{logs.join('\n')}</pre>
                </details>
            )}
        </div>
    );
}

function LiveViewerBlock({
    props,
    language,
    source,
    meta,
    runtimePaths,
    pluginData,
}: {
    props: React.ComponentProps<typeof Original>;
    language: string;
    source: string;
    meta: string;
    runtimePaths: RuntimePaths;
    pluginData: RuntimePluginData;
}) {
    const requestedViewer = parseAttr(meta, 'viewer');
    const initialViewerId =
        requestedViewer && requestedViewer !== 'auto' ? requestedViewer : undefined;
    const filename =
        parseAttr(meta, 'file') ||
        parseAttr(meta, 'title') ||
        `sample.${language === 'bibtex' ? 'bib' : language || 'txt'}`;
    const height = Number(parseAttr(meta, 'height') || 400);
    const autoOpen = /\bopen\b/.test(meta);

    const [opened, setOpened] = useState(autoOpen);
    const [loading, setLoading] = useState(false);
    const [selectedViewer, setSelectedViewer] = useState<string | undefined>(initialViewerId);
    const [compatible, setCompatible] = useState<readonly LyreLabsViewerDescriptor[]>([]);
    const [viewerTitle, setViewerTitle] = useState(initialViewerId || 'LyreLabs Explore viewer');
    const [error, setError] = useState('');
    const hostRef = useRef<HTMLDivElement>(null);
    const mountedRef = useRef<LyreLabsMountedViewer | null>(null);

    useEffect(() => {
        if (!opened) return;
        const host = hostRef.current;
        if (!host) return;
        const controller = new AbortController();
        setLoading(true);
        setError('');
        ensureViewerStyles(runtimePaths);
        host.innerHTML = '';

        loadLyreLabsRuntime(runtimePaths)
            .then((api) =>
                api.viewers.mount({
                    host,
                    name: filename,
                    content: source,
                    viewerId: selectedViewer,
                    files: getPageFiles(filename),
                    signal: controller.signal,
                }),
            )
            .then((mounted) => {
                if (controller.signal.aborted) {
                    mounted.dispose();
                    return;
                }
                mountedRef.current = mounted;
                setCompatible(mounted.compatible);
                setSelectedViewer(mounted.descriptor.id);
                setViewerTitle(`${mounted.descriptor.name} (${mounted.descriptor.id})`);
                setLoading(false);
            })
            .catch((cause) => {
                if (!controller.signal.aborted) {
                    setError(String(cause));
                    setLoading(false);
                }
            });

        return () => {
            controller.abort();
            mountedRef.current?.dispose();
            mountedRef.current = null;
        };
    }, [opened, runtimePaths, filename, source, selectedViewer]);

    const available = pluginData.ready;

    return (
        <div className="runnable-code">
            <Original {...props} />
            <div className="code-run-toolbar lyre-runtime-toolbar">
                <div className="lyre-toolbar-meta">
                    <span>
                        LyreLabs viewer · <code>{selectedViewer || 'auto'}</code> ·{' '}
                        <code>{filename}</code>
                    </span>
                </div>
                <div className="lyre-toolbar-actions">
                    {opened && compatible.length > 1 && (
                        <div className="lyre-segmented" role="group" aria-label="Compatible viewers">
                            {compatible.map((desc) => (
                                <button
                                    key={desc.id}
                                    type="button"
                                    aria-pressed={selectedViewer === desc.id}
                                    onClick={() => setSelectedViewer(desc.id)}
                                >
                                    {desc.name}
                                </button>
                            ))}
                        </div>
                    )}
                    {available ? (
                        <button
                            className="button button--primary button--sm"
                            type="button"
                            onClick={() => setOpened((prev) => !prev)}
                        >
                            {opened ? 'Hide viewer' : 'Open in LyreLabs viewer'}
                        </button>
                    ) : (
                        <span className="lyre-unavailable-note">
                            Runtime assets are not staged in this documentation build.
                        </span>
                    )}
                </div>
            </div>
            {error && (
                <pre className="code-output" role="alert">
                    {error}
                </pre>
            )}
            {opened && (
                <div className="lyre-viewer-shell">
                    <div className="lyre-viewer-status">
                        {loading ? 'Loading LyreLabs viewport…' : viewerTitle}
                    </div>
                    <div
                        ref={hostRef}
                        className="lyre-viewer-host"
                        style={{ height: `${height}px` }}
                    />
                </div>
            )}
        </div>
    );
}

export default function Block(props: React.ComponentProps<typeof Original>) {
    const pluginData = usePluginData('lyrelabs-runtime', 'lyrelabs-runtime') as RuntimePluginData;
    const runtimePaths = useRuntimePaths();
    const language = (props.language || props.className?.replace('language-', '') || '').toLowerCase();
    const source = typeof props.children === 'string' ? props.children : '';
    const meta = props.metastring || '';

    // Register any titled/named snippet into the current page's virtual filesystem
    // so downstream compilers and viewers can include companion files (e.g. references.bib).
    const registeredPath = parseAttr(meta, 'file') || parseAttr(meta, 'title');
    useEffect(() => {
        if (source && registeredPath) {
            registerPageFile(registeredPath, source);
        }
    }, [source, registeredPath]);

    if (!source) return <Original {...props} />;

    // 1. Isolated JS/TS runner
    if (/(?:^|\s)run(?:\s|$)/.test(meta) && /^(js|javascript|ts|typescript)$/.test(language)) {
        return (
            <CodeRunner
                props={props}
                language={language}
                source={source}
                runtimePaths={runtimePaths}
            />
        );
    }

    // 2. Dynamic Explore / IDE viewer mount (auto-detects all compatible registered viewports)
    if (/(?:^|\s)(?:viewer(?:=\S+)?|preview)(?:\s|$)/.test(meta)) {
        return (
            <LiveViewerBlock
                props={props}
                language={language}
                source={source}
                meta={meta}
                runtimePaths={runtimePaths}
                pluginData={pluginData}
            />
        );
    }

    // 3. Document compiler / typesetter (LaTeX, Typst, AsciiDoc, Djot, Markdown, Quarto)
    const wantsCompile =
        /(?:^|\s)compile(?:\s|$)/.test(meta) ||
        /\bengine=/.test(meta) ||
        /\bformat=/.test(meta);
    if (wantsCompile && language in COMPILABLE_DEFAULTS) {
        return (
            <DocumentCompilerBlock
                props={props}
                language={language}
                source={source}
                meta={meta}
                runtimePaths={runtimePaths}
                pluginData={pluginData}
            />
        );
    }

    return <Original {...props} />;
}
