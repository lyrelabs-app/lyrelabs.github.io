// src/components/PaletteGallery.tsx
import React, { type CSSProperties } from 'react';

import palettes from '../generated/palettes.json';
import styles from './PaletteGallery.module.css';

export default function PaletteGallery() {
    return (
        <div className={styles.grid}>
            {palettes.map(({ id, displayName, colours }) => (
                <figure key={id} className={styles.sample} style={Object.fromEntries(
                    Object.entries(colours).map(([name, colour]) => ['--preview-' + name, colour]),
                ) as CSSProperties}>
                    <figcaption>{displayName}</figcaption>
                    <div className={styles.workspace}>
                        <div className={styles.sidebar}><b>Explore</b>Sessions<br />Flows</div>
                        <div className={styles.panel}>
                            <strong>Microphone</strong>
                            <svg aria-hidden="true" viewBox="0 0 180 44">
                                <path d="M0 22h16l3-6 6 11 3-5h10l4-15 5 33 6-37 5 33 4-22 5 14 5-6h16l4-9 5 16 4-7h10l4-18 5 34 6-26 4 16 6-6h44" />
                            </svg>
                            <span>Record</span>
                        </div>
                    </div>
                    <details>
                        <summary>{id}</summary>
                        {Object.entries(colours).map(([key, value]) => (
                            <div key={key} className={styles.token}>
                                <i style={{ background: value }} />--{key}<span>{value}</span>
                            </div>
                        ))}
                    </details>
                </figure>
            ))}
        </div>
    );
}
