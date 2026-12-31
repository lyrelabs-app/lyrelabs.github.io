// src/home/tools.ts
export type Tool = {
    app: string;
    name: string;
    mark: string;
    summary: string;
    description: string;
    repository: string;
    documentation?: string;
    npm?: string;
    upstream?: string;
    experimental?: boolean;
};

export const tools: Tool[] = [
    {
        app: 'texlyre',
        name: 'BibEditor',
        mark: 'Bᵀ',
        summary: 'Format BibTeX entries',
        description:
            'Sort fields, align values and clean up a bibliography. BibEditor is a fork of BibTeX Tidy.',
        repository: 'TeXlyre/bib-editor',
        npm: 'bib-editor',
        upstream: 'bibtex-tidy',
    },
    {
        app: 'texlyre',
        name: 'BusyTeX',
        mark: 'TₑX',
        summary: 'Compile LaTeX in the browser',
        description: 'Build PDFs with pdfLaTeX, XeLaTeX or LuaLaTeX using TeX Live packages.',
        repository: 'TeXlyre/texlyre-busytex',
        npm: 'texlyre-busytex',
    },
    {
        app: 'texlyre',
        name: 'CodeMirror LaTeX',
        mark: '{ }',
        summary: 'Edit LaTeX source',
        description: 'Add LaTeX syntax highlighting and language support to a CodeMirror 6 editor.',
        repository: 'TeXlyre/codemirror-lang-latex',
        npm: 'codemirror-lang-latex',
    },
    {
        app: 'texlyre',
        name: 'CodeMirror BibTeX',
        mark: '@',
        summary: 'Edit bibliography files',
        description: 'Highlight entry types, citation keys and fields in CodeMirror 6.',
        repository: 'TeXlyre/codemirror-lang-bib',
        npm: 'codemirror-lang-bib',
    },
    {
        app: 'texlyre',
        name: 'Wasm LaTeX Tools',
        mark: 'W',
        summary: 'Process TeX files locally',
        description: 'Use WebAssembly builds of TeX utilities in a browser project.',
        repository: 'TeXlyre/wasm-latex-tools',
        npm: 'wasm-latex-tools',
    },
    {
        app: 'texlyre',
        name: 'Visual Markup',
        mark: 'Aa',
        summary: 'Preview markup while editing',
        description: 'Show formatted text in CodeMirror while keeping the LaTeX source editable.',
        repository: 'TeXlyre/codemirror-visual-markup',
        experimental: true,
    },
    {
        app: 'texlyre',
        name: 'Vector PDF Converter',
        mark: '◇',
        summary: 'Convert vector graphics',
        description: 'Create PDF figures from vector artwork in your browser.',
        repository: 'TeXlyre/vector-pdf-converter',
        npm: 'vector-pdf-converter',
        experimental: true,
    },
    {
        app: 'texlyre',
        name: 'TeXlyre Templates',
        mark: '▤',
        summary: 'Start a new document',
        description: 'Choose a LaTeX or Typst project and edit its source files.',
        repository: 'TeXlyre/texlyre-templates',
    },
    {
        app: 'codelyre',
        name: 'xOctave Wasm',
        mark: 'Ω',
        summary: 'Run GNU Octave',
        description: 'Run numerical scripts and matrix calculations with the browser build of GNU Octave.',
        repository: 'lyrelabs-app/xoctave-wasm',
    },
    {
        app: 'codelyre',
        name: 'Julia Wasm',
        mark: '∴',
        summary: 'Run Julia in the browser',
        description: 'Evaluate Julia expressions and scripts in a WebAssembly worker.',
        repository: 'lyrelabs-app/julia-wasm',
        documentation: '/docs/developer/execution/',
        experimental: true,
    },
    {
        app: 'codelyre',
        name: 'webR Wasm',
        mark: 'R',
        summary: 'Analyse data with R',
        description: 'Run R code in a browser session using WebAssembly.',
        repository: 'lyrelabs-app/webr-wasm',
    },
    {
        app: 'shared',
        name: 'Indicant',
        mark: '◎',
        summary: 'Discover collaboration rooms',
        description: 'Find matching rooms through a signalling server using a shared key.',
        repository: 'TeXlyre/indicant',
        npm: 'indicant',
    },
    {
        app: 'shared',
        name: 'Chelys Recipes',
        mark: '⌘',
        summary: 'Connect desktop tools',
        description: 'Install language servers, typesetters and other tools on a Chelys host.',
        repository: 'lyrelabs-app/chelys-recipes',
        documentation: '/docs/user/chelys-services/',
    },
];
