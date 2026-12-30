// src/home/Membrane.tsx
import React, { useState } from 'react';

const modes = [
    [1, 1],
    [2, 2],
    [3, 2],
    [4, 3],
];
const divisions = 48;

// Project the normal modes of a square membrane with all four edges fixed.
function surface(m: number, n: number) {
    const rows = Array.from({ length: divisions + 1 }, (_, j) =>
        Array.from({ length: divisions + 1 }, (_, i) => {
            const u = i / divisions,
                v = j / divisions;
            const z = Math.sin(m * Math.PI * u) * Math.sin(n * Math.PI * v);
            const x = 315 + 406 * (u - 0.5) + 198 * (v - 0.5);
            const y = 201 + 200 * (v - 0.5) - 103 * (u - 0.5) - z * 94;
            return x.toFixed(1) + ',' + y.toFixed(1);
        }),
    );
    return rows.slice(1).map((row, j) => {
        const previous = rows[j];
        const outline = [...previous, ...[...row].reverse()].join(' ');
        const mesh = row.map((point, i) => 'M' + previous[i] + 'L' + point).join('');
        return <path key={j} d={'M' + outline + 'Z' + mesh} />;
    });
}

export default function Membrane() {
    const [selected, select] = useState(2);
    const [m, n] = modes[selected];
    return (
        <figure className="membrane">
            <svg
                viewBox="0 0 630 398"
                role="img"
                aria-label={`Square membrane with ${m} by ${n} vibrating regions`}
            >
                <defs>
                    <linearGradient
                        id="wave"
                        x2="0"
                        y2="1"
                        gradientUnits="userSpaceOnUse"
                        gradientTransform="translate(0 25) scale(350)"
                    >
                        <stop stopColor="#8af4ef" />
                        <stop offset=".32" stopColor="#33b8ee" />
                        <stop offset=".62" stopColor="#2464c0" />
                        <stop offset="1" stopColor="#132d67" />
                    </linearGradient>
                </defs>
                <g fill="url(#wave)" stroke="#0b294c" strokeWidth=".72" strokeLinejoin="round">
                    {surface(m, n)}
                </g>
            </svg>
            <figcaption>
                <span>Membrane mode</span>
                <div role="group" aria-label="Vibration mode">
                    {modes.map(([x, y], i) => (
                        <button
                            type="button"
                            key={i}
                            aria-pressed={i === selected}
                            onClick={() => select(i)}
                        >
                            {x} × {y}
                        </button>
                    ))}
                </div>
            </figcaption>
        </figure>
    );
}
