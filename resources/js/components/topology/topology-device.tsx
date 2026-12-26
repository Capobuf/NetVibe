import { Group } from 'react-konva';
import {
    DevicePlate,
    DeviceTile,
} from '@/components/devices/device-placeholder';
import { PanelScene } from '@/components/hardware-editor/panel-scene';
import {
    boundsOf,
    imageBounds,
    portBounds,
} from '@/lib/hardware-editor/document';
import { NODE_WIDTH } from '@/lib/topology-layout';
import type { TopologyModel } from '@/types/topology';

export function TopologyDevice({
    model,
    images,
    dark,
    zoom,
    known,
    label,
    selectedPortId,
    physicalSize,
}: {
    model?: TopologyModel;
    images: Record<string, HTMLImageElement>;
    dark: boolean;
    zoom: number;
    known: boolean;
    /** Written on the device where it has no drawing and is shown in its rack. */
    label: string;
    selectedPortId?: string;
    physicalSize?: { width: number; height: number };
}) {
    const panel = model?.panel;
    const front = panel?.faces.front;
    const selectedFace =
        panel &&
        Object.values(panel.faces).find((face) =>
            face.ports.some((port) => port.id === selectedPortId),
        );
    const face =
        selectedFace ??
        (panel &&
        front &&
        (!front.shellState.hidden ||
            front.ports.some((p) => !p.hidden) ||
            (front.image && !front.image.hidden))
            ? front
            : panel?.faces.rear);
    if (panel && face) {
        const box = boundsOf([
            panel.shell,
            ...face.ports
                .filter((p) => !p.hidden || p.id === selectedPortId)
                .map(portBounds),
            ...(face.image && !face.image.hidden && !face.image.clip
                ? [imageBounds(face.image)]
                : []),
        ]);
        const scale = Math.min(
            (physicalSize?.width ?? NODE_WIDTH - 36) / Math.max(1, box.width),
            (physicalSize?.height ?? 64) / Math.max(1, box.height),
        );
        return (
            <Group
                x={
                    ((physicalSize?.width ?? NODE_WIDTH) - box.width * scale) /
                        2 -
                    box.x * scale
                }
                y={
                    physicalSize
                        ? physicalSize.height - (box.height + box.y) * scale
                        : 44 - (box.height * scale) / 2 - box.y * scale
                }
                scaleX={scale}
                scaleY={scale}
                listening={false}
            >
                <PanelScene
                    shell={panel.shell}
                    face={face}
                    images={Object.fromEntries(
                        Object.entries(model!.assetUrls)
                            .filter(([, url]) => images[url])
                            .map(([id, url]) => [id, images[url]]),
                    )}
                    dark={dark}
                    zoom={scale * zoom}
                    selectedPortId={selectedPortId}
                />
            </Group>
        );
    }
    if (physicalSize)
        return <DevicePlate {...physicalSize} label={label} dark={dark} />;
    return (
        <Group x={NODE_WIDTH / 2} y={44}>
            <DeviceTile known={known} dark={dark} />
        </Group>
    );
}
