// src/theme/Logo/index.tsx
import Head from '@docusaurus/Head';
import { useColorMode, useThemeConfig } from '@docusaurus/theme-common';
import Logo from '@theme-original/Logo';
import type { Props } from '@theme/Logo';

export default function AppLogo(props: Props) {
    const { colorMode } = useColorMode();
    const { logo } = useThemeConfig().navbar;
    return (
        <>
            {logo?.srcDark && (
                <Head>
                    <link rel="icon" href={colorMode === 'dark' ? logo.srcDark : logo.src} />
                </Head>
            )}
            <Logo {...props} />
        </>
    );
}
