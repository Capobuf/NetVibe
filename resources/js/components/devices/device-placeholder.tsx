import { Group, Line, Rect, Text } from 'react-konva';

// Neutral theme tokens as plain values: canvas shapes cannot read CSS variables.
const palette = (dark: boolean) =>
    dark
        ? {
              top: '#303030',
              bottom: '#222222',
              border: '#404040',
              ink: '#e5e5e5',
          }
        : {
              top: '#ffffff',
              bottom: '#f5f5f5',
              border: '#d4d4d4',
              ink: '#404040',
          };

/** The «Dispositivi» icon of the sidebar (lucide Monitor), centred on its origin. */
function DeviceGlyph({
    x,
    y,
    size,
    color,
}: {
    x: number;
    y: number;
    size: number;
    color: string;
}) {
    const stroke = {
        stroke: color,
        strokeWidth: 1.75,
        lineCap: 'round',
    } as const;
    return (
        <Group
            x={x}
            y={y}
            offsetX={12}
            offsetY={12}
            scaleX={size / 24}
            scaleY={size / 24}
        >
            <Rect
                x={2}
                y={3}
                width={20}
                height={14}
                cornerRadius={2}
                {...stroke}
            />
            <Line points={[12, 17, 12, 21]} {...stroke} />
            <Line points={[8, 21, 16, 21]} {...stroke} />
        </Group>
    );
}

/** Diagram node of a device without a drawing of its model; hollow and dashed when it is not in the inventory. */
export function DeviceTile({ known, dark }: { known: boolean; dark: boolean }) {
    const colors = palette(dark);
    const size = 64;
    return (
        <Group offsetX={size / 2} offsetY={size / 2} listening={false}>
            <Rect
                width={size}
                height={size}
                cornerRadius={16}
                fillLinearGradientStartPoint={{ x: 0, y: 0 }}
                fillLinearGradientEndPoint={{ x: 0, y: size }}
                fillLinearGradientColorStops={
                    known ? [0, colors.top, 1, colors.bottom] : undefined
                }
                stroke={known ? colors.border : dark ? '#737373' : '#a3a3a3'}
                strokeWidth={known ? 1 : 1.5}
                dash={known ? undefined : [5, 5]}
            />
            {known ? (
                <DeviceGlyph
                    x={size / 2}
                    y={size / 2}
                    size={32}
                    color={colors.ink}
                />
            ) : (
                <Text
                    width={size}
                    height={size}
                    text="?"
                    align="center"
                    verticalAlign="middle"
                    fontSize={28}
                    fontFamily="Instrument Sans, sans-serif"
                    fill={dark ? '#a3a3a3' : '#737373'}
                />
            )}
        </Group>
    );
}

/** Front plate of a device without a drawing of its model, as large as the space it takes in the rack. */
export function DevicePlate({
    width,
    height,
    label,
    dark,
}: {
    width: number;
    height: number;
    label: string;
    dark: boolean;
}) {
    const colors = palette(dark);
    return (
        <Group listening={false}>
            <Rect
                x={1}
                y={1}
                width={width - 2}
                height={height - 2}
                cornerRadius={4}
                fillLinearGradientStartPoint={{ x: 0, y: 0 }}
                fillLinearGradientEndPoint={{ x: 0, y: height }}
                fillLinearGradientColorStops={[0, colors.top, 1, colors.bottom]}
                // Stronger than on the tile: here the edge separates it from the units around it.
                stroke={dark ? '#525252' : '#a3a3a3'}
                strokeWidth={1}
            />
            <DeviceGlyph
                x={Math.min(26, width / 2)}
                y={height / 2}
                size={24}
                color={colors.ink}
            />
            {width > 90 && (
                <Text
                    x={48}
                    width={width - 60}
                    height={height}
                    text={label}
                    verticalAlign="middle"
                    fontSize={16}
                    fontFamily="Instrument Sans, sans-serif"
                    fontStyle="bold"
                    fill={colors.ink}
                    wrap="none"
                    ellipsis
                />
            )}
        </Group>
    );
}
