/**
 * Renders the educational inspector panels (narration, live data structures,
 * synchronized pseudocode, algorithm guide) and the Side-by-Side Comparison view.
 */

import { ALGO_META, reconstructPath, runAlgorithm } from './algorithms.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const ACTION_BADGE_MAP = {
  init: { label: 'INIT', cls: 'badge-info' },
  inspect: { label: 'INSPECT', cls: 'badge-inspect' },
  accept: { label: 'ACCEPT', cls: 'badge-accept' },
  reject: { label: 'REJECT', cls: 'badge-reject' },
  relax: { label: 'RELAX', cls: 'badge-relax' },
  skip: { label: 'SKIP STALE', cls: 'badge-muted' },
  finalize: { label: 'SETTLE', cls: 'badge-accept' },
  complete: { label: 'DONE', cls: 'badge-complete' }
};

export function renderNarration(container, step, stepIndex, totalSteps) {
  if (!step) return;
  const badge = ACTION_BADGE_MAP[step.action] || { label: 'STEP', cls: 'badge-info' };

  container.innerHTML = `
    <div class="narration-header">
      <span class="action-badge ${badge.cls}">${badge.label}</span>
      <span class="step-counter">Step ${stepIndex + 1} of ${totalSteps}</span>
    </div>
    <h3 class="narration-title">${escapeHtml(step.title)}</h3>
    <p class="narration-body">${escapeHtml(step.narration)}</p>
  `;
}

export function renderDataStructure(container, step, { selectedTargetId, onSelectTarget }) {
  const ds = step?.dataStructure;
  if (!ds || ds.empty) {
    container.innerHTML = `<div class="empty-ds">Add nodes and edges to inspect live data structures.</div>`;
    return;
  }

  if (ds.type === 'prims') {
    const visitedChips = ds.visited
      .map(id => `<span class="chip chip-visited ${id === ds.startId ? 'chip-start' : ''}">${escapeHtml(id)}</span>`)
      .join('');

    const pqRows = ds.pq.length
      ? ds.pq
          .slice(0, 12)
          .map(
            item => `
          <div class="pq-item ${item.stale ? 'is-stale' : ''}">
            <span class="pq-weight">${item.weight}</span>
            <span class="pq-edge">${escapeHtml(item.from)} → ${escapeHtml(item.to)}</span>
            ${item.stale ? '<span class="pq-tag">visited</span>' : ''}
          </div>`
          )
          .join('')
      : '<div class="muted-note">Priority queue is empty.</div>';

    const mstChips = ds.mstEdges.length
      ? ds.mstEdges
          .map(e => `<span class="chip chip-mst">${escapeHtml(e.from)}–${escapeHtml(e.to)} (${e.weight})</span>`)
          .join('')
      : '<span class="muted-note">No edges added yet.</span>';

    container.innerHTML = `
      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">Visited Set <code>S</code></span>
          <span class="ds-count">${ds.visited.length} node(s)</span>
        </div>
        <div class="chip-wrap">${visitedChips}</div>
      </div>

      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">Frontier Min-Heap <code>PQ</code></span>
          <span class="ds-count">${ds.pq.length} edge(s)</span>
        </div>
        <div class="pq-list">${pqRows}</div>
      </div>

      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">MST Edges</span>
          <span class="ds-total">Total Weight: <strong>${ds.totalWeight}</strong></span>
        </div>
        <div class="chip-wrap">${mstChips}</div>
      </div>
    `;
    return;
  }

  if (ds.type === 'kruskals') {
    const compHtml = ds.components
      .map((comp, idx) => {
        const cls = comp.length > 1 ? `comp-badge-${idx % 6}` : 'comp-badge-single';
        return `<span class="chip ${cls}">{${comp.map(escapeHtml).join(', ')}}</span>`;
      })
      .join('');

    const edgeRows = ds.sortedEdges
      .map(e => {
        const statusLabel =
          e.status === 'accepted'
            ? 'Accepted'
            : e.status === 'rejected'
            ? 'Cycle (Skipped)'
            : e.status === 'inspecting'
            ? 'Inspecting'
            : e.status === 'skipped'
            ? 'Unused'
            : 'Pending';
        return `
          <tr class="edge-row status-${e.status}">
            <td><strong>${escapeHtml(e.u)} — ${escapeHtml(e.v)}</strong></td>
            <td>${e.weight}</td>
            <td><span class="status-pill status-${e.status}">${statusLabel}</span></td>
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">Union-Find Components</span>
          <span class="ds-count">${ds.components.length} set(s)</span>
        </div>
        <div class="chip-wrap">${compHtml}</div>
      </div>

      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">Sorted Edges (Ascending Weight)</span>
          <span class="ds-total">MST Weight: <strong>${ds.totalWeight}</strong></span>
        </div>
        <div class="table-scroll">
          <table class="ds-table">
            <thead>
              <tr><th>Edge</th><th>Weight</th><th>Status</th></tr>
            </thead>
            <tbody>${edgeRows}</tbody>
          </table>
        </div>
      </div>
    `;
    return;
  }

  if (ds.type === 'dijkstra') {
    const selectedPath = selectedTargetId ? reconstructPath(ds.prevMap, selectedTargetId) : [];
    const selectedDist = selectedTargetId ? ds.distMap[selectedTargetId] : null;

    const rowsHtml = ds.rows
      .map(row => {
        const dStr = row.dist === Infinity ? '∞' : String(row.dist);
        const pStr = row.prev ? escapeHtml(row.prev) : '—';
        const isSelected = selectedTargetId === row.id;
        const canSelect = row.dist < Infinity;
        return `
          <tr class="dijkstra-row status-${row.status} ${isSelected ? 'is-selected' : ''} ${canSelect ? 'is-clickable' : ''}"
              data-target-node="${escapeHtml(row.id)}"
              title="${canSelect ? 'Click to highlight shortest path from ' + escapeHtml(ds.startId) : 'Unreachable so far'}">
            <td><strong>${escapeHtml(row.id)}</strong>${row.id === ds.startId ? ' <span class="mini-tag">src</span>' : ''}</td>
            <td><code>${dStr}</code></td>
            <td><code>${pStr}</code></td>
            <td><span class="status-pill status-${row.status}">${row.status}</span></td>
          </tr>
        `;
      })
      .join('');

    const pqHtml = ds.pq.length
      ? ds.pq
          .slice(0, 10)
          .map(
            item => `
            <div class="pq-item ${item.stale ? 'is-stale' : ''}">
              <span class="pq-weight">d=${item.dist}</span>
              <span class="pq-edge">Node ${escapeHtml(item.nodeId)}</span>
              ${item.stale ? '<span class="pq-tag">stale</span>' : ''}
            </div>`
          )
          .join('')
      : '<div class="muted-note">Priority queue is empty.</div>';

    const pathBanner =
      selectedTargetId && selectedDist < Infinity && selectedPath.length
        ? `<div class="path-banner">
             <span>Shortest path to <strong>${escapeHtml(selectedTargetId)}</strong>:</span>
             <code>${selectedPath.map(escapeHtml).join(' → ')}</code>
             <span class="path-cost">(cost ${selectedDist})</span>
           </div>`
        : `<div class="path-hint">Tip: Click any reachable row below to highlight its shortest path from <strong>${escapeHtml(ds.startId)}</strong>.</div>`;

    container.innerHTML = `
      ${pathBanner}
      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">Distance &amp; Predecessor Table</span>
          <span class="ds-count">${ds.settledCount}/${ds.rows.length} settled</span>
        </div>
        <div class="table-scroll">
          <table class="ds-table">
            <thead>
              <tr><th>Node</th><th>dist[]</th><th>prev[]</th><th>Status</th></tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
      </div>

      <div class="ds-section">
        <div class="ds-label-row">
          <span class="ds-label">Min-Priority Queue</span>
          <span class="ds-count">${ds.pq.length} item(s)</span>
        </div>
        <div class="pq-list">${pqHtml}</div>
      </div>
    `;

    container.querySelectorAll('[data-target-node]').forEach(tr => {
      tr.addEventListener('click', () => {
        const nid = tr.getAttribute('data-target-node');
        if (ds.distMap[nid] < Infinity) {
          onSelectTarget(selectedTargetId === nid ? null : nid);
        }
      });
    });
  }
}

export function renderPseudocode(container, algoId, activeLine) {
  const meta = ALGO_META[algoId];
  if (!meta) return;
  const linesHtml = meta.pseudocode
    .map(
      (line, idx) => `
      <div class="pseudo-line ${idx === activeLine ? 'is-active' : ''}">
        <span class="pseudo-num">${idx + 1}</span>
        <code class="pseudo-code">${escapeHtml(line)}</code>
      </div>`
    )
    .join('');

  container.innerHTML = `<div class="pseudo-block">${linesHtml}</div>`;
}

export function renderGuide(container, algoId) {
  const meta = ALGO_META[algoId];
  if (!meta) return;

  container.innerHTML = `
    <div class="guide-card">
      <div class="guide-category">${escapeHtml(meta.category)}</div>
      <p class="guide-tagline">${escapeHtml(meta.tagline)}</p>

      <div class="guide-block">
        <h4>Intuition</h4>
        <p>${escapeHtml(meta.intuition)}</p>
      </div>

      <div class="guide-block">
        <h4>Why It Works (Invariant)</h4>
        <p>${escapeHtml(meta.invariant)}</p>
      </div>

      <div class="guide-metrics">
        <div class="metric-box">
          <span class="metric-label">Time</span>
          <code>${escapeHtml(meta.complexity.time)}</code>
        </div>
        <div class="metric-box">
          <span class="metric-label">Space</span>
          <code>${escapeHtml(meta.complexity.space)}</code>
        </div>
        <div class="metric-box metric-wide">
          <span class="metric-label">Core Structure</span>
          <span>${escapeHtml(meta.complexity.structure)}</span>
        </div>
      </div>

      <div class="guide-block">
        <h4>Best Used When</h4>
        <p>${escapeHtml(meta.whenToUse)}</p>
      </div>
    </div>
  `;
}

/**
 * Generates an inline static SVG preview string of a final step on the current graph.
 */
function buildMiniSvg(graph, finalStep, algoId, startId) {
  const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
  const edgeStates = finalStep?.edgeStates ?? {};
  const nodeStates = finalStep?.nodeStates ?? {};
  const distMap = algoId === 'dijkstra' ? finalStep?.dataStructure?.distMap : null;

  const edgesSvg = graph.edges
    .map(e => {
      const u = nodeMap.get(e.source);
      const v = nodeMap.get(e.target);
      if (!u || !v) return '';
      const st = edgeStates[e.id] || 'default';
      const accepted = st === 'accepted';
      const mx = (u.x + v.x) / 2;
      const my = (u.y + v.y) / 2;
      return `
        <line x1="${u.x}" y1="${u.y}" x2="${v.x}" y2="${v.y}"
              class="mini-edge ${accepted ? 'is-accepted' : 'is-dim'}" />
        <g transform="translate(${mx}, ${my})">
          <rect x="-11" y="-9" width="22" height="18" rx="5" class="mini-w-bg ${accepted ? 'is-accepted' : ''}" />
          <text x="0" y="3.5" text-anchor="middle" class="mini-w-text ${accepted ? 'is-accepted' : ''}">${e.weight}</text>
        </g>
      `;
    })
    .join('');

  const nodesSvg = graph.nodes
    .map(n => {
      const isStart = (algoId === 'prims' || algoId === 'dijkstra') && n.id === startId;
      const st = nodeStates[n.id] || 'default';
      const d = distMap && n.id in distMap ? (distMap[n.id] === Infinity ? '∞' : distMap[n.id]) : null;
      return `
        <g transform="translate(${n.x}, ${n.y})">
          <circle r="18" class="mini-node state-${st} ${isStart ? 'is-start' : ''}" />
          <text x="0" y="4.5" text-anchor="middle" class="mini-node-label">${escapeHtml(n.label)}</text>
          ${
            d !== null
              ? `<text x="0" y="31" text-anchor="middle" class="mini-dist-label">d=${d}</text>`
              : ''
          }
        </g>
      `;
    })
    .join('');

  return `<svg viewBox="0 0 720 460" class="mini-graph-svg">${edgesSvg}${nodesSvg}</svg>`;
}

export function renderComparisonView(container, graph, startId) {
  const primsSteps = runAlgorithm('prims', graph, startId);
  const kruskalsSteps = runAlgorithm('kruskals', graph, startId);
  const dijkstraSteps = runAlgorithm('dijkstra', graph, startId);

  const pFinal = primsSteps[primsSteps.length - 1];
  const kFinal = kruskalsSteps[kruskalsSteps.length - 1];
  const dFinal = dijkstraSteps[dijkstraSteps.length - 1];

  const pWeight = pFinal?.dataStructure?.totalWeight ?? 0;
  const kWeight = kFinal?.dataStructure?.totalWeight ?? 0;
  const dWeight = dFinal?.dataStructure?.totalSptWeight ?? 0;

  const sameMstAndSpt = pWeight === dWeight && graph.nodes.length > 1;

  container.innerHTML = `
    <div class="compare-header">
      <div>
        <h2>Prim's vs. Kruskal's vs. Dijkstra's — Side-by-Side</h2>
        <p class="compare-subtitle">
          Executed on your current graph (Start Node: <strong>${escapeHtml(startId || '—')}</strong>).
          ${
            !sameMstAndSpt && graph.nodes.length > 1
              ? `Notice how Prim's &amp; Kruskal's minimize <strong>total tree weight (${pWeight})</strong>, while Dijkstra's Shortest Path Tree has total edge weight <strong>${dWeight}</strong> because it optimizes individual path lengths from <strong>${escapeHtml(startId)}</strong>.`
              : `Try the <strong>"MST ≠ Shortest Path"</strong> preset to see a classic case where the MST and Shortest Path Tree diverge!`
          }
        </p>
      </div>
    </div>

    <div class="compare-cards">
      <div class="compare-card">
        <div class="compare-card-head">
          <h3>Prim's Algorithm</h3>
          <span class="compare-pill pill-mst">MST Weight: ${pWeight}</span>
        </div>
        <div class="mini-svg-wrap">${buildMiniSvg(graph, pFinal, 'prims', startId)}</div>
        <p class="compare-card-note">Grows one tree from <strong>${escapeHtml(startId)}</strong> by repeatedly taking the cheapest crossing edge.</p>
      </div>

      <div class="compare-card">
        <div class="compare-card-head">
          <h3>Kruskal's Algorithm</h3>
          <span class="compare-pill pill-mst">MST Weight: ${kWeight}</span>
        </div>
        <div class="mini-svg-wrap">${buildMiniSvg(graph, kFinal, 'kruskals', startId)}</div>
        <p class="compare-card-note">Sorts all edges globally and merges components via Union-Find without forming cycles.</p>
      </div>

      <div class="compare-card">
        <div class="compare-card-head">
          <h3>Dijkstra's Algorithm</h3>
          <span class="compare-pill pill-spt">SPT Tree Weight: ${dWeight}</span>
        </div>
        <div class="mini-svg-wrap">${buildMiniSvg(graph, dFinal, 'dijkstra', startId)}</div>
        <p class="compare-card-note">Minimizes cumulative distance <code>dist[v]</code> from <strong>${escapeHtml(startId)}</strong> to each vertex.</p>
      </div>
    </div>

    <div class="compare-table-card">
      <h3>Conceptual Comparison Matrix</h3>
      <div class="table-scroll">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Dimension</th>
              <th>Prim's</th>
              <th>Kruskal's</th>
              <th>Dijkstra's</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Problem Solved</strong></td>
              <td>Minimum Spanning Tree (connect all nodes with min total edge sum)</td>
              <td>Minimum Spanning Tree / Forest</td>
              <td>Single-Source Shortest Paths from start node</td>
            </tr>
            <tr>
              <td><strong>Greedy Choice</strong></td>
              <td>Cheapest single edge crossing from Visited to Unvisited</td>
              <td>Cheapest edge anywhere that doesn't create a cycle</td>
              <td>Unsettled vertex with smallest total distance from source</td>
            </tr>
            <tr>
              <td><strong>Core Data Structure</strong></td>
              <td>Min-Priority Queue (Binary / Fibonacci Heap)</td>
              <td>Sorted Edge List + Disjoint-Set (Union-Find)</td>
              <td>Min-Priority Queue + <code>dist[]</code> / <code>prev[]</code></td>
            </tr>
            <tr>
              <td><strong>Time Complexity</strong></td>
              <td><code>O((V + E) log V)</code></td>
              <td><code>O(E log E)</code></td>
              <td><code>O((V + E) log V)</code></td>
            </tr>
            <tr>
              <td><strong>Negative Edge Weights</strong></td>
              <td>Works fine</td>
              <td>Works fine</td>
              <td><strong>Fails</strong> (use Bellman-Ford instead)</td>
            </tr>
            <tr>
              <td><strong>Disconnected Graph</strong></td>
              <td>Spans only start node's component</td>
              <td>Produces a Minimum Spanning Forest across all components</td>
              <td>Reachable nodes get paths; others remain <code>∞</code></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}
