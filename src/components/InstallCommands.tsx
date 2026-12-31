// src/components/InstallCommands.tsx
import CodeBlock from '@theme/CodeBlock';
import TabItem from '@theme/TabItem';
import Tabs from '@theme/Tabs';

export default function InstallCommands({ repository }: { repository: string }) {
    const desktop = repository === 'chelys';
    const suite = repository === 'lyrelabs';
    const clone = (name: string) => `git clone https://github.com/lyrelabs-app/${name}.git`;
    return (
        <Tabs groupId="package-manager">
            {['npm', 'pnpm', 'yarn', 'bun'].map(manager => {
                const install = manager === 'npm' ? 'npm ci' : manager + ' install';
                const run = (script: string) => `${manager} run ${script}`;
                const steps = suite
                    ? [run('install:apps'), run('build:full:apps'), run('preview:apps')]
                    : desktop
                      ? [install, `(cd server && ${install})`, run('dev')]
                      : [install, run('build'), run('preview')];
                return (
                    <TabItem key={manager} value={manager} label={manager}>
                        <CodeBlock language="bash">
                            {[
                                ...(desktop ? [clone('core')] : []),
                                clone(repository),
                                'cd ' + repository,
                                ...steps,
                            ].join('\n')}
                        </CodeBlock>
                    </TabItem>
                );
            })}
        </Tabs>
    );
}
