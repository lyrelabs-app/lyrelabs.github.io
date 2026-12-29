// src/theme/MDXComponents.tsx
import MDXComponents from '@theme-original/MDXComponents';

import {
    Screenshot,
    Walkthrough,
    WalkthroughGallery,
    WorkspaceCarousel,
} from '../components/GuideMedia';
import PaletteGallery from '../components/PaletteGallery';
import PlotlyChart from '../components/PlotlyChart';
import UIPath from '../components/UIPath';
import LyreLabsViewer from '../generated/plugins/core/plugins/lyrelabs-runtime/Viewer';

export default {
    ...MDXComponents,
    LyreLabsViewer,
    PaletteGallery,
    PlotlyChart,
    Screenshot,
    Walkthrough,
    WalkthroughGallery,
    WorkspaceCarousel,
    UIPath,
};
