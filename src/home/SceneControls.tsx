// src/home/SceneControls.tsx
import React, { useCallback, useEffect, useState } from 'react';
import type { LyreLabsMountedViewer } from '../generated/plugins/core/plugins/lyrelabs-runtime/runtime';

type Pick = { kind: 'link' | 'annotation'; id: string } | null;
type Viewer = LyreLabsMountedViewer | undefined;

// Angles are offsets from the assembled pose. The two opposing fingers
// each travel half the displayed jaw opening.
const joints = [
    { name: 'yaw', label: 'Base', links: ['base', 'turntable'], min: -60, max: 60 },
    { name: 'shoulder', label: 'Shoulder', links: ['upper'], min: -12, max: 12 },
    { name: 'elbow', label: 'Elbow', links: ['forearm'], min: -20, max: 20 },
    { name: 'wrist', label: 'Wrist', links: ['wrist'], min: -25, max: 25 },
    { name: 'grip', label: 'Gripper', links: ['palm', 'jaw-left', 'jaw-right'], min: 0, max: 80 },
];
type Joint = typeof joints[number];

// Keep the pose across slides. Only the highlight belongs to the mounted scene.
export function useArmPose() {
    const [joint, setJoint] = useState(joints[2]);
    const [values, setValues] = useState<Record<string, number>>({ grip: 48 });
    return { joint, setJoint, values, setValues };
}

export function ArmControls({ viewer, pose }: { viewer: Viewer; pose: ReturnType<typeof useArmPose> }) {
    const { joint, setJoint, values, setValues } = pose;
    const [focus, setFocus] = useState<Joint>();
    const choose = useCallback((part?: Joint) => {
        setFocus(part);
        if (part) setJoint(part);
    }, [setJoint]);
    const inspect = useCallback((pick: Pick) => {
        choose(pick ? joints.find((item) => item.links.includes(pick.id)) : undefined);
    }, [choose]);
    useEffect(() => {
        if (!focus) return;
        const clear = (event: PointerEvent) => {
            if (event.target instanceof Element && !event.target.closest('.lab-joint, .lab-demo-stage canvas'))
                setFocus(undefined);
        };
        const escape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setFocus(undefined);
        };
        document.addEventListener('pointerdown', clear);
        document.addEventListener('keydown', escape);
        return () => {
            document.removeEventListener('pointerdown', clear);
            document.removeEventListener('keydown', escape);
        };
    }, [focus]);
    useEffect(() => {
        const parameters = Object.fromEntries(joints.map(({ name }) => [
            'joint:' + name,
            (values[name] ?? 0) * (name === 'grip' ? 1 / 2000 : Math.PI / 180),
        ]));
        viewer?.update({ previewParameters: parameters, onInspect: inspect, focusedLinks: focus?.links });
    }, [viewer, inspect, focus, values]);
    const value = values[joint.name] ?? 0;
    const text = value + (joint.name === 'grip' ? ' mm' : '°');
    return (
        <div className="lab-joint">
            <select aria-label="Robot joint" value={joint.name}
                onChange={(event) => choose(joints[event.currentTarget.selectedIndex])}>
                {joints.map(({ name, label }) => <option key={name} value={name}>{label}</option>)}
            </select>
            <input type="range" min={joint.min} max={joint.max} value={value}
                aria-label={joint.label} aria-valuetext={text}
                onChange={(event) => setValues({ ...values, [joint.name]: event.currentTarget.valueAsNumber })} />
            <output>{text}</output>
        </div>
    );
}

export type Measurement = { id: string; label: string };

export function ProteinControls({ viewer, marks }: { viewer: Viewer; marks: Measurement[] }) {
    const [selection, select] = useState('');
    const inspect = useCallback((pick: Pick) => select(pick?.id ?? ''), []);
    useEffect(() => {
        viewer?.update({ onInspect: inspect, selectedIds: selection ? [selection] : [] });
    }, [viewer, inspect, selection]);
    return (
        <select aria-label="Disulfide bridge" value={selection} onChange={(event) => select(event.target.value)}>
            <option value="">All disulfide bridges</option>
            {marks.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
        </select>
    );
}
