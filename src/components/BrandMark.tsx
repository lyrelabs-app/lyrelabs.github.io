// src/components/BrandMark.tsx
import { useColorMode, useThemeConfig } from '@docusaurus/theme-common';
import useBaseUrl from '@docusaurus/useBaseUrl';
import React from 'react';

export default function BrandMark({ size }: { size: number }) {
    const { colorMode } = useColorMode();
    const { logo } = useThemeConfig().navbar;
    const src = useBaseUrl((colorMode === 'dark' && logo?.srcDark) || logo?.src || '');
    return logo ? <img src={src} width={size} height={size} alt="" /> : null;
}
