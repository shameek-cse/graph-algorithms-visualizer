/**
 * Interactive SVG Graph Canvas: renders nodes, weighted edges,
 * algorithm states, Dijkstra distance badges, and supports direct editing.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEWBOX_W = 720;
const VIEWBOX_H = 460;
const NODE_RADIUS = 22;

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== undefined && v !== null) node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

export class GraphCanvas {
  constructor(svgElement, callbacks) {
    this.svg = svgElement;
    this.callbacks = callbacks; // { onNodeMove, onAddNode, onAddEdge, onEditEdgeWeight, onDeleteNode, onDeleteEdge, onSetStart }
    this.mode = 'move';
    this.pendingEdgeSource = null;
    this.draggingNodeId = null;
    this.dragOffset = { x: 0, y: 0 };
    this.didDrag = false;
    this.lastGraph = null;
    this.lastStep = null;
    this.lastOptions = {};

    this.svg.setAttribute('viewBox', `0 0 ${VIEWBOX_W} ${VIEWBOX_H}`);
    this._setupStaticDefs();
    this._bindEvents();
  }

  _setupStaticDefs() {
    const defs = el('defs');

    const makeArrow = (id, cls) => {
      const marker = el('marker', {
        id,
        viewBox: '0 0 10 10',
        refX: '9',
        refY: '5',
        markerWidth: '6.5',
        markerHeight: '6.5',
        orient: 'auto-start-reverse',
        class: cls
      });
      marker.appendChild(el('path', { d: 'M 0 1.5 L 9 5 L 0 8.5 z' }));
      return marker;
    };

    defs.appendChild(makeArrow('arrow-accepted', 'marker-accepted'));
    defs.appendChild(makeArrow('arrow-path', 'marker-path'));
    this.svg.appendChild(defs);

    this.edgeLayer = el('g', { class: 'layer-edges' });
    this.nodeLayer = el('g', { class: 'layer-nodes' });
    this.overlayLayer = el('g', { class: 'layer-overlay' });
    this.svg.appendChild(this.edgeLayer);
    this.svg.appendChild(this.nodeLayer);
    this.svg.appendChild(this.overlayLayer);
  }

  _toSvgCoords(clientX, clientY) {
    const rect = this.svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: VIEWBOX_W / 2, y: VIEWBOX_H / 2 };
    const x = ((clientX - rect.left) / rect.width) * VIEWBOX_W;
    const y = ((clientY - rect.top) / rect.height) * VIEWBOX_H;
    return {
      x: Math.max(30, Math.min(VIEWBOX_W - 30, Math.round(x))),
      y: Math.max(34, Math.min(VIEWBOX_H - 34, Math.round(y)))
    };
  }

  _bindEvents() {
    this.svg.addEventListener('pointerdown', e => {
      const nodeEl = e.target.closest('[data-node-id]');
      const edgeWeightEl = e.target.closest('[data-edit-edge-id]');
      const edgeEl = e.target.closest('[data-edge-id]');

      if (this.mode === 'move') {
        if (edgeWeightEl) {
          e.stopPropagation();
          const edgeId = edgeWeightEl.getAttribute('data-edit-edge-id');
          this.callbacks.onRequestEditWeight(edgeId, e.clientX, e.clientY);
          return;
        }
        if (nodeEl) {
          const nodeId = nodeEl.getAttribute('data-node-id');
          const pt = this._toSvgCoords(e.clientX, e.clientY);
          const node = this.lastGraph?.nodes.find(n => n.id === nodeId);
          if (node) {
            this.draggingNodeId = nodeId;
            this.didDrag = false;
            this.dragOffset = { x: node.x - pt.x, y: node.y - pt.y };
            this.svg.setPointerCapture(e.pointerId);
          }
          return;
        }
      } else if (this.mode === 'addNode') {
        if (!nodeEl && !edgeEl) {
          const pt = this._toSvgCoords(e.clientX, e.clientY);
          this.callbacks.onAddNode(pt.x, pt.y);
        }
      } else if (this.mode === 'addEdge') {
        if (nodeEl) {
          const nodeId = nodeEl.getAttribute('data-node-id');
          if (!this.pendingEdgeSource) {
            this.pendingEdgeSource = nodeId;
            this.rerender();
          } else if (this.pendingEdgeSource === nodeId) {
            this.pendingEdgeSource = null;
            this.rerender();
          } else {
            const src = this.pendingEdgeSource;
            this.pendingEdgeSource = null;
            this.callbacks.onAddEdge(src, nodeId, e.clientX, e.clientY);
          }
        } else {
          this.pendingEdgeSource = null;
          this.rerender();
        }
      } else if (this.mode === 'delete') {
        if (nodeEl) {
          this.callbacks.onDeleteNode(nodeEl.getAttribute('data-node-id'));
        } else if (edgeEl) {
          this.callbacks.onDeleteEdge(edgeEl.getAttribute('data-edge-id'));
        }
      } else if (this.mode === 'setStart') {
        if (nodeEl) {
          this.callbacks.onSetStart(nodeEl.getAttribute('data-node-id'));
        }
      }
    });

    this.svg.addEventListener('pointermove', e => {
      if (!this.draggingNodeId) return;
      const pt = this._toSvgCoords(e.clientX, e.clientY);
      const nx = Math.max(30, Math.min(VIEWBOX_W - 30, pt.x + this.dragOffset.x));
      const ny = Math.max(34, Math.min(VIEWBOX_H - 34, pt.y + this.dragOffset.y));
      this.didDrag = true;
      this.callbacks.onNodeMove(this.draggingNodeId, nx, ny);
    });

    const endDrag = e => {
      if (this.draggingNodeId) {
        this.draggingNodeId = null;
        try {
          this.svg.releasePointerCapture(e.pointerId);
        } catch {
          // ignore if not captured
        }
      }
    };
    this.svg.addEventListener('pointerup', endDrag);
    this.svg.addEventListener('pointercancel', endDrag);

    this.svg.addEventListener('dblclick', e => {
      const nodeEl = e.target.closest('[data-node-id]');
      if (nodeEl && this.mode === 'move') {
        this.callbacks.onSetStart(nodeEl.getAttribute('data-node-id'));
      }
    });
  }

  setMode(mode) {
    this.mode = mode;
    this.pendingEdgeSource = null;
    this.svg.dataset.mode = mode;
    this.rerender();
  }

  rerender() {
    if (this.lastGraph) {
      this.render(this.lastGraph, this.lastStep, this.lastOptions);
    }
  }

  render(graph, step, options = {}) {
    this.lastGraph = graph;
    this.lastStep = step;
    this.lastOptions = options;

    const {
      algoId = 'prims',
      startId = null,
      highlightedPath = [],
      showComponentRings = false
    } = options;

    this.edgeLayer.innerHTML = '';
    this.nodeLayer.innerHTML = '';
    this.overlayLayer.innerHTML = '';

    const nodeMap = new Map(graph.nodes.map(n => [n.id, n]));
    const nodeStates = step?.nodeStates ?? {};
    const edgeStates = step?.edgeStates ?? {};
    const edgeDirections = step?.edgeDirections ?? {};

    // Build highlighted path edge pairs if user clicked a Dijkstra target row
    const highlightedEdgeKeys = new Set();
    const highlightedNodes = new Set(highlightedPath);
    for (let i = 0; i < highlightedPath.length - 1; i++) {
      const u = highlightedPath[i];
      const v = highlightedPath[i + 1];
      highlightedEdgeKeys.add(u < v ? `${u}-${v}` : `${v}-${u}`);
    }

    // Component colors for Kruskal's
    const componentColorIndex = new Map();
    if (algoId === 'kruskals' && step?.dataStructure?.components && showComponentRings) {
      step.dataStructure.components.forEach((comp, idx) => {
        if (comp.length > 1) {
          comp.forEach(nid => componentColorIndex.set(nid, idx % 6));
        }
      });
    }

    // Render edges
    for (const edge of graph.edges) {
      const u = nodeMap.get(edge.source);
      const v = nodeMap.get(edge.target);
      if (!u || !v) continue;

      const state = edgeStates[edge.id] || 'default';
      const pairKey = u.id < v.id ? `${u.id}-${v.id}` : `${v.id}-${u.id}`;
      const isHighlightedPath = highlightedEdgeKeys.has(pairKey);

      const dx = v.x - u.x;
      const dy = v.y - u.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;

      // Trim endpoints to circle border
      let x1 = u.x + ux * (NODE_RADIUS + 2);
      let y1 = u.y + uy * (NODE_RADIUS + 2);
      let x2 = v.x - ux * (NODE_RADIUS + 2);
      let y2 = v.y - uy * (NODE_RADIUS + 2);

      // Reverse direction if Dijkstra SPT edge points v -> u
      let hasArrow = false;
      const dir = edgeDirections[edge.id];
      if (algoId === 'dijkstra' && dir && (state === 'accepted' || isHighlightedPath)) {
        hasArrow = true;
        if (dir.from === v.id && dir.to === u.id) {
          [x1, y1, x2, y2] = [x2, y2, x1, y1];
        }
      }

      const g = el('g', {
        class: `graph-edge state-${state} ${isHighlightedPath ? 'is-path-highlight' : ''}`,
        'data-edge-id': edge.id
      });

      // Invisible wider hit target for easy deleting/hovering
      g.appendChild(
        el('line', {
          x1,
          y1,
          x2,
          y2,
          class: 'edge-hit-target'
        })
      );

      const lineAttrs = {
        x1,
        y1,
        x2,
        y2,
        class: 'edge-line'
      };
      if (hasArrow) {
        lineAttrs['marker-end'] = isHighlightedPath ? 'url(#arrow-path)' : 'url(#arrow-accepted)';
      }
      g.appendChild(el('line', lineAttrs));

      // Weight pill at midpoint
      const mx = (u.x + v.x) / 2;
      const my = (u.y + v.y) / 2;
      const weightG = el('g', {
        class: 'edge-weight-pill',
        'data-edit-edge-id': edge.id,
        transform: `translate(${mx}, ${my})`
      });
      weightG.appendChild(
        el('rect', {
          x: -13,
          y: -11,
          width: 26,
          height: 22,
          rx: 7,
          class: 'edge-weight-bg'
        })
      );
      weightG.appendChild(
        el(
          'text',
          {
            x: 0,
            y: 4,
            'text-anchor': 'middle',
            class: 'edge-weight-text'
          },
          String(edge.weight)
        )
      );
      g.appendChild(weightG);

      this.edgeLayer.appendChild(g);
    }

    // Dijkstra dist map for badges
    const distMap = algoId === 'dijkstra' ? step?.dataStructure?.distMap : null;

    // Render nodes
    for (const node of graph.nodes) {
      const state = nodeStates[node.id] || 'default';
      const isStart = (algoId === 'prims' || algoId === 'dijkstra') && node.id === startId;
      const isPendingSrc = this.pendingEdgeSource === node.id;
      const isPathNode = highlightedNodes.has(node.id);
      const compIdx = componentColorIndex.get(node.id);

      const g = el('g', {
        class: [
          'graph-node',
          `state-${state}`,
          isStart ? 'is-start-node' : '',
          isPendingSrc ? 'is-pending-source' : '',
          isPathNode ? 'is-path-highlight' : ''
        ]
          .filter(Boolean)
          .join(' '),
        'data-node-id': node.id,
        transform: `translate(${node.x}, ${node.y})`
      });

      if (compIdx !== undefined) {
        g.appendChild(
          el('circle', {
            r: NODE_RADIUS + 6,
            class: `node-comp-ring comp-${compIdx}`
          })
        );
      }

      if (state === 'current' || isPendingSrc) {
        g.appendChild(
          el('circle', {
            r: NODE_RADIUS + 6,
            class: 'node-pulse-ring'
          })
        );
      }

      g.appendChild(
        el('circle', {
          r: NODE_RADIUS,
          class: 'node-circle'
        })
      );

      g.appendChild(
        el(
          'text',
          {
            x: 0,
            y: 5,
            'text-anchor': 'middle',
            class: 'node-label'
          },
          node.label
        )
      );

      if (isStart) {
        g.appendChild(
          el(
            'text',
            {
              x: 0,
              y: -NODE_RADIUS - 8,
              'text-anchor': 'middle',
              class: 'node-start-tag'
            },
            'START'
          )
        );
      }

      if (distMap && node.id in distMap) {
        const d = distMap[node.id];
        const dText = d === Infinity || d === null ? '∞' : String(d);
        const badgeW = Math.max(28, dText.length * 8 + 14);
        const badgeG = el('g', {
          class: 'node-dist-badge',
          transform: `translate(0, ${NODE_RADIUS + 14})`
        });
        badgeG.appendChild(
          el('rect', {
            x: -badgeW / 2,
            y: -9,
            width: badgeW,
            height: 18,
            rx: 6,
            class: 'node-dist-bg'
          })
        );
        badgeG.appendChild(
          el(
            'text',
            {
              x: 0,
              y: 3.5,
              'text-anchor': 'middle',
              class: 'node-dist-text'
            },
            `d:${dText}`
          )
        );
        g.appendChild(badgeG);
      }

      this.nodeLayer.appendChild(g);
    }

    // Pending edge hint overlay
    if (this.mode === 'addEdge' && this.pendingEdgeSource) {
      this.overlayLayer.appendChild(
        el(
          'text',
          {
            x: VIEWBOX_W / 2,
            y: 22,
            'text-anchor': 'middle',
            class: 'canvas-hint-text'
          },
          `Select target node to connect from ${this.pendingEdgeSource} (or click empty space to cancel)`
        )
      );
    }
  }
}
