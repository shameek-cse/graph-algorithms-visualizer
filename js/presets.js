/**
 * Curated graph presets and random connected graph generator.
 * Logical coordinate space: 720 x 460.
 */

export const PRESETS = {
  classic: {
    id: 'classic',
    name: 'Classic Weighted Graph',
    description: 'Balanced 7-node network with clear greedy choices, cycles, and path relaxations.',
    defaultStart: 'A',
    nodes: [
      { id: 'A', label: 'A', x: 95, y: 230 },
      { id: 'B', label: 'B', x: 235, y: 95 },
      { id: 'C', label: 'C', x: 245, y: 365 },
      { id: 'D', label: 'D', x: 395, y: 225 },
      { id: 'E', label: 'E', x: 520, y: 95 },
      { id: 'F', label: 'F', x: 530, y: 365 },
      { id: 'G', label: 'G', x: 640, y: 230 }
    ],
    edges: [
      { id: 'e1', source: 'A', target: 'B', weight: 4 },
      { id: 'e2', source: 'A', target: 'C', weight: 3 },
      { id: 'e3', source: 'B', target: 'C', weight: 5 },
      { id: 'e4', source: 'B', target: 'D', weight: 2 },
      { id: 'e5', source: 'C', target: 'D', weight: 6 },
      { id: 'e6', source: 'B', target: 'E', weight: 7 },
      { id: 'e7', source: 'D', target: 'E', weight: 4 },
      { id: 'e8', source: 'D', target: 'F', weight: 3 },
      { id: 'e9', source: 'C', target: 'F', weight: 8 },
      { id: 'e10', source: 'E', target: 'G', weight: 5 },
      { id: 'e11', source: 'F', target: 'G', weight: 2 },
      { id: 'e12', source: 'E', target: 'F', weight: 6 }
    ]
  },

  mst_vs_spt: {
    id: 'mst_vs_spt',
    name: 'MST ≠ Shortest Path',
    description: 'Shows why Prim/Kruskal (total tree weight 14) differ from Dijkstra from A (weight 18).',
    defaultStart: 'A',
    nodes: [
      { id: 'A', label: 'A', x: 100, y: 230 },
      { id: 'B', label: 'B', x: 265, y: 105 },
      { id: 'C', label: 'C', x: 265, y: 355 },
      { id: 'D', label: 'D', x: 465, y: 145 },
      { id: 'E', label: 'E', x: 615, y: 265 }
    ],
    edges: [
      { id: 'e1', source: 'A', target: 'B', weight: 5 },
      { id: 'e2', source: 'A', target: 'C', weight: 6 },
      { id: 'e3', source: 'B', target: 'C', weight: 2 },
      { id: 'e4', source: 'B', target: 'D', weight: 7 },
      { id: 'e5', source: 'C', target: 'D', weight: 4 },
      { id: 'e6', source: 'C', target: 'E', weight: 8 },
      { id: 'e7', source: 'D', target: 'E', weight: 3 }
    ]
  },

  dijkstra_relax: {
    id: 'dijkstra_relax',
    name: 'Multi-Hop Relaxation',
    description: 'Demonstrates Dijkstra lowering an initial direct estimate via a cheaper multi-hop path.',
    defaultStart: 'A',
    nodes: [
      { id: 'A', label: 'A', x: 95, y: 230 },
      { id: 'B', label: 'B', x: 245, y: 100 },
      { id: 'C', label: 'C', x: 255, y: 360 },
      { id: 'D', label: 'D', x: 430, y: 110 },
      { id: 'E', label: 'E', x: 440, y: 350 },
      { id: 'F', label: 'F', x: 615, y: 230 }
    ],
    edges: [
      { id: 'e1', source: 'A', target: 'B', weight: 2 },
      { id: 'e2', source: 'A', target: 'C', weight: 9 },
      { id: 'e3', source: 'B', target: 'C', weight: 3 },
      { id: 'e4', source: 'B', target: 'D', weight: 8 },
      { id: 'e5', source: 'C', target: 'D', weight: 2 },
      { id: 'e6', source: 'C', target: 'E', weight: 4 },
      { id: 'e7', source: 'D', target: 'F', weight: 1 },
      { id: 'e8', source: 'E', target: 'F', weight: 5 },
      { id: 'e9', source: 'A', target: 'F', weight: 14 }
    ]
  },

  cycles: {
    id: 'cycles',
    name: 'Cycle & Bridge Showcase',
    description: 'Two dense clusters linked by a single bridge—ideal for watching Kruskal reject cycles.',
    defaultStart: 'A',
    nodes: [
      { id: 'A', label: 'A', x: 105, y: 135 },
      { id: 'B', label: 'B', x: 255, y: 100 },
      { id: 'C', label: 'C', x: 185, y: 325 },
      { id: 'D', label: 'D', x: 345, y: 235 },
      { id: 'E', label: 'E', x: 505, y: 120 },
      { id: 'F', label: 'F', x: 625, y: 235 },
      { id: 'G', label: 'G', x: 505, y: 350 }
    ],
    edges: [
      { id: 'e1', source: 'A', target: 'B', weight: 3 },
      { id: 'e2', source: 'A', target: 'C', weight: 4 },
      { id: 'e3', source: 'B', target: 'C', weight: 2 },
      { id: 'e4', source: 'B', target: 'D', weight: 5 },
      { id: 'e5', source: 'C', target: 'D', weight: 6 },
      { id: 'e6', source: 'D', target: 'E', weight: 7 },
      { id: 'e7', source: 'E', target: 'F', weight: 3 },
      { id: 'e8', source: 'F', target: 'G', weight: 2 },
      { id: 'e9', source: 'E', target: 'G', weight: 4 },
      { id: 'e10', source: 'D', target: 'G', weight: 9 }
    ]
  },

  disconnected: {
    id: 'disconnected',
    name: 'Disconnected Forest',
    description: 'Two separate components: Kruskal builds a spanning forest; Prim/Dijkstra stay in A’s component.',
    defaultStart: 'A',
    nodes: [
      { id: 'A', label: 'A', x: 125, y: 135 },
      { id: 'B', label: 'B', x: 285, y: 115 },
      { id: 'C', label: 'C', x: 205, y: 325 },
      { id: 'D', label: 'D', x: 465, y: 125 },
      { id: 'E', label: 'E', x: 615, y: 225 },
      { id: 'F', label: 'F', x: 465, y: 335 }
    ],
    edges: [
      { id: 'e1', source: 'A', target: 'B', weight: 4 },
      { id: 'e2', source: 'B', target: 'C', weight: 3 },
      { id: 'e3', source: 'A', target: 'C', weight: 6 },
      { id: 'e4', source: 'D', target: 'E', weight: 2 },
      { id: 'e5', source: 'E', target: 'F', weight: 5 },
      { id: 'e6', source: 'D', target: 'F', weight: 4 }
    ]
  }
};

export function cloneGraph(graph) {
  return {
    nodes: graph.nodes.map(n => ({ ...n })),
    edges: graph.edges.map(e => ({ ...e }))
  };
}

/**
 * Generates a neat, non-overlapping random connected weighted graph.
 */
export function generateRandomGraph(nodeCount = 7) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const nodes = [];
  const centerX = 360;
  const centerY = 230;
  const rx = 245;
  const ry = 165;

  for (let i = 0; i < nodeCount; i++) {
    const angle = (2 * Math.PI * i) / nodeCount - Math.PI / 2 + (Math.random() - 0.5) * 0.22;
    const jitterR = 0.82 + Math.random() * 0.25;
    const x = Math.round(centerX + Math.cos(angle) * rx * jitterR);
    const y = Math.round(centerY + Math.sin(angle) * ry * jitterR);
    const id = letters[i];
    nodes.push({ id, label: id, x, y });
  }

  const edges = [];
  const existing = new Set();
  const addEdge = (u, v) => {
    const key = u < v ? `${u}-${v}` : `${v}-${u}`;
    if (existing.has(key) || u === v) return;
    existing.add(key);
    edges.push({
      id: `e${edges.length + 1}`,
      source: u,
      target: v,
      weight: Math.floor(Math.random() * 9) + 1
    });
  };

  // Spanning tree backbone to guarantee connectivity
  const shuffled = [...nodes].sort(() => Math.random() - 0.5);
  for (let i = 1; i < shuffled.length; i++) {
    // Connect to a relatively close earlier node to keep layout planar-ish
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let j = 0; j < i; j++) {
      const dx = shuffled[i].x - shuffled[j].x;
      const dy = shuffled[i].y - shuffled[j].y;
      const d = dx * dx + dy * dy;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = j;
      }
    }
    addEdge(shuffled[i].id, shuffled[bestIdx].id);
  }

  // Add a few extra nearby chords for cycles and alternate routes
  for (let i = 0; i < nodes.length; i++) {
    const others = nodes
      .filter(n => n.id !== nodes[i].id)
      .sort((a, b) => {
        const da = (a.x - nodes[i].x) ** 2 + (a.y - nodes[i].y) ** 2;
        const db = (b.x - nodes[i].x) ** 2 + (b.y - nodes[i].y) ** 2;
        return da - db;
      });
    for (let k = 0; k < Math.min(2, others.length); k++) {
      if (Math.random() < 0.6) {
        addEdge(nodes[i].id, others[k].id);
      }
    }
  }

  return { nodes, edges };
}
