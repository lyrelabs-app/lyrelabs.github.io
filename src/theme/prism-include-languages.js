// src/theme/prism-include-languages.js

import includeLanguages from '@theme-original/prism-include-languages';

export default function includeGuideLanguages(Prism) {
    const previous = globalThis.Prism;
    try {
        includeLanguages(Prism);
        // Both extensions register on the Prism instance used by the code block renderer.
        globalThis.Prism = Prism;
        require('prismjs-bibtex');
        require('./prism-typst');
        Prism.languages.quarto = Prism.languages.markdown;
    } finally {
        if (previous === undefined) delete globalThis.Prism;
        else globalThis.Prism = previous;
    }
}
