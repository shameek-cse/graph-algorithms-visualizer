/**
 * Deterministic step-by-step execution engines and educational metadata
 * for Prim's, Kruskal's, and Dijkstra's algorithms.
 */

export const ALGO_META = {
  prims: {
    id: 'prims',
    name: "Prim's Algorithm",
    category: 'Minimum Spanning Tree (MST)',
    tagline: 'Grow one tree outward from a start vertex by always picking the cheapest crossing edge.',
    intuition:
      'Imagine connecting towns with fiber cable starting from one hub. At every step, look at all cables crossing from already-connected towns to unconnected towns, and build the cheapest one.',
    invariant:
      'Cut Property: Among all edges crossing the cut (Visited, Unvisited), the minimum-weight edge is guaranteed to belong to an MST.',
    complexity: {
      time: 'O((V + E) log V)',
      space: 'O(V + E)',
      structure: 'Binary Min-Heap (Priority Queue)'
    },
    whenToUse:
      'Best for dense graphs (many edges) or when you want to grow a tree from a specific starting vertex.',
    pseudocode: [
      'MST = ∅, Visited = { start }',
      'PQ ← all edges incident to start',
      'while PQ is not empty and |Visited| < |V|:',
      '    (w, u, v) ← PQ.popMin()',
      '    if v ∈ Visited: continue  // stale edge',
      '    add (u, v) to MST; add v to Visited',
      '    for each neighbor x of v where x ∉ Visited:',
      '        PQ.push((weight(v, x), v, x))'
    ]
  },

  kruskals: {
    id: 'kruskals',
    name: "Kruskal's Algorithm",
    category: 'Minimum Spanning Tree (MST)',
    tagline: 'Sort every edge lightest-first and add each one unless it closes a cycle.',
    intuition:
      'Instead of growing from one spot, sort all possible roads by cost globally. Build the cheapest road next, skipping any road that connects two towns already linked by another path.',
    invariant:
      'Safe-Edge / Union-Find: Disjoint-Set Union tracks connected components in ~O(1) amortized time to reject cycles instantly.',
    complexity: {
      time: 'O(E log E)',
      space: 'O(V + E)',
      structure: 'Sorted Edge List + Union-Find (DSU)'
    },
    whenToUse:
      'Ideal for sparse graphs, pre-sorted edge lists, or disconnected graphs (naturally yields a Minimum Spanning Forest).',
    pseudocode: [
      'MST = ∅; UnionFind.init(V)',
      'sort all edges E in ascending order of weight',
      'for each edge (u, v, w) in sorted E:',
      '    if Find(u) == Find(v):',
      '        continue  // would form a cycle',
      '    Union(u, v)',
      '    add (u, v) to MST',
      '    if |MST| == |V| - 1: break'
    ]
  },

  dijkstra: {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    category: 'Single-Source Shortest Path (SSSP)',
    tagline: 'Settle vertices in order of closest total distance from the start node via edge relaxation.',
    intuition:
      'Like ripples spreading in water at speeds proportional to edge weights: the closest unsettled node cannot be beaten by any longer detour (assuming non-negative weights), so its shortest path is final.',
    invariant:
      'Greedy Settling: Once a vertex u is popped with minimum dist[u], dist[u] is final (requires all edge weights ≥ 0).',
    complexity: {
      time: 'O((V + E) log V)',
      space: 'O(V + E)',
      structure: 'Distance Map + Min-Priority Queue'
    },
    whenToUse:
      'Finding shortest paths from one source to every reachable node when all edge weights are non-negative.',
    pseudocode: [
      'dist[v] = ∞, prev[v] = null for all v ∈ V',
      'dist[start] = 0; PQ.push((0, start))',
      'while PQ is not empty:',
      '    (d, u) ← PQ.popMin()',
      '    if u is settled: continue',
      '    mark u as settled',
      '    for each neighbor v of u:',
      '        if dist[u] + w(u, v) < dist[v]:',
      '            dist[v] = dist[u] + w(u, v); prev[v] = u',
      '            PQ.push((dist[v], v))'
    ]
  }
};

function buildAdjacency(graph) {
  const adj = new Map();
  for (const n of graph.nodes) {
    adj.set(n.id, []);
  }
  for (const e of graph.edges) {
    if (adj.has(e.source) && adj.has(e.target)) {
      adj.get(e.source).push({ edgeId: e.id, to: e.target, weight: e.weight });
      adj.get(e.target).push({ edgeId: e.id, to: e.source, weight: e.weight });
    }
  }
  for (const list of adj.values()) {
    list.sort((a, b) => a.weight - b.weight || a.to.localeCompare(b.to));
  }
  return adj;
}

function emptyGraphSteps(algoId) {
  return [
    {
      index: 0,
      action: 'complete',
      title: 'Graph is empty',
      narration: 'Add at least one node to the canvas to step through the algorithm.',
      pseudoLine: 0,
      nodeStates: {},
      edgeStates: {},
      dataStructure: { type: algoId, empty: true },
      metrics: { label: 'Total Weight', value: 0, acceptedCount: 0 }
    }
  ];
}

function resolveStart(graph, startId) {
  if (graph.nodes.some(n => n.id === startId)) return startId;
  return graph.nodes[0]?.id ?? null;
}

/**
 * Step-by-step Prim's Algorithm generator.
 */
export function runPrims(graph, requestedStartId) {
  if (!graph.nodes.length) return emptyGraphSteps('prims');

  const startId = resolveStart(graph, requestedStartId);
  const adj = buildAdjacency(graph);
  const steps = [];

  const visited = new Set([startId]);
  const mstEdges = []; // { edgeId, from, to, weight }
  let totalWeight = 0;

  // PQ items: { edgeId, from, to, weight }
  let pq = [];
  for (const nb of adj.get(startId)) {
    pq.push({ edgeId: nb.edgeId, from: startId, to: nb.to, weight: nb.weight });
  }
  pq.sort((a, b) => a.weight - b.weight || a.to.localeCompare(b.to) || a.from.localeCompare(b.from));

  const snapshot = ({
    action,
    title,
    narration,
    pseudoLine,
    activeNode = null,
    activeEdge = null,
    rejectedEdge = null,
    extraFrontier = []
  }) => {
    const nodeStates = {};
    for (const n of graph.nodes) {
      if (n.id === activeNode) nodeStates[n.id] = 'current';
      else if (visited.has(n.id)) nodeStates[n.id] = n.id === startId ? 'start' : 'visited';
      else if (pq.some(item => item.to === n.id) || extraFrontier.includes(n.id)) nodeStates[n.id] = 'frontier';
      else nodeStates[n.id] = 'default';
    }

    const edgeStates = {};
    for (const e of graph.edges) {
      if (mstEdges.some(m => m.edgeId === e.id)) edgeStates[e.id] = 'accepted';
      else if (e.id === activeEdge) edgeStates[e.id] = 'inspecting';
      else if (e.id === rejectedEdge) edgeStates[e.id] = 'rejected';
      else if (pq.some(item => item.edgeId === e.id)) edgeStates[e.id] = 'candidate';
      else edgeStates[e.id] = 'default';
    }

    steps.push({
      index: steps.length,
      action,
      title,
      narration,
      pseudoLine,
      activeNode,
      activeEdge,
      nodeStates,
      edgeStates,
      dataStructure: {
        type: 'prims',
        startId,
        visited: Array.from(visited),
        pq: pq.map(item => ({
          ...item,
          stale: visited.has(item.to)
        })),
        mstEdges: mstEdges.map(m => ({ ...m })),
        totalWeight
      },
      metrics: {
        label: 'MST Weight',
        value: totalWeight,
        acceptedCount: mstEdges.length
      }
    });
  };

  snapshot({
    action: 'init',
    title: `Initialize Prim's at ${startId}`,
    narration: `Start the MST at vertex ${startId}. Add all ${pq.length} edge(s) incident to ${startId} into the Min-Priority Queue as our initial frontier.`,
    pseudoLine: 1,
    activeNode: startId
  });

  while (pq.length > 0 && visited.size < graph.nodes.length) {
    pq.sort((a, b) => a.weight - b.weight || a.to.localeCompare(b.to) || a.from.localeCompare(b.from));
    const best = pq.shift();

    if (visited.has(best.to)) {
      snapshot({
        action: 'reject',
        title: `Skip stale edge ${best.from} — ${best.to} (${best.weight})`,
        narration: `Popped minimum edge (${best.from}, ${best.to}) with weight ${best.weight}, but ${best.to} is already in Visited {${Array.from(visited).join(', ')}}. Adding it would form a cycle, so we discard it.`,
        pseudoLine: 4,
        activeEdge: best.edgeId,
        rejectedEdge: best.edgeId
      });
      continue;
    }

    // Inspect valid crossing edge
    snapshot({
      action: 'inspect',
      title: `Pop lightest crossing edge ${best.from} — ${best.to} (${best.weight})`,
      narration: `Edge (${best.from}, ${best.to}) has the smallest weight (${best.weight}) among all edges crossing from Visited to Unvisited. By the Cut Property, it is safe for the MST.`,
      pseudoLine: 3,
      activeNode: best.to,
      activeEdge: best.edgeId,
      extraFrontier: [best.to]
    });

    // Accept into MST
    visited.add(best.to);
    mstEdges.push({ ...best });
    totalWeight += best.weight;

    // Push newly unlocked edges
    const newlyAdded = [];
    for (const nb of adj.get(best.to)) {
      if (!visited.has(nb.to)) {
        pq.push({ edgeId: nb.edgeId, from: best.to, to: nb.to, weight: nb.weight });
        newlyAdded.push(`${best.to}—${nb.to}(${nb.weight})`);
      }
    }
    pq.sort((a, b) => a.weight - b.weight || a.to.localeCompare(b.to) || a.from.localeCompare(b.from));

    snapshot({
      action: 'accept',
      title: `Accept ${best.from} — ${best.to} (weight ${best.weight})`,
      narration:
        `Added (${best.from}, ${best.to}) to the MST (total weight now ${totalWeight}) and marked ${best.to} as visited.` +
        (newlyAdded.length
          ? ` Pushed ${newlyAdded.length} new crossing edge(s) to the queue: ${newlyAdded.join(', ')}.`
          : ` No new unvisited neighbors from ${best.to}.`),
      pseudoLine: 7,
      activeNode: best.to
    });
  }

  const allReached = visited.size === graph.nodes.length;
  // Mark unreachable nodes explicitly in final step
  const finalNodeStates = {};
  for (const n of graph.nodes) {
    if (visited.has(n.id)) finalNodeStates[n.id] = n.id === startId ? 'start' : 'visited';
    else finalNodeStates[n.id] = 'unreachable';
  }
  const finalEdgeStates = {};
  for (const e of graph.edges) {
    finalEdgeStates[e.id] = mstEdges.some(m => m.edgeId === e.id) ? 'accepted' : 'default';
  }

  steps.push({
    index: steps.length,
    action: 'complete',
    title: allReached
      ? `MST Complete — Total Weight ${totalWeight}`
      : `Component MST Complete — ${visited.size}/${graph.nodes.length} Nodes Reached`,
    narration: allReached
      ? `All ${graph.nodes.length} vertices are connected using ${mstEdges.length} edges with minimum total weight ${totalWeight}.`
      : `The priority queue is empty. Because the graph is disconnected, Prim's from ${startId} spanned the reachable component (${visited.size} nodes, weight ${totalWeight}) and left ${graph.nodes.length - visited.size} node(s) unreachable.`,
    pseudoLine: 2,
    activeNode: null,
    activeEdge: null,
    nodeStates: finalNodeStates,
    edgeStates: finalEdgeStates,
    dataStructure: {
      type: 'prims',
      startId,
      visited: Array.from(visited),
      pq: [],
      mstEdges: mstEdges.map(m => ({ ...m })),
      totalWeight
    },
    metrics: {
      label: 'MST Weight',
      value: totalWeight,
      acceptedCount: mstEdges.length
    }
  });

  return steps;
}

/**
 * Step-by-step Kruskal's Algorithm generator.
 */
export function runKruskals(graph) {
  if (!graph.nodes.length) return emptyGraphSteps('kruskals');

  const steps = [];
  const sortedEdges = [...graph.edges].sort(
    (a, b) =>
      a.weight - b.weight ||
      a.source.localeCompare(b.source) ||
      a.target.localeCompare(b.target)
  );

  // Union-Find with path compression & rank
  const parent = new Map();
  const rank = new Map();
  for (const n of graph.nodes) {
    parent.set(n.id, n.id);
    rank.set(n.id, 0);
  }

  const find = x => {
    if (parent.get(x) !== x) {
      parent.set(x, find(parent.get(x)));
    }
    return parent.get(x);
  };

  const union = (a, b) => {
    const ra = find(a);
    const rb = find(b);
    if (ra === rb) return false;
    const rankA = rank.get(ra);
    const rankB = rank.get(rb);
    if (rankA < rankB) parent.set(ra, rb);
    else if (rankA > rankB) parent.set(rb, ra);
    else {
      parent.set(rb, ra);
      rank.set(ra, rankA + 1);
    }
    return true;
  };

  const getComponents = () => {
    const groups = new Map();
    for (const n of graph.nodes) {
      const root = find(n.id);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(n.id);
    }
    return Array.from(groups.values()).sort((a, b) => a[0].localeCompare(b[0]));
  };

  const edgeStatusMap = new Map(sortedEdges.map(e => [e.id, 'pending']));
  const mstEdges = [];
  let totalWeight = 0;

  const snapshot = ({ action, title, narration, pseudoLine, activeEdge = null, highlightNodes = [] }) => {
    const nodeStates = {};
    for (const n of graph.nodes) {
      if (highlightNodes.includes(n.id)) nodeStates[n.id] = 'current';
      else if (mstEdges.some(m => m.source === n.id || m.target === n.id)) nodeStates[n.id] = 'visited';
      else nodeStates[n.id] = 'default';
    }

    const edgeStates = {};
    for (const e of graph.edges) {
      const st = edgeStatusMap.get(e.id);
      if (e.id === activeEdge && action === 'inspect') edgeStates[e.id] = 'inspecting';
      else if (st === 'accepted') edgeStates[e.id] = 'accepted';
      else if (st === 'rejected') edgeStates[e.id] = 'rejected';
      else edgeStates[e.id] = 'default';
    }

    steps.push({
      index: steps.length,
      action,
      title,
      narration,
      pseudoLine,
      activeEdge,
      nodeStates,
      edgeStates,
      dataStructure: {
        type: 'kruskals',
        sortedEdges: sortedEdges.map(e => ({
          edgeId: e.id,
          u: e.source,
          v: e.target,
          weight: e.weight,
          status: e.id === activeEdge && action === 'inspect' ? 'inspecting' : edgeStatusMap.get(e.id)
        })),
        components: getComponents(),
        mstEdges: mstEdges.map(m => ({ ...m })),
        totalWeight
      },
      metrics: {
        label: 'MST Weight',
        value: totalWeight,
        acceptedCount: mstEdges.length
      }
    });
  };

  snapshot({
    action: 'init',
    title: `Sort ${sortedEdges.length} Edges & Initialize Union-Find`,
    narration: `Place each of the ${graph.nodes.length} vertices into its own singleton set, and sort all ${sortedEdges.length} edges by ascending weight.`,
    pseudoLine: 1
  });

  const targetCount = Math.max(0, graph.nodes.length - 1);

  for (const edge of sortedEdges) {
    if (mstEdges.length === targetCount) {
      // Mark remaining edges as skipped
      for (const rem of sortedEdges) {
        if (edgeStatusMap.get(rem.id) === 'pending') {
          edgeStatusMap.set(rem.id, 'skipped');
        }
      }
      break;
    }

    const ru = find(edge.source);
    const rv = find(edge.target);

    snapshot({
      action: 'inspect',
      title: `Inspect edge ${edge.source} — ${edge.target} (weight ${edge.weight})`,
      narration: `Next lightest edge is (${edge.source}, ${edge.target}) with weight ${edge.weight}. Check Union-Find: Find(${edge.source}) = ${ru}, Find(${edge.target}) = ${rv}.`,
      pseudoLine: 2,
      activeEdge: edge.id,
      highlightNodes: [edge.source, edge.target]
    });

    if (ru === rv) {
      edgeStatusMap.set(edge.id, 'rejected');
      snapshot({
        action: 'reject',
        title: `Reject ${edge.source} — ${edge.target} (would form a cycle)`,
        narration: `Both ${edge.source} and ${edge.target} already belong to the same component (root ${ru}). Adding (${edge.source}, ${edge.target}) would close a cycle, so skip it.`,
        pseudoLine: 4,
        activeEdge: edge.id,
        highlightNodes: [edge.source, edge.target]
      });
    } else {
      union(edge.source, edge.target);
      edgeStatusMap.set(edge.id, 'accepted');
      mstEdges.push({ edgeId: edge.id, source: edge.source, target: edge.target, weight: edge.weight });
      totalWeight += edge.weight;

      snapshot({
        action: 'accept',
        title: `Accept ${edge.source} — ${edge.target} (weight ${edge.weight})`,
        narration: `${edge.source} and ${edge.target} are in different components (${ru} ≠ ${rv}). Union them and add (${edge.source}, ${edge.target}) to the MST. Total weight is now ${totalWeight} (${mstEdges.length}/${targetCount} edges).`,
        pseudoLine: 6,
        activeEdge: edge.id,
        highlightNodes: [edge.source, edge.target]
      });
    }
  }

  const components = getComponents();
  const isSingleTree = components.length === 1;

  snapshot({
    action: 'complete',
    title: isSingleTree
      ? `MST Complete — Total Weight ${totalWeight}`
      : `Minimum Spanning Forest Complete (${components.length} components)`,
    narration: isSingleTree
      ? `Kruskal's connected all ${graph.nodes.length} vertices with ${mstEdges.length} edges for a minimum total weight of ${totalWeight}.`
      : `All edges processed. Because the graph has ${components.length} disconnected components, Kruskal's produced a Minimum Spanning Forest of ${mstEdges.length} edges with total weight ${totalWeight}.`,
    pseudoLine: 7
  });

  return steps;
}

/**
 * Step-by-step Dijkstra's Algorithm generator.
 */
export function runDijkstra(graph, requestedStartId) {
  if (!graph.nodes.length) return emptyGraphSteps('dijkstra');

  const startId = resolveStart(graph, requestedStartId);
  const adj = buildAdjacency(graph);
  const steps = [];

  const dist = new Map();
  const prev = new Map();
  const prevEdge = new Map();
  const settled = new Set();

  for (const n of graph.nodes) {
    dist.set(n.id, n.id === startId ? 0 : Infinity);
    prev.set(n.id, null);
    prevEdge.set(n.id, null);
  }

  let pq = [{ nodeId: startId, dist: 0 }];

  const getSptEdges = () => {
    const map = new Map();
    for (const [nodeId, edgeId] of prevEdge.entries()) {
      if (edgeId) {
        map.set(edgeId, { from: prev.get(nodeId), to: nodeId });
      }
    }
    return map;
  };

  const getSptWeight = () => {
    let sum = 0;
    for (const edgeId of prevEdge.values()) {
      if (edgeId) {
        const edge = graph.edges.find(e => e.id === edgeId);
        if (edge) sum += edge.weight;
      }
    }
    return sum;
  };

  const snapshot = ({
    action,
    title,
    narration,
    pseudoLine,
    activeNode = null,
    activeEdge = null,
    markUnreachable = false
  }) => {
    const sptMap = getSptEdges();
    const nodeStates = {};
    for (const n of graph.nodes) {
      if (n.id === activeNode) nodeStates[n.id] = 'current';
      else if (settled.has(n.id)) nodeStates[n.id] = n.id === startId ? 'start' : 'visited';
      else if (dist.get(n.id) < Infinity) nodeStates[n.id] = 'frontier';
      else nodeStates[n.id] = markUnreachable ? 'unreachable' : 'default';
    }

    const edgeStates = {};
    const edgeDirections = {};
    for (const e of graph.edges) {
      if (e.id === activeEdge) {
        edgeStates[e.id] = action === 'reject' ? 'rejected' : 'inspecting';
      } else if (sptMap.has(e.id)) {
        edgeStates[e.id] = 'accepted';
        edgeDirections[e.id] = sptMap.get(e.id);
      } else {
        edgeStates[e.id] = 'default';
      }
    }

    const rows = graph.nodes.map(n => ({
      id: n.id,
      dist: dist.get(n.id),
      prev: prev.get(n.id),
      status:
        n.id === activeNode
          ? 'current'
          : settled.has(n.id)
          ? 'settled'
          : dist.get(n.id) < Infinity
          ? 'discovered'
          : 'unvisited'
    }));

    steps.push({
      index: steps.length,
      action,
      title,
      narration,
      pseudoLine,
      activeNode,
      activeEdge,
      nodeStates,
      edgeStates,
      edgeDirections,
      dataStructure: {
        type: 'dijkstra',
        startId,
        rows,
        pq: pq.map(item => ({ ...item, stale: settled.has(item.nodeId) || item.dist > dist.get(item.nodeId) })),
        prevMap: Object.fromEntries(prev),
        distMap: Object.fromEntries(dist),
        settledCount: settled.size,
        totalSptWeight: getSptWeight()
      },
      metrics: {
        label: 'Settled Nodes',
        value: `${settled.size}/${graph.nodes.length}`,
        acceptedCount: sptMap.size
      }
    });
  };

  snapshot({
    action: 'init',
    title: `Initialize Dijkstra from ${startId}`,
    narration: `Set dist[${startId}] = 0 and dist[v] = ∞ for all other vertices. Push (${startId}, 0) into the Min-Priority Queue.`,
    pseudoLine: 1,
    activeNode: startId
  });

  while (pq.length > 0) {
    pq.sort((a, b) => a.dist - b.dist || a.nodeId.localeCompare(b.nodeId));
    const current = pq.shift();
    const u = current.nodeId;

    if (settled.has(u) || current.dist > dist.get(u)) {
      snapshot({
        action: 'skip',
        title: `Skip outdated entry (${u}, ${current.dist})`,
        narration: `Popped (${u}, ${current.dist}) from the queue, but ${u} is already settled at shorter distance ${dist.get(u)}. Ignore this stale duplicate.`,
        pseudoLine: 4
      });
      continue;
    }

    settled.add(u);
    snapshot({
      action: 'finalize',
      title: `Settle ${u} with shortest distance ${dist.get(u)}`,
      narration: `${u} has the smallest tentative distance (${dist.get(u)}) in the priority queue. Because all edge weights are non-negative, no future path can beat ${dist.get(u)}, so dist[${u}] is final.`,
      pseudoLine: 5,
      activeNode: u
    });

    for (const nb of adj.get(u)) {
      const v = nb.to;
      if (settled.has(v)) continue;

      const oldDist = dist.get(v);
      const candidateDist = dist.get(u) + nb.weight;

      if (candidateDist < oldDist) {
        dist.set(v, candidateDist);
        prev.set(v, u);
        prevEdge.set(v, nb.edgeId);
        pq.push({ nodeId: v, dist: candidateDist });
        pq.sort((a, b) => a.dist - b.dist || a.nodeId.localeCompare(b.nodeId));

        snapshot({
          action: 'relax',
          title: `Relax ${u} → ${v}: dist[${v}] = ${candidateDist}`,
          narration: `Via ${u}, distance to ${v} is ${dist.get(u)} + ${nb.weight} = ${candidateDist}, which improves on ${oldDist === Infinity ? '∞' : oldDist}. Update dist[${v}] = ${candidateDist}, prev[${v}] = ${u}, and push to queue.`,
          pseudoLine: 8,
          activeNode: u,
          activeEdge: nb.edgeId
        });
      } else {
        snapshot({
          action: 'reject',
          title: `No improvement via ${u} → ${v}`,
          narration: `Checking edge (${u}, ${v}) of weight ${nb.weight}: ${dist.get(u)} + ${nb.weight} = ${candidateDist} ≥ current dist[${v}] (${oldDist}). Keep existing distance.`,
          pseudoLine: 7,
          activeNode: u,
          activeEdge: nb.edgeId
        });
      }
    }
  }

  const reachableCount = Array.from(dist.values()).filter(d => d < Infinity).length;
  snapshot({
    action: 'complete',
    title:
      reachableCount === graph.nodes.length
        ? `Shortest Paths Complete from ${startId}`
        : `Complete — ${reachableCount}/${graph.nodes.length} Reachable from ${startId}`,
    narration:
      reachableCount === graph.nodes.length
        ? `All ${graph.nodes.length} vertices settled! Click any row in the Distance Table to highlight its shortest path from ${startId}. (Total SPT edge weight: ${getSptWeight()}.)`
        : `Priority queue is empty. ${reachableCount} vertices settled; ${graph.nodes.length - reachableCount} node(s) remain at ∞ (unreachable from ${startId}).`,
    pseudoLine: 2,
    markUnreachable: true
  });

  return steps;
}

export function runAlgorithm(algoId, graph, startId) {
  if (algoId === 'prims') return runPrims(graph, startId);
  if (algoId === 'kruskals') return runKruskals(graph);
  if (algoId === 'dijkstra') return runDijkstra(graph, startId);
  return [];
}

/**
 * Reconstructs path [start, ..., target] from Dijkstra's prevMap.
 */
export function reconstructPath(prevMap, targetId) {
  if (!prevMap || !(targetId in prevMap)) return [];
  const path = [];
  let curr = targetId;
  const seen = new Set();
  while (curr && !seen.has(curr)) {
    seen.add(curr);
    path.unshift(curr);
    curr = prevMap[curr];
  }
  return path;
}
