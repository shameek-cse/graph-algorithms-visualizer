/**
 * Main application controller: state management, playback engine,
 * inline weight popover, keyboard shortcuts, and view orchestration.
 */

import { PRESETS, cloneGraph, generateRandomGraph } from './presets.js';
import { ALGO_META, reconstructPath, runAlgorithm } from './algorithms.js';
import { GraphCanvas } from './graphCanvas.js';
import {
  renderNarration,
  renderDataStructure,
  renderPseudocode,
  renderGuide,
  renderComparisonView
} from './inspector.js';

const state = {
  algoId: 'prims', // 'prims' | 'kruskals' | 'dijkstra' | 'compare'
  presetId: 'classic',
  graph: cloneGraph(PRESETS.classic),
  startId: PRESETS.classic.defaultStart,
  steps: [],
  stepIndex: 0,
  isPlaying: false,
  speed: 1,
  playTimer: null,
  selectedTargetId: null,
  inspectorTab: 'execution', // 'execution' | 'guide'
  editorMode: 'move',
  popoverAction: null // { type: 'add'|'edit', source, target, edgeId }
};

const dom = {};
let canvas = null;

function nextNodeId(nodes) {
  const used = new Set(nodes.map(n => n.id));
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const ch of letters) {
    if (!used.has(ch)) return ch;
  }
  let idx = 1;
  while (used.has(`N${idx}`)) idx++;
  return `N${idx}`;
}

function recomputeSteps(keepEnd = false) {
  stopPlayback();
  const activeAlgo = state.algoId === 'compare' ? 'prims' : state.algoId;
  if (!state.graph.nodes.some(n => n.id === state.startId)) {
    state.startId = state.graph.nodes[0]?.id ?? null;
  }
  state.steps = runAlgorithm(activeAlgo, state.graph, state.startId);
  state.stepIndex = keepEnd ? Math.max(0, state.steps.length - 1) : 0;
  state.selectedTargetId = null;
  renderAll();
}

function stopPlayback() {
  state.isPlaying = false;
  if (state.playTimer) {
    clearInterval(state.playTimer);
    state.playTimer = null;
  }
  updatePlayButton();
}

function startPlayback() {
  if (state.algoId === 'compare' || state.steps.length <= 1) return;
  if (state.stepIndex >= state.steps.length - 1) {
    state.stepIndex = 0;
  }
  state.isPlaying = true;
  updatePlayButton();

  const delayMs = Math.round(1150 / state.speed);
  state.playTimer = setInterval(() => {
    if (state.stepIndex < state.steps.length - 1) {
      state.stepIndex++;
      renderStepOnly();
    } else {
      stopPlayback();
    }
  }, delayMs);
}

function togglePlayback() {
  if (state.isPlaying) stopPlayback();
  else startPlayback();
}

function goToStep(idx) {
  if (!state.steps.length) return;
  stopPlayback();
  state.stepIndex = Math.max(0, Math.min(state.steps.length - 1, idx));
  renderStepOnly();
}

function updatePlayButton() {
  if (!dom.btnPlay) return;
  dom.btnPlay.innerHTML = state.isPlaying
    ? '<span aria-hidden="true">⏸</span> Pause'
    : '<span aria-hidden="true">▶</span> Play';
  dom.btnPlay.classList.toggle('is-playing', state.isPlaying);
}

function renderStartSelector() {
  const disabled = state.algoId === 'kruskals' || state.graph.nodes.length === 0;
  dom.startSelect.innerHTML = '';
  if (!state.graph.nodes.length) {
    const opt = document.createElement('option');
    opt.textContent = '—';
    dom.startSelect.appendChild(opt);
  } else {
    for (const n of state.graph.nodes) {
      const opt = document.createElement('option');
      opt.value = n.id;
      opt.textContent = `Start: ${n.label}`;
      if (n.id === state.startId) opt.selected = true;
      dom.startSelect.appendChild(opt);
    }
  }
  dom.startSelect.disabled = disabled;
  dom.startWrap.title =
    state.algoId === 'kruskals'
      ? "Kruskal's algorithm sorts all edges globally and has no start vertex"
      : 'Choose starting vertex';
  dom.startWrap.classList.toggle('is-disabled', disabled);
}

function renderStepOnly() {
  const step = state.steps[state.stepIndex];
  const highlightedPath =
    state.algoId === 'dijkstra' && state.selectedTargetId && step?.dataStructure?.prevMap
      ? reconstructPath(step.dataStructure.prevMap, state.selectedTargetId)
      : [];

  canvas.render(state.graph, step, {
    algoId: state.algoId,
    startId: state.startId,
    highlightedPath,
    showComponentRings: state.algoId === 'kruskals'
  });

  renderNarration(dom.narrationBox, step, state.stepIndex, state.steps.length);
  renderDataStructure(dom.dsBox, step, {
    selectedTargetId: state.selectedTargetId,
    onSelectTarget: nid => {
      state.selectedTargetId = nid;
      renderStepOnly();
    }
  });
  renderPseudocode(dom.pseudoBox, state.algoId, step?.pseudoLine ?? -1);

  // Scrubber & metric badge
  dom.scrubber.max = Math.max(0, state.steps.length - 1);
  dom.scrubber.value = state.stepIndex;
  dom.stepReadout.textContent = `${state.stepIndex + 1} / ${state.steps.length}`;
  dom.btnPrev.disabled = state.stepIndex <= 0;
  dom.btnReset.disabled = state.stepIndex <= 0;
  dom.btnNext.disabled = state.stepIndex >= state.steps.length - 1;
  dom.btnEnd.disabled = state.stepIndex >= state.steps.length - 1;

  if (step?.metrics) {
    dom.metricBadge.innerHTML = `${step.metrics.label}: <strong>${step.metrics.value}</strong>`;
  }
}

function renderAll() {
  const isCompare = state.algoId === 'compare';
  dom.workbench.classList.toggle('is-hidden', isCompare);
  dom.compareView.classList.toggle('is-hidden', !isCompare);

  // Update algo tabs
  document.querySelectorAll('[data-algo-tab]').forEach(btn => {
    btn.classList.toggle('is-active', btn.getAttribute('data-algo-tab') === state.algoId);
  });

  renderStartSelector();

  if (isCompare) {
    stopPlayback();
    renderComparisonView(dom.compareView, state.graph, state.startId);
    return;
  }

  // Update inspector sub-tabs
  dom.tabExec.classList.toggle('is-active', state.inspectorTab === 'execution');
  dom.tabGuide.classList.toggle('is-active', state.inspectorTab === 'guide');
  dom.execPane.classList.toggle('is-hidden', state.inspectorTab !== 'execution');
  dom.guidePane.classList.toggle('is-hidden', state.inspectorTab !== 'guide');

  renderGuide(dom.guidePane, state.algoId);

  // Show/hide Dijkstra note in legend
  dom.legendDistItem.classList.toggle('is-hidden', state.algoId !== 'dijkstra');
  dom.algoHeaderTitle.textContent = ALGO_META[state.algoId].name;
  dom.algoHeaderCat.textContent = ALGO_META[state.algoId].category;

  renderStepOnly();
}

function openWeightPopover({ type, source, target, edgeId, clientX, clientY, defaultWeight }) {
  state.popoverAction = { type, source, target, edgeId };
  dom.weightTitle.textContent =
    type === 'add' ? `Weight for ${source} — ${target}` : `Edit edge weight`;
  dom.weightInput.value = String(defaultWeight ?? 4);
  dom.weightPopover.classList.remove('is-hidden');

  const pad = 16;
  const popW = 220;
  const popH = 120;
  const left = Math.max(pad, Math.min(window.innerWidth - popW - pad, clientX - popW / 2));
  const top = Math.max(pad, Math.min(window.innerHeight - popH - pad, clientY - popH - 12));
  dom.weightPopover.style.left = `${left}px`;
  dom.weightPopover.style.top = `${top}px`;

  setTimeout(() => {
    dom.weightInput.focus();
    dom.weightInput.select();
  }, 10);
}

function closeWeightPopover() {
  state.popoverAction = null;
  dom.weightPopover.classList.add('is-hidden');
}

function commitWeightPopover() {
  if (!state.popoverAction) return;
  const parsed = parseInt(dom.weightInput.value, 10);
  const weight = Number.isFinite(parsed) ? Math.max(1, Math.min(99, parsed)) : 1;

  if (state.popoverAction.type === 'add') {
    const { source, target } = state.popoverAction;
    const existing = state.graph.edges.find(
      e => (e.source === source && e.target === target) || (e.source === target && e.target === source)
    );
    if (existing) {
      existing.weight = weight;
    } else {
      state.graph.edges.push({
        id: `e${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        source,
        target,
        weight
      });
    }
  } else if (state.popoverAction.type === 'edit') {
    const edge = state.graph.edges.find(e => e.id === state.popoverAction.edgeId);
    if (edge) edge.weight = weight;
  }

  closeWeightPopover();
  recomputeSteps(false);
}

function setEditorMode(mode) {
  state.editorMode = mode;
  canvas.setMode(mode);
  document.querySelectorAll('[data-editor-mode]').forEach(btn => {
    btn.classList.toggle('is-active', btn.getAttribute('data-editor-mode') === mode);
  });
  const hints = {
    move: 'Drag nodes to rearrange • Click any edge weight to edit • Double-click node to set Start',
    addNode: 'Click anywhere on empty canvas to add a new vertex',
    addEdge: 'Click a source vertex, then a target vertex to create a weighted edge',
    delete: 'Click any vertex or edge to remove it from the graph',
    setStart: 'Click any vertex to mark it as the Start node'
  };
  dom.editorHint.textContent = hints[mode] || '';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('graph-viz-theme', theme);
  dom.themeBtn.textContent = theme === 'dark' ? '☀ Light' : '☾ Dark';
}

function init() {
  dom.workbench = document.getElementById('workbench');
  dom.compareView = document.getElementById('compare-view');
  dom.presetSelect = document.getElementById('preset-select');
  dom.startSelect = document.getElementById('start-select');
  dom.startWrap = document.getElementById('start-select-wrap');
  dom.themeBtn = document.getElementById('btn-theme');
  dom.presetDesc = document.getElementById('preset-desc');
  dom.editorHint = document.getElementById('editor-hint');

  dom.narrationBox = document.getElementById('narration-box');
  dom.dsBox = document.getElementById('ds-box');
  dom.pseudoBox = document.getElementById('pseudo-box');
  dom.guidePane = document.getElementById('guide-pane');
  dom.execPane = document.getElementById('execution-pane');
  dom.tabExec = document.getElementById('tab-execution');
  dom.tabGuide = document.getElementById('tab-guide');

  dom.algoHeaderTitle = document.getElementById('algo-header-title');
  dom.algoHeaderCat = document.getElementById('algo-header-cat');
  dom.legendDistItem = document.getElementById('legend-dist-item');

  dom.btnReset = document.getElementById('btn-reset');
  dom.btnPrev = document.getElementById('btn-prev');
  dom.btnPlay = document.getElementById('btn-play');
  dom.btnNext = document.getElementById('btn-next');
  dom.btnEnd = document.getElementById('btn-end');
  dom.scrubber = document.getElementById('step-scrubber');
  dom.stepReadout = document.getElementById('step-readout');
  dom.speedSelect = document.getElementById('speed-select');
  dom.metricBadge = document.getElementById('metric-badge');

  dom.weightPopover = document.getElementById('weight-popover');
  dom.weightTitle = document.getElementById('weight-popover-title');
  dom.weightInput = document.getElementById('weight-input');

  // Theme
  const savedTheme = localStorage.getItem('graph-viz-theme') || 'light';
  applyTheme(savedTheme);
  dom.themeBtn.addEventListener('click', () => {
    const curr = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(curr === 'dark' ? 'light' : 'dark');
  });

  // Populate presets
  for (const preset of Object.values(PRESETS)) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.name;
    dom.presetSelect.appendChild(opt);
  }
  dom.presetSelect.value = state.presetId;
  dom.presetDesc.textContent = PRESETS[state.presetId].description;

  dom.presetSelect.addEventListener('change', () => {
    const id = dom.presetSelect.value;
    if (!PRESETS[id]) return;
    state.presetId = id;
    state.graph = cloneGraph(PRESETS[id]);
    state.startId = PRESETS[id].defaultStart;
    dom.presetDesc.textContent = PRESETS[id].description;
    recomputeSteps(false);
  });

  document.getElementById('btn-random').addEventListener('click', () => {
    state.graph = generateRandomGraph(7);
    state.startId = state.graph.nodes[0]?.id ?? null;
    dom.presetDesc.textContent = 'Custom randomly generated connected weighted graph.';
    recomputeSteps(false);
  });

  document.getElementById('btn-restore-preset').addEventListener('click', () => {
    const p = PRESETS[state.presetId] || PRESETS.classic;
    state.graph = cloneGraph(p);
    state.startId = p.defaultStart;
    dom.presetDesc.textContent = p.description;
    recomputeSteps(false);
  });

  document.getElementById('btn-clear').addEventListener('click', () => {
    state.graph = { nodes: [], edges: [] };
    state.startId = null;
    dom.presetDesc.textContent = 'Blank canvas — switch to "Add Node" to build your own graph.';
    setEditorMode('addNode');
    recomputeSteps(false);
  });

  dom.startSelect.addEventListener('change', () => {
    state.startId = dom.startSelect.value;
    recomputeSteps(false);
  });

  // Algorithm tabs
  document.querySelectorAll('[data-algo-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.algoId = btn.getAttribute('data-algo-tab');
      if (state.algoId === 'compare') {
        renderAll();
      } else {
        recomputeSteps(false);
      }
    });
  });

  // Inspector sub-tabs
  dom.tabExec.addEventListener('click', () => {
    state.inspectorTab = 'execution';
    renderAll();
  });
  dom.tabGuide.addEventListener('click', () => {
    state.inspectorTab = 'guide';
    renderAll();
  });

  // Editor mode buttons
  document.querySelectorAll('[data-editor-mode]').forEach(btn => {
    btn.addEventListener('click', () => setEditorMode(btn.getAttribute('data-editor-mode')));
  });

  // SVG Canvas
  const svgEl = document.getElementById('graph-svg');
  canvas = new GraphCanvas(svgEl, {
    onNodeMove: (nodeId, x, y) => {
      const node = state.graph.nodes.find(n => n.id === nodeId);
      if (node) {
        node.x = x;
        node.y = y;
        renderStepOnly();
      }
    },
    onAddNode: (x, y) => {
      const id = nextNodeId(state.graph.nodes);
      state.graph.nodes.push({ id, label: id, x, y });
      if (!state.startId) state.startId = id;
      recomputeSteps(false);
    },
    onAddEdge: (source, target, clientX, clientY) => {
      const existing = state.graph.edges.find(
        e => (e.source === source && e.target === target) || (e.source === target && e.target === source)
      );
      openWeightPopover({
        type: 'add',
        source,
        target,
        clientX,
        clientY,
        defaultWeight: existing ? existing.weight : Math.floor(Math.random() * 8) + 2
      });
    },
    onRequestEditWeight: (edgeId, clientX, clientY) => {
      const edge = state.graph.edges.find(e => e.id === edgeId);
      if (!edge) return;
      openWeightPopover({
        type: 'edit',
        edgeId,
        clientX,
        clientY,
        defaultWeight: edge.weight
      });
    },
    onDeleteNode: nodeId => {
      state.graph.nodes = state.graph.nodes.filter(n => n.id !== nodeId);
      state.graph.edges = state.graph.edges.filter(e => e.source !== nodeId && e.target !== nodeId);
      if (state.startId === nodeId) {
        state.startId = state.graph.nodes[0]?.id ?? null;
      }
      recomputeSteps(false);
    },
    onDeleteEdge: edgeId => {
      state.graph.edges = state.graph.edges.filter(e => e.id !== edgeId);
      recomputeSteps(false);
    },
    onSetStart: nodeId => {
      state.startId = nodeId;
      recomputeSteps(false);
    }
  });
  setEditorMode('move');

  // Weight popover events
  document.getElementById('weight-apply').addEventListener('click', commitWeightPopover);
  document.getElementById('weight-cancel').addEventListener('click', closeWeightPopover);
  dom.weightInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitWeightPopover();
    } else if (e.key === 'Escape') {
      closeWeightPopover();
    }
  });

  // Playback controls
  dom.btnReset.addEventListener('click', () => goToStep(0));
  dom.btnPrev.addEventListener('click', () => goToStep(state.stepIndex - 1));
  dom.btnPlay.addEventListener('click', togglePlayback);
  dom.btnNext.addEventListener('click', () => goToStep(state.stepIndex + 1));
  dom.btnEnd.addEventListener('click', () => goToStep(state.steps.length - 1));
  dom.scrubber.addEventListener('input', () => goToStep(parseInt(dom.scrubber.value, 10)));
  dom.speedSelect.addEventListener('change', () => {
    state.speed = parseFloat(dom.speedSelect.value) || 1;
    if (state.isPlaying) {
      stopPlayback();
      startPlayback();
    }
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (state.algoId === 'compare') return;

    if (e.code === 'Space') {
      e.preventDefault();
      togglePlayback();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goToStep(state.stepIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goToStep(state.stepIndex - 1);
    } else if (e.key === 'r' || e.key === 'R') {
      goToStep(0);
    }
  });

  recomputeSteps(false);
}

document.addEventListener('DOMContentLoaded', init);
