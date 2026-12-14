// Build once in the same 800 × 950 coordinate space as the roads and forts.
const territories = (() => {
    const width = 800, height = 950;
    const seaPost = 46;
    const colors = { goguryeo: '#ff4137', baekje: '#2985ff', silla: '#ffce24', neutral: '#ffe8ae' };
    const ctx = document.getElementById('territory').getContext('2d');
    const regions = new Map();
    const borders = new Map();
    let previous = '';

    // Three smooth shears bend shared boundaries without folding the plane.
    // Transform both sites and samples, keeping each fort inside its own district.
    function districtPoint(x, y) {
        x += 5 * Math.sin(y / 30) + 1.1 * Math.sin(y / 8.3);
        y += 6 * Math.sin(x / 26) + 1.4 * Math.sin(x / 10);
        x += 3 * Math.cos(y / 18) + .6 * Math.cos(y / 6);
        return { x, y };
    }

    const ids = new Int16Array(width * height).fill(-1);
    const corners = [];
    let lastOwners = '';

    function build(nodes) {
        const sites = nodes.filter(n => n.id !== seaPost)
            .map(({ id, x, y }) => ({ id, ...districtPoint(x, y) }));
        coast.forEach((row, y) => {
            for (let i = 0; i < row.length; i += 2) {
                for (let x = row[i]; x < row[i+1]; x++) {
                    const point = districtPoint(x, y);
                    let a, b, c, first = Infinity, second = Infinity, third = Infinity;
                    for (const city of sites) {
                        const d = (city.x-point.x)**2 + (city.y-point.y)**2;
                        if (d >= third) continue;
                        if (d < first) {
                            third = second; c = b;
                            second = first; b = a;
                            first = d; a = city.id;
                        } else if (d < second) {
                            third = second; c = b;
                            second = d; b = city.id;
                        } else {
                            third = d; c = city.id;
                        }
                    }
                    const index = y * width + x;
                    ids[index] = a;
                    // Round a protruding corner only where two neighbors together
                    // outweigh the closest fort. Never displace the fort itself.
                    const radius = 12;
                    const distance = Math.sqrt(first);
                    if (distance > radius && Math.exp((distance - Math.sqrt(second)) / radius)
                            + Math.exp((distance - Math.sqrt(third)) / radius) > 1) {
                        corners.push({ index, a, b, c });
                    }
                }
            }
        });
    }

    function rebuildPaths(nodes, owners) {
        for (const { index, a, b, c } of corners) {
            const neighbor = owners.get(b);
            ids[index] = owners.has(a) && neighbor && neighbor === owners.get(c)
                && neighbor !== owners.get(a) ? b : a;
        }
        borders.clear();
        for (const city of nodes) regions.set(city.id, new Path2D());
        coast.forEach((row, y) => {
            for (let i = 0; i < row.length; i += 2) {
                const end = row[i+1];
                let start = row[i];
                while (start < end) {
                    const id = ids[y * width + start];
                    let x = start + 1;
                    while (x < end && ids[y * width + x] === id) x++;
                    regions.get(id).rect(start, y, x-start, 1);
                    start = x;
                }
            }
        });
        // Store shared edges once. Adjacent holdings of one faction merge visually.
        for (let i = 0; i < ids.length; i++) {
            const a = ids[i];
            if (a < 0) continue;
            const x = i % width, y = Math.floor(i / width);
            for (const offset of [1, width]) {
                if (offset === 1 && !x) continue;
                const b = ids[i-offset];
                if (b == null || b < 0 || a === b) continue;
                const key = Math.min(a,b) + '-' + Math.max(a,b);
                if (!borders.has(key)) borders.set(key, { a, b, path: new Path2D() });
                borders.get(key).path.rect(x, y, 1, 1);
            }
        }
    }

    function draw(nodes, visible, selected) {
        if (!regions.size) build(nodes);
        const ownership = nodes.map(n => visible.has(n.id) ? n.owner : '-').join(',');
        const key = selected + ':' + ownership;
        if (key === previous) return;
        const owners = new Map(nodes.filter(n => visible.has(n.id)).map(n => [n.id, n.owner]));
        if (ownership !== lastOwners) {
            rebuildPaths(nodes, owners);
            lastOwners = ownership;
        }
        previous = key;
        ctx.clearRect(0, 0, width, height);
        for (const city of nodes) {
            if (!visible.has(city.id) || city.id === seaPost) continue;
            ctx.fillStyle = colors[city.owner];
            ctx.globalAlpha = city.id === selected ? .72 : city.owner === 'neutral' ? .16 : .52;
            ctx.fill(regions.get(city.id));
        }
        ctx.fillStyle = '#ffedb7';
        for (const { a, b, path } of borders.values()) {
            const left = owners.get(a), right = owners.get(b);
            if (!left && !right) continue;
            if (left === right && left !== 'neutral' && selected !== a && selected !== b) continue;
            ctx.globalAlpha = left === 'neutral' && right === 'neutral' ? .32 : .8;
            ctx.fill(path);
        }
    }
    return { draw };
})();
