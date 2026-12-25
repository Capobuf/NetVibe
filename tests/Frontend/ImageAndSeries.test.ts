import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { FloorItem } from '../../resources/js/types/floor.ts';

// Resolve the application's Vite alias and extensionless imports for this Node test.
registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier.startsWith('@/'))
            specifier = new URL(
                `../../resources/js/${specifier.slice(2)}.ts`,
                import.meta.url,
            ).href;
        else if (/^\.{1,2}\/[^.]+$/.test(specifier)) specifier += '.ts';
        return nextResolve(specifier, context);
    },
});
const { imageDimensions } =
    await import('../../resources/js/lib/hardware-editor/storage.ts');
const { nextName, restack, scaleBarLength } =
    await import('../../resources/js/lib/floor-plan.ts');

const ascii = (text: string) => [...text].map((char) => char.charCodeAt(0));
const image = (type: string, bytes: number[]) =>
    new Blob([new Uint8Array(bytes)], { type });
// 800 × 600 in each format's own header layout.
const png = [
    137,
    ...ascii('PNG'),
    13,
    10,
    26,
    10,
    0,
    0,
    0,
    13,
    ...ascii('IHDR'),
    ...[0, 0, 3, 32],
    ...[0, 0, 2, 88],
];
const jpeg = [
    ...[255, 216],
    // An APP0 segment comes before the frame header and must be skipped.
    ...[255, 224, 0, 4, 0, 0],
    ...[255, 192, 0, 17, 8],
    ...[2, 88],
    ...[3, 32],
    ...new Array(12).fill(0),
];
const webp = (flags: number) => [
    ...ascii('RIFF'),
    ...[22, 0, 0, 0],
    ...ascii('WEBPVP8X'),
    ...[10, 0, 0, 0],
    ...[flags, 0, 0, 0],
    ...[31, 3, 0],
    ...[87, 2, 0],
];

test('image dimensions are read from PNG, JPEG and WebP headers', async () => {
    const size = { width: 800, height: 600 };
    assert.deepEqual(await imageDimensions(image('image/png', png)), size);
    assert.deepEqual(await imageDimensions(image('image/jpeg', jpeg)), size);
    assert.deepEqual(await imageDimensions(image('image/webp', webp(0))), size);
});

test('oversized, animated, unreadable and unsupported images are refused before decoding', async () => {
    const huge = [...png];
    huge.splice(16, 4, 0, 0, 32, 1);
    await assert.rejects(
        imageDimensions(image('image/png', huge)),
        /Risoluzione troppo alta/,
    );
    await assert.rejects(
        imageDimensions(image('image/webp', webp(2))),
        /non animata/,
    );
    await assert.rejects(
        imageDimensions(image('image/jpeg', png.slice(0, 10))),
        /non leggibile/,
    );
    await assert.rejects(
        imageDimensions(image('image/gif', png)),
        /PNG, JPEG o WebP/,
    );
});

test('the next name continues the series and skips names already taken', () => {
    assert.equal(nextName('AP-01', new Set()), 'AP-02');
    assert.equal(nextName('Presa 1.12', new Set(['presa 1.13'])), 'Presa 1.14');
    assert.equal(nextName('Stampante', new Set()), 'Stampante 2');
    assert.equal(nextName('SW-09', new Set()), 'SW-10');
});

test('restacking moves one item and leaves the list alone at its limits', () => {
    const item = (device_id: number) => ({ device_id, rack_id: null });
    const items = [item(1), item(2), item(3)] as FloorItem[];
    const order = (list: FloorItem[]) => list.map((entry) => entry.device_id);
    assert.deepEqual(order(restack(items, 'd-1', 'front')), [2, 3, 1]);
    assert.deepEqual(order(restack(items, 'd-3', 'backward')), [1, 3, 2]);
    assert.equal(restack(items, 'd-3', 'forward'), items);
    assert.equal(restack(items, 'd-9', 'back'), items);
});

test('the scale bar is the first round length drawn at least 60 pixels long', () => {
    assert.equal(scaleBarLength(100), 1);
    assert.equal(scaleBarLength(30), 2);
    assert.equal(scaleBarLength(0.001), 5000);
});
