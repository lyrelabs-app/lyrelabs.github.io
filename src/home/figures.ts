// src/home/figures.ts
// Use the same Plotly file format as a saved Explore figure.
export function figure(id: 'waves' | 'lorenz', dark: boolean, wavelength: number, height: number) {
    const axis = { visible: false };
    const layout = {
        height,
        margin: { l: 0, r: 0, t: 0, b: 0 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        showlegend: false,
    };
    const content = id === 'waves'
        ? { data: [waves(wavelength, dark)], layout: { ...layout, xaxis: axis, yaxis: { ...axis, scaleanchor: 'x' } } }
        : {
            data: lorenz(dark),
            layout: {
                ...layout,
                xaxis: { ...axis, range: [-22, 22] },
                yaxis: { ...axis, range: [0, 50], scaleanchor: 'x', scaleratio: 1 },
            },
        };
    return { name: id + '.plotly.json', content: JSON.stringify(content) };
}

// Instantaneous displacement of two in-phase circular waves. A finite source
// radius keeps the amplitude bounded at the two emitters.
function waves(wavelength: number, dark: boolean) {
    const wave = (distance: number) =>
        Math.cos((2 * Math.PI * distance) / wavelength) / Math.sqrt(distance + 10);
    const z = Array.from({ length: 168 }, (_, j) =>
        Array.from({ length: 276 }, (_, i) => {
            const x = (i - 137.5) * 2.2;
            const y = (j - 83.5) * 2.2;
            return +(
                wave(Math.hypot(x - 84, y)) + wave(Math.hypot(x + 84, y))
            ).toFixed(4);
        }),
    );
    const colours = dark
        ? ['#886aff', '#1c6abe', '#0b1926', '#02aabf', '#95f9e4']
        : ['#4237ae', '#6798ea', '#e9f2fa', '#40c7c9', '#026d83'];
    return {
        type: 'heatmap', name: '', z, zmin: -0.23, zmax: 0.23, showscale: false,
        colorscale: colours.map((colour, i) => [i / (colours.length - 1), colour]),
        hovertemplate: 'Displacement %{z:.3f}',
    };
}

// Fourth-order Runge–Kutta integration of the Lorenz system, projected onto x and z.
function lorenz(dark: boolean) {
    const rate = ([x, y, z]: number[]) => [10 * (y - x), x * (28 - z) - y, x * y - 8 * z / 3];
    let point = [1, 1, 1];
    const step = (k: number[], dt: number) => point.map((v, i) => v + dt * k[i]);
    const dt = 0.005;
    function advance() {
        const a = rate(point);
        const b = rate(step(a, dt / 2));
        const c = rate(step(b, dt / 2));
        const d = rate(step(c, dt));
        point = step(a.map((v, j) => v + 2 * (b[j] + c[j]) + d[j]), dt / 6);
    }
    // Omit the approach from the initial state. Join consecutive time
    // intervals at a shared endpoint so the colour changes leave no gaps.
    for (let i = 0; i < 20 / dt; i++) advance();
    return Array.from({ length: 40 }, (_, band) => {
        const x = [point[0]], z = [point[2]];
        for (let i = 0; i < 300; i++) {
            advance();
            x.push(point[0]);
            z.push(point[2]);
        }
        return {
            type: 'scatter', mode: 'lines', x, y: z, name: '', opacity: 0.88,
            line: { width: 1.25, color: `hsl(${269 - 2.6 * band},87%,${dark ? 64 : 38}%)` },
            hovertemplate: 'x = %{x:.2f} · z = %{y:.2f}',
        };
    });
}
