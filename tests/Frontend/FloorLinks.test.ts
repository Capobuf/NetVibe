import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { FloorLinks } from '../../resources/js/types/floor.ts';
import type {
    TopologyEdge,
    TopologyObservation,
} from '../../resources/js/types/topology.ts';

// Resolve the application's Vite alias for this Node test.
registerHooks({
    resolve(specifier, context, nextResolve) {
        return nextResolve(
            specifier.startsWith('@/')
                ? new URL(
                      `../../resources/js/${specifier.slice(2)}.ts`,
                      import.meta.url,
                  ).href
                : specifier,
            context,
        );
    },
});
const { floorLinks } = await import('../../resources/js/lib/floor-links.ts');

test('a MAC seen on a cabled port joins the cable, rack-internal cables are left out and unregistered MACs are summarized', () => {
    const cable = (id: string, target: number, cableId: number) =>
        ({
            id,
            kind: 'documented',
            source: 'device:1',
            target: `device:${target}`,
            a: {
                device_id: 1,
                interface_id: null,
                connector_id: 'c1',
                label: 'ether1',
            },
            b: {
                device_id: target,
                interface_id: null,
                connector_id: null,
                label: 'eth0',
            },
            protocols: [],
            evidence: [],
            stale: false,
            issues: [],
            cable_ids: [cableId],
        }) as unknown as TopologyEdge;
    const seen = (
        port: string,
        device_id: number | null,
        macs: string[],
        connector_id: string | null = null,
    ) =>
        ({
            key: `${port}-${device_id}`,
            port,
            connector_id,
            wireless: false,
            device_id,
            macs,
            sources: [
                {
                    vendor: 'mikrotik',
                    source: 'MikroTik',
                    seen_at: null,
                    stale: false,
                },
            ],
        }) as unknown as TopologyObservation;
    const links: FloorLinks = {
        edges: [cable('cable:7', 2, 7), cable('cable:8', 3, 8)],
        neighbors: {},
        observed: {
            1: [
                seen('ether1', 2, ['02:00:00:00:00:02'], 'c1'),
                seen('ether9', 4, ['02:00:00:00:00:04']),
                seen('ether5', null, ['a', 'b']),
                seen('ether6', null, ['c']),
                seen('ether5', null, ['d']),
            ],
        },
    };

    // Device 3 sits in the same rack as device 1: their cable is not a link of the rack.
    const { rows, hosts } = floorLinks(links, new Set([1, 3]));

    assert.deepEqual(
        rows.map((row) => [
            row.id,
            row.basis,
            row.local.port,
            row.peer.device_id,
            row.peer.port,
            row.sources.length,
        ]),
        [
            ['cable:7', 'C-7', 'ether1', 2, 'eth0', 1],
            ['observed:1:ether9-4', 'MAC sulla porta', 'ether9', 4, null, 1],
        ],
    );
    assert.deepEqual(hosts, [
        { device_id: 1, ports: ['ether5', 'ether6'], count: 4 },
    ]);
});
