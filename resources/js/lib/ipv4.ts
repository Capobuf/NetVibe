export function ipv4Number(value: string): number | null {
    if (!/^(0|[1-9]\d{0,2})(\.(0|[1-9]\d{0,2})){3}$/.test(value)) return null;
    const octets = value.split('.').map(Number);
    if (octets.some((octet) => octet > 255)) return null;
    return octets.reduce((address, octet) => address * 256 + octet, 0);
}

/** Whether the address is a usable host of the subnet, as the server decides: no network or broadcast address up to /30. */
export function ipv4IsHost(cidr: string, ip: string): boolean {
    const [network, prefix] = cidr.split('/');
    const first = ipv4Number(network)!;
    const last = first + 2 ** (32 - Number(prefix)) - 1;
    const address = ipv4Number(ip);
    // A /31 and a /32 have no network or broadcast address to set aside.
    const edge = last - first > 1 ? 1 : 0;
    return (
        address !== null && address >= first + edge && address <= last - edge
    );
}

/** «10.0.0.1 – 254» while only the last octet changes; both whole addresses in a wider range. */
export function ipv4RangeLabel(first: string, last: string): string {
    if (first === last) return first;
    const prefix = first.slice(0, first.lastIndexOf('.') + 1);
    return `${first} – ${last.startsWith(prefix) ? last.slice(prefix.length) : last}`;
}

export function ipv4RangeSummary(cidr: string, startIp: string, endIp: string) {
    const [network, prefix] = cidr.split('/');
    const networkStart = ipv4Number(network)!;
    const total = 2 ** (32 - Number(prefix));
    const start = ipv4Number(startIp);
    const end = ipv4Number(endIp);

    if (
        start === null ||
        end === null ||
        start > end ||
        start < networkStart ||
        end >= networkStart + total
    )
        return null;

    return {
        count: end - start + 1,
        total,
        offset: ((start - networkStart) / total) * 100,
    };
}
