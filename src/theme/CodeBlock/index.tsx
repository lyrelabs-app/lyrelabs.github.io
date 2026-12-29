// src/theme/CodeBlock/index.tsx

import Original from '@theme-original/CodeBlock';
import type React from 'react';

import renderers from '../../generated/code-blocks';
import RuntimeBlock from '../../generated/plugins/core/plugins/lyrelabs-runtime/Block';

type Props = React.ComponentProps<typeof Original>;
const blocks: Record<string, React.ComponentType<Props>> = renderers;
const RUNTIME_META = /(?:^|\s)(?:viewer(?:=\S+)?|preview|compile|run|engine=|format=|title=|file=)/;

export default function CodeBlock(props: Props) {
    const language = (props.language || props.className?.replace('language-', '') || '').toLowerCase();
    const meta = props.metastring || '';
    if (Object.hasOwn(blocks, language)) {
        const Block = blocks[language];
        return <Block {...props} />;
    }
    if (RUNTIME_META.test(meta)) {
        return <RuntimeBlock {...props} />;
    }
    return <Original {...props} />;
}
