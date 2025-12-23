import React, { useRef, useEffect, useState } from 'react';

// CircuitSim — Realistic visuals + extended digital set (updated full file)
// - Realistic drawn component shapes for passives and gates
// - Full gate family: AND, OR, NAND, NOR, XOR, XNOR, NOT
// - Sequential: DFF (level), DFF_EDGE (rising), JKFF, TFF, SHIFT4 (4‑bit)
// - Gates drive analog nets through finite output resistance via Norton model
// - Flip‑flops/shift‑registers keep persistent state (seqState ref)
// - DC hybrid steady‑state; edge detection approximated by previous clock level

const GRID_SIZE = 40;
const CANVAS_W = 1000;
const CANVAS_H = 640;
const COMP_W = 110;
const COMP_H = 70;
const PIN_RADIUS = 6;
const PIN_HIT = 12;
const LOGIC_THRESHOLD = 2.5; // V
const VCC_LEVEL = 5; // V

function CircuitSim() {
  const canvasRef = useRef(null);
  const [components, setComponents] = useState([]);
  const [wires, setWires] = useState([]);
  const [selectedType, setSelectedType] = useState('Resistor');
  const nextId = useRef(1);
  const [tempWire, setTempWire] = useState(null);
  const [mousePos, setMousePos] = useState(null);
  const [validation, setValidation] = useState({ issues: [], badWires: new Set(), badPins: new Set(), badComps: new Set() });

  // persistent state for sequential elements
  const seqState = useRef({});

  useEffect(() => { drawAll(); }, []);
  useEffect(() => {
    const res = validateCircuit();
    setValidation(res);
    drawAll();
    // eslint-disable-next-line
  }, [components, wires, tempWire, mousePos]);

  const getCtx = () => { const c = canvasRef.current; if (!c) return null; return c.getContext('2d'); };

  // pin layouts for components
  const getPinPositions = (comp) => {
    const cx = comp.x, cy = comp.y;
    switch (comp.type) {
      case 'Resistor': case 'Battery': case 'Diode': case 'LED': case 'Capacitor': case 'Inductor':
        return [{ x: cx - COMP_W / 2, y: cy }, { x: cx + COMP_W / 2, y: cy }];
      case 'NPN':
        return [{ x: cx - COMP_W / 2, y: cy }, { x: cx, y: cy + COMP_H / 2 }, { x: cx + COMP_W / 2, y: cy }];
      case 'NOT':
        return [{ x: cx - COMP_W / 2, y: cy }, { x: cx + COMP_W / 2 + 8, y: cy }];
      case 'AND': case 'NAND': case 'OR': case 'NOR': case 'XOR': case 'XNOR':
        return [
          { x: cx - COMP_W / 2, y: cy - 12 },
          { x: cx - COMP_W / 2, y: cy + 12 },
          { x: cx + COMP_W / 2, y: cy }
        ];
      case 'DFF': // D, Qbar, Q, CLK
      case 'DFF_EDGE':
        return [
          { x: cx - COMP_W / 2, y: cy },
          { x: cx, y: cy - COMP_H / 2 },
          { x: cx + COMP_W / 2, y: cy },
          { x: cx, y: cy + COMP_H / 2 }
        ];
      case 'JKFF': // J, K, Q, CLK
        return [
          { x: cx - COMP_W / 2, y: cy - 12 },
          { x: cx - COMP_W / 2, y: cy + 12 },
          { x: cx + COMP_W / 2, y: cy },
          { x: cx, y: cy + COMP_H / 2 }
        ];
      case 'TFF': // T, Q, CLK
        return [
          { x: cx - COMP_W / 2, y: cy },
          { x: cx + COMP_W / 2, y: cy },
          { x: cx, y: cy + COMP_H / 2 }
        ];
      case 'SHIFT4': // SI, CLK, (Q bus / anchor)
        return [
          { x: cx - COMP_W/2, y: cy },
          { x: cx, y: cy + COMP_H/2 },
          { x: cx + COMP_W/2, y: cy }
        ];
      case 'OpAmp': // -, +, V+, V-, OUT
        return [
          { x: cx - COMP_W/2, y: cy - COMP_H/4 },
          { x: cx - COMP_W/2, y: cy + COMP_H/4 },
          { x: cx, y: cy - COMP_H/2 },
          { x: cx, y: cy + COMP_H/2 },
          { x: cx + COMP_W/2, y: cy }
        ];
      case 'MOSFET_N': // Gate, Source, Drain
        return [
          { x: cx - COMP_W/2, y: cy },
          { x: cx, y: cy + COMP_H/2 },
          { x: cx + COMP_W/2, y: cy }
        ];
      case 'MOSFET_P': // Gate, Source, Drain
        return [
          { x: cx - COMP_W/2, y: cy },
          { x: cx, y: cy + COMP_H/2 },
          { x: cx + COMP_W/2, y: cy }
        ];
      case 'Switch': // Two terminals
        return [
          { x: cx - COMP_W/2, y: cy },
          { x: cx + COMP_W/2, y: cy }
        ];
      default:
        return [{ x: cx - COMP_W / 2, y: cy }, { x: cx + COMP_W / 2, y: cy }];
    }
  };

  const snapToGridCenter = (xRaw, yRaw) => ({
    x: Math.floor(xRaw / GRID_SIZE) * GRID_SIZE + GRID_SIZE / 2,
    y: Math.floor(yRaw / GRID_SIZE) * GRID_SIZE + GRID_SIZE / 2
  });

  const findNearestPin = (xRaw, yRaw) => {
    let best = null;
    components.forEach(c => {
      const pins = getPinPositions(c);
      pins.forEach((p, idx) => {
        const d = Math.hypot(xRaw - p.x, yRaw - p.y);
        if (d <= PIN_HIT && (best === null || d < best.dist))
          best = { compId: c.id, pinIndex: idx, x: p.x, y: p.y, dist: d };
      });
    });
    return best;
  };

  class UF { constructor() { this.parent = {}; } id(k) { if (!(k in this.parent)) this.parent[k] = k; return this.parent[k]; } find(k) { if (!(k in this.parent)) return null; if (this.parent[k] === k) return k; this.parent[k] = this.find(this.parent[k]); return this.parent[k]; } union(a, b) { this.id(a); this.id(b); const ra = this.find(a); const rb = this.find(b); if (ra !== rb) this.parent[rb] = ra; } }

  const computeNets = () => {
    const uf = new UF();
    components.forEach(c => { const pins = getPinPositions(c); pins.forEach((_, idx) => uf.id(`${c.id}:${idx}`)); });
    wires.forEach(w => uf.union(`${w.from.compId}:${w.from.pinIndex}`, `${w.to.compId}:${w.to.pinIndex}`));
    const pinNet = {};
    components.forEach(c => { const pins = getPinPositions(c); pins.forEach((_, idx) => pinNet[`${c.id}:${idx}`] = uf.find(`${c.id}:${idx}`)); });
    return pinNet;
  };

  // ---------- SOLVER (Norton drivers for finite rOut) ----------
  const solveCircuitMNA = (drivers = []) => {
    const pinNet = computeNets();
    const nets = Array.from(new Set(Object.values(pinNet))).filter(n => n !== null);
    if (nets.length === 0) return null;

    // Pick ground as battery negative if present
    const battery = components.find(c => c.type === 'Battery');
    let groundNet = nets[0];
    if (battery) {
      const negKey = `${battery.id}:1`;
      if (pinNet[negKey]) groundNet = pinNet[negKey];
    }

    const nodeMap = {}; let nodeCount = 0; nets.forEach(n => { if (n === groundNet) return; nodeMap[n] = nodeCount++; });

    // Batteries are true voltage sources (MNA rows)
    const voltageSources = [];
    components.forEach(c => {
      if (c.type === 'Battery')
        voltageSources.push({ aNet: pinNet[`${c.id}:0`], bNet: pinNet[`${c.id}:1`], voltage: c.voltage ?? VCC_LEVEL, compId: c.id });
    });

    const M = voltageSources.length; const N = nodeCount; const size = N + M;
    if (size === 0) return { nodeVoltages: {}, compStates: {}, groundNet, pinNet };

    const A = Array.from({ length: size }, () => Array(size).fill(0));
    const b = Array(size).fill(0);

    const addConductanceBetween = (netA, netB, G) => {
      const ia = (netA in nodeMap) ? nodeMap[netA] : undefined;
      const ib = (netB in nodeMap) ? nodeMap[netB] : undefined;
      if (ia !== undefined) A[ia][ia] += G;
      if (ib !== undefined) A[ib][ib] += G;
      if (ia !== undefined && ib !== undefined) { A[ia][ib] -= G; A[ib][ia] -= G; }
    };

    const addConductanceToGround = (net, G) => {
      const i = (net in nodeMap) ? nodeMap[net] : undefined;
      if (i !== undefined) A[i][i] += G;
    };

    const addCurrentIntoNode = (net, I) => {
      const i = (net in nodeMap) ? nodeMap[net] : undefined;
      if (i !== undefined) b[i] += I;
    };

    // Passive approximations
    components.forEach(c => {
      if (c.type === 'Resistor') {
        const netA = pinNet[`${c.id}:0`], netB = pinNet[`${c.id}:1`];
        const R = c.value ?? 1000, G = 1 / R;
        addConductanceBetween(netA, netB, G);
      } else if (c.type === 'Diode' || c.type === 'LED') {
        // tiny leakage to avoid floating islands
        const netA = pinNet[`${c.id}:0`], netB = pinNet[`${c.id}:1`];
        addConductanceBetween(netA, netB, 1e-9);
      } else if (c.type === 'Inductor') {
        const netA = pinNet[`${c.id}:0`], netB = pinNet[`${c.id}:1`];
        addConductanceBetween(netA, netB, 1 / 1e-3);
      } else if (c.type === 'Capacitor') {
        // open at DC
      }
    });

    // Norton drivers (finite rOut): current source to node + shunt G to ground
    const driverBook = [];
    drivers.forEach((d, i) => {
      const net = d.net;
      const Vth = d.voltage; // 0 or 5V
      const rOut = Math.max(1e-3, d.rOut ?? 100);
      const G = 1 / rOut;
      const In = Vth * G; // inject into node
      if (net !== groundNet) {
        addConductanceToGround(net, G);
        addCurrentIntoNode(net, In);
      }
      driverBook.push({ net, Vth, G, id: `drv${i}` });
    });

    // Voltage source rows
    voltageSources.forEach((vs, k) => {
      const row = N + k;
      const aIdx = (vs.aNet in nodeMap) ? nodeMap[vs.aNet] : undefined;
      const bIdx = (vs.bNet in nodeMap) ? nodeMap[vs.bNet] : undefined;
      if (aIdx !== undefined) { A[row][aIdx] = 1; A[aIdx][row] = 1; }
      if (bIdx !== undefined) { A[row][bIdx] = -1; A[bIdx][row] = -1; }
      b[row] = vs.voltage;
    });

    // Solve dense system by Gauss-Jordan
    const solveLinear = (mat, rhs) => {
      const n = mat.length; const Mx = mat.map(r => r.slice()); const bx = rhs.slice();
      for (let i = 0; i < n; i++) {
        let maxRow = i; let maxVal = Math.abs(Mx[i][i]);
        for (let r = i + 1; r < n; r++) { const v = Math.abs(Mx[r][i]); if (v > maxVal) { maxVal = v; maxRow = r; } }
        if (Math.abs(Mx[maxRow][i]) < 1e-12) return null;
        if (maxRow !== i) { [Mx[i], Mx[maxRow]] = [Mx[maxRow], Mx[i]]; [bx[i], bx[maxRow]] = [bx[maxRow], bx[i]]; }
        const pivot = Mx[i][i];
        for (let c = i; c < n; c++) Mx[i][c] /= pivot; bx[i] /= pivot;
        for (let r = 0; r < n; r++) {
          if (r === i) continue;
          const f = Mx[r][i]; if (Math.abs(f) < 1e-15) continue;
          for (let c = i; c < n; c++) Mx[r][c] -= f * Mx[i][c];
          bx[r] -= f * bx[i];
        }
      }
      return bx;
    };

    const x = solveLinear(A, b);
    if (!x) return null;

    const nodeVoltages = {}; Object.entries(nodeMap).forEach(([net, idx]) => { nodeVoltages[net] = x[idx]; }); nodeVoltages[groundNet] = 0;

    // Component states (V/I)
    const compStates = {};

    components.forEach(c => {
      if (c.type === 'Resistor' || c.type === 'Diode' || c.type === 'LED' || c.type === 'Inductor') {
        const p0 = `${c.id}:0`, p1 = `${c.id}:1`;
        const v0 = nodeVoltages[pinNet[p0]] ?? 0; const v1 = nodeVoltages[pinNet[p1]] ?? 0;
        let I = 0; const V = v0 - v1;
        if (c.type === 'Resistor') I = V / (c.value ?? 1000);
        else if (c.type === 'Inductor') I = V / 1e-3;
        else if (c.type === 'Diode' || c.type === 'LED') {
          const Vf = c.vf ?? (c.type === 'LED' ? 2 : 0.7);
          const R = c.value ?? 100;
          I = V > Vf ? (V - Vf) / R : 0;
        }
        compStates[c.id] = { V, I };
      } else if (c.type === 'Capacitor') {
        const p0 = `${c.id}:0`, p1 = `${c.id}:1`;
        const v0 = nodeVoltages[pinNet[p0]] ?? 0; const v1 = nodeVoltages[pinNet[p1]] ?? 0;
        compStates[c.id] = { V: v0 - v1, I: 0 };
      } else if (c.type === 'Battery') {
        const idx = N + voltageSources.findIndex(vs => vs.compId === c.id);
        compStates[c.id] = { V: c.voltage ?? VCC_LEVEL, I: x[idx] };
      } else {
        compStates[c.id] = { V: null, I: null };
      }
    });

    // Driver currents (approx output pin current); keep net for validation
    driverBook.forEach(d => {
      const Vnet = nodeVoltages[d.net] ?? 0;
      const I = d.G * (d.Vth - Vnet); // positive means sourcing into node
      compStates[d.id] = { V: d.Vth, I, net: d.net };
    });

    return { nodeVoltages, compStates, groundNet, pinNet };
  };

  // ---------- DIGITAL + HYBRID ----------
  const computeDigitalFromAnalogAndState = (solver) => {
    const digital = {}; if (!solver) return digital; const { nodeVoltages, pinNet } = solver;
    Object.entries(pinNet).forEach(([pinKey, root]) => { const v = nodeVoltages[root]; if (typeof v === 'number') digital[root] = v >= LOGIC_THRESHOLD; });

    // combinational gates (fixed point up to 20 iters)
    let changed = true; let iter = 0;
    while (changed && iter < 20) {
      changed = false; iter++;
      components.forEach(c => {
        if (['AND','OR','NAND','NOR','XOR','XNOR','NOT'].includes(c.type)) {
          if (c.type === 'NOT') {
            const inNet = pinNet[`${c.id}:0`]; const outNet = pinNet[`${c.id}:1`];
            const inVal = !!digital[inNet]; const outVal = !inVal;
            if (digital[outNet] !== outVal) { digital[outNet] = outVal; changed = true; }
          } else {
            const aNet = pinNet[`${c.id}:0`]; const bNet = pinNet[`${c.id}:1`]; const outNet = pinNet[`${c.id}:2`];
            const aVal = !!digital[aNet]; const bVal = !!digital[bNet];
            let outVal = false;
            switch (c.type) {
              case 'AND': outVal = aVal && bVal; break;
              case 'OR': outVal = aVal || bVal; break;
              case 'NAND': outVal = !(aVal && bVal); break;
              case 'NOR': outVal = !(aVal || bVal); break;
              case 'XOR': outVal = (aVal !== bVal); break;
              case 'XNOR': outVal = (aVal === bVal); break;
              default: break;
            }
            if (digital[outNet] !== outVal) { digital[outNet] = outVal; changed = true; }
          }
        }
      });
    }

    // sequential elements
    components.forEach(c => {
      if (c.type === 'DFF') {
        const dNet = solver.pinNet[`${c.id}:0`];
        const qBarNet = solver.pinNet[`${c.id}:1`];
        const qNet = solver.pinNet[`${c.id}:2`];
        const clkNet = solver.pinNet[`${c.id}:3`];
        const dVal = !!digital[dNet]; const clkVal = !!digital[clkNet];
        if (!seqState.current[c.id]) seqState.current[c.id] = { q: false };
        if (clkVal) seqState.current[c.id].q = dVal;
        const qOut = !!seqState.current[c.id].q; digital[qNet] = qOut; digital[qBarNet] = !qOut;
      } else if (c.type === 'DFF_EDGE') {
        const dNet = solver.pinNet[`${c.id}:0`];
        const qBarNet = solver.pinNet[`${c.id}:1`];
        const qNet = solver.pinNet[`${c.id}:2`];
        const clkNet = solver.pinNet[`${c.id}:3`];
        const dVal = !!digital[dNet]; const clkVal = !!digital[clkNet];
        if (!seqState.current[c.id]) seqState.current[c.id] = { q: false, lastClk: false };
        if (clkVal && !seqState.current[c.id].lastClk) seqState.current[c.id].q = dVal; // rising
        seqState.current[c.id].lastClk = clkVal;
        const qOut = !!seqState.current[c.id].q; digital[qNet] = qOut; digital[qBarNet] = !qOut;
      } else if (c.type === 'JKFF') {
        const jNet = solver.pinNet[`${c.id}:0`];
        const kNet = solver.pinNet[`${c.id}:1`];
        const qNet = solver.pinNet[`${c.id}:2`];
        const clkNet = solver.pinNet[`${c.id}:3`];
        const j = !!digital[jNet]; const k = !!digital[kNet]; const clk = !!digital[clkNet];
        if (!seqState.current[c.id]) seqState.current[c.id] = { q: false, lastClk: false };
        if (clk && !seqState.current[c.id].lastClk) {
          const prev = !!seqState.current[c.id].q; let next = prev;
          if (!j && !k) next = prev; else if (!j && k) next = false; else if (j && !k) next = true; else if (j && k) next = !prev;
          seqState.current[c.id].q = next;
        }
        seqState.current[c.id].lastClk = clk; digital[qNet] = !!seqState.current[c.id].q;
      } else if (c.type === 'TFF') {
        const tNet = solver.pinNet[`${c.id}:0`];
        const qNet = solver.pinNet[`${c.id}:1`];
        const clkNet = solver.pinNet[`${c.id}:2`];
        const t = !!digital[tNet]; const clk = !!digital[clkNet];
        if (!seqState.current[c.id]) seqState.current[c.id] = { q: false, lastClk: false };
        if (clk && !seqState.current[c.id].lastClk) { if (t) seqState.current[c.id].q = !seqState.current[c.id].q; }
        seqState.current[c.id].lastClk = clk; digital[qNet] = !!seqState.current[c.id].q;
      } else if (c.type === 'SHIFT4') {
        const siNet = solver.pinNet[`${c.id}:0`];
        const clkNet = solver.pinNet[`${c.id}:1`];
        const si = !!digital[siNet]; const clk = !!digital[clkNet];
        if (!seqState.current[c.id]) seqState.current[c.id] = { bits: [false, false, false, false], lastClk: false };
        if (clk && !seqState.current[c.id].lastClk) {
          const b = seqState.current[c.id].bits.slice();
          b.pop(); b.unshift(si);
          seqState.current[c.id].bits = b;
        }
        seqState.current[c.id].lastClk = clk;
      }
    });

    return digital;
  };

  const evaluateHybrid = () => {
    let drivers = []; let solver = null; let digital = {};
    for (let iter = 0; iter < 6; iter++) {
      solver = solveCircuitMNA(drivers); if (!solver) break;
      digital = computeDigitalFromAnalogAndState(solver);
      const newDrivers = [];
      components.forEach(c => {
        if (['AND','OR','NAND','NOR','XOR','XNOR','NOT','DFF','DFF_EDGE','JKFF','TFF','SHIFT4'].includes(c.type)) {
          const outIdx = (c.type === 'NOT') ? 1 : (
            (c.type === 'DFF' || c.type === 'DFF_EDGE' || c.type === 'JKFF') ? 2 : (
              c.type === 'TFF' ? 1 : (
                c.type === 'SHIFT4' ? 2 : 2
              )
            )
          );
          const outNet = solver.pinNet[`${c.id}:${outIdx}`];
          const val = (typeof digital[outNet] !== 'undefined') ? digital[outNet] : undefined;
          if (c.type === 'SHIFT4' && seqState.current[c.id]) {
            const bits = seqState.current[c.id].bits || [false, false, false, false];
            for (let q = 0; q < 4; q++) {
              const syntheticNet = `${outNet}::Q${q}`;
              const bitVal = !!bits[q];
              newDrivers.push({ net: syntheticNet, voltage: bitVal ? VCC_LEVEL : 0, rOut: 100 });
            }
          }
          if (typeof val !== 'undefined') newDrivers.push({ net: outNet, voltage: val ? VCC_LEVEL : 0, rOut: 100 });
        }
      });
      const same = drivers.length === newDrivers.length && drivers.every((d, i) => d.net === newDrivers[i].net && Math.abs(d.voltage - newDrivers[i].voltage) < 1e-6);
      drivers = newDrivers; if (same) break;
    }
    const finalSolver = solveCircuitMNA(drivers);
    const finalDigital = finalSolver ? computeDigitalFromAnalogAndState(finalSolver) : {};
    if (finalSolver) {
      components.forEach(c => {
        if (c.type === 'SHIFT4' && seqState.current[c.id]) {
          const outNet = finalSolver.pinNet[`${c.id}:2`];
          const bits = seqState.current[c.id].bits || [false, false, false, false];
          for (let q = 0; q < 4; q++) finalDigital[`${outNet}::Q${q}`] = !!bits[q];
        }
      });
    }
    const evalRes = { solver: finalSolver, digital: finalDigital };

    // LED lit set and comp states passthrough
    const litSet = new Set(); const compStates = finalSolver ? finalSolver.compStates : {};
    components.forEach(c => {
      if (c.type === 'LED') {
        const st = compStates[c.id] || { V: 0, I: 0 };
        const Vf = c.vf ?? 2; if (st.V >= Vf && Math.abs(st.I) > 1e-9) litSet.add(c.id);
      }
    });
    evalRes.litSet = litSet; evalRes.compStates = compStates; return evalRes;
  };

  const evaluateCircuit = () => evaluateHybrid();

  // ---------- VALIDATION ----------
  const validateCircuit = () => {
    const issues = []; const badWires = new Set(); const badPins = new Set(); const badComps = new Set();
    if (components.length === 0) { issues.push('No components on board.'); return { issues, badWires, badPins, badComps }; }
    const evalRes = evaluateCircuit(); if (!evalRes || !evalRes.solver) { issues.push('Analog solver failed.'); return { issues, badWires, badPins, badComps }; }
    const { solver, compStates } = evalRes; const { pinNet } = solver; const netCurrents = {};

    // passive/battery contributions
    components.forEach(c => {
      if (['Resistor','Diode','LED','Inductor','Capacitor','Battery'].includes(c.type)) {
        const p0 = `${c.id}:0`, p1 = `${c.id}:1`;
        const netA = pinNet[p0], netB = pinNet[p1];
        const st = compStates[c.id] || { I: 0 };
        const I = st.I || 0;
        if (netA) netCurrents[netA] = (netCurrents[netA] || 0) - I; // leaving A
        if (netB) netCurrents[netB] = (netCurrents[netB] || 0) + I; // entering B
      }
    });

    // include Norton drivers (compStates keys starting with 'drv', st.net present)
    Object.entries(compStates).forEach(([id, st]) => {
      if (id.startsWith('drv') && st && typeof st.I === 'number' && st.net) {
        netCurrents[st.net] = (netCurrents[st.net] || 0) + st.I;
      }
    });

    Object.entries(netCurrents).forEach(([n, s]) => {
      if (Math.abs(s) > 1e-3) issues.push(`KCL mismatch at net ${n}: ${s.toFixed(4)} A`);
    });

    Object.entries(compStates).forEach(([cid, st]) => {
      if (st && Math.abs(st.I || 0) > 0.5) { issues.push(`High current through component #${cid}`); badComps.add(cid); }
    });

    return { issues: [...new Set(issues)], badWires, badPins, badComps };
  };

  // ---------- DRAWING ----------
  const buildNetColors = (pinNet) => {
    const netColors = {};
    if (!pinNet || typeof pinNet !== 'object') return netColors;
    const seen = {};
    const uniq = [];
    for (const k in pinNet) {
      const n = pinNet[k];
      if (n == null) continue;
      if (!seen[n]) { seen[n] = true; uniq.push(n); }
    }
    const palette = ['#e74c3c','#8e44ad','#3498db','#16a085','#f1c40f','#e67e22','#2ecc71','#1abc9c','#9b59b6','#34495e','#d35400','#c0392b','#27ae60','#2c3e50'];
    for (let i = 0; i < uniq.length; i++) netColors[uniq[i]] = palette[i % palette.length];
    return netColors;
  };

  const drawPassive = (ctx, comp) => {
    const x = comp.x, y = comp.y; ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
    if (comp.type === 'Resistor') {
      // Draw axial resistor: realistic proportions (longer body, thinner)
      ctx.strokeStyle = '#C0C0C0'; // Silver leads
      ctx.lineWidth = 2;
      // Leads (longer)
      ctx.beginPath(); ctx.moveTo(-COMP_W/2, 0); ctx.lineTo(-COMP_W/4, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(COMP_W/4, 0); ctx.lineTo(COMP_W/2, 0); ctx.stroke();
      // Ceramic body (longer and thinner)
      ctx.fillStyle = '#F5DEB3'; // Wheat (ceramic)
      ctx.fillRect(-COMP_W/3, -6, 2*COMP_W/3, 12);
      ctx.strokeRect(-COMP_W/3, -6, 2*COMP_W/3, 12);
      // Color bands (more accurate spacing)
      ctx.fillStyle = '#8B4513'; ctx.fillRect(-COMP_W/3 + 3, -6, 4, 12); // Brown
      ctx.fillStyle = '#000000'; ctx.fillRect(-COMP_W/3 + 12, -6, 4, 12); // Black
      ctx.fillStyle = '#FF0000'; ctx.fillRect(-COMP_W/3 + 21, -6, 4, 12); // Red
      ctx.fillStyle = '#FFD700'; ctx.fillRect(COMP_W/3 - 7, -6, 4, 12); // Gold
    } else if (comp.type === 'Capacitor') {
      // Draw electrolytic capacitor: taller can with proper proportions
      ctx.strokeStyle = '#C0C0C0'; // Silver leads
      ctx.lineWidth = 2;
      // Leads
      ctx.beginPath(); ctx.moveTo(-COMP_W/2, 0); ctx.lineTo(-COMP_W/6, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(COMP_W/6, 0); ctx.lineTo(COMP_W/2, 0); ctx.stroke();
      // Aluminum can (taller than wide)
      ctx.fillStyle = '#708090'; // Slate gray
      ctx.fillRect(-COMP_W/6, -COMP_H/2 + 10, COMP_W/3, COMP_H - 20);
      ctx.strokeRect(-COMP_W/6, -COMP_H/2 + 10, COMP_W/3, COMP_H - 20);
      // Top ridge
      ctx.fillStyle = '#2F4F4F'; // Dark slate gray
      ctx.fillRect(-COMP_W/6, -COMP_H/2 + 8, COMP_W/3, 4);
      // Polarity marking (larger)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-COMP_W/6 + 2, -COMP_H/2 + 15, COMP_W/3 - 4, 6);
      ctx.fillStyle = '#000000'; ctx.font = '10px Arial'; ctx.fillText('-', -4, -COMP_H/2 + 20);
    } else if (comp.type === 'Inductor') {
      // Draw axial inductor: cylindrical coil with core
      ctx.strokeStyle = '#C0C0C0'; // Silver leads
      ctx.lineWidth = 2;
      // Leads
      ctx.beginPath(); ctx.moveTo(-COMP_W/2, 0); ctx.lineTo(-COMP_W/4, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(COMP_W/4, 0); ctx.lineTo(COMP_W/2, 0); ctx.stroke();
      // Ferrite core (cylindrical)
      ctx.fillStyle = '#000000';
      ctx.beginPath(); ctx.ellipse(0, 0, COMP_W/4, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Copper windings (more turns)
      ctx.strokeStyle = '#B87333'; // Copper color
      ctx.lineWidth = 2;
      let start = -COMP_W/4 + 4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        ctx.arc(start + i * 5, 0, 3, Math.PI, 0);
      }
      ctx.stroke();
    } else if (comp.type === 'Battery') {
      // Draw 9V battery: accurate rectangular shape with snap connectors
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      // Plastic case (rectangular, wider than tall)
      ctx.fillStyle = '#000000';
      ctx.fillRect(-COMP_W/3, -COMP_H/4, 2*COMP_W/3, COMP_H/2);
      ctx.strokeRect(-COMP_W/3, -COMP_H/4, 2*COMP_W/3, COMP_H/2);
      // Label
      ctx.fillStyle = '#FFFFFF'; ctx.font = '12px Arial'; ctx.fillText('9V', -12, 6);
      // Snap connectors (proper spacing)
      ctx.fillStyle = '#C0C0C0';
      ctx.fillRect(-COMP_W/3 - 4, -8, 8, 16); // Negative snap
      ctx.fillRect(COMP_W/3 - 4, -12, 8, 24); // Positive snap
    } else if (comp.type === 'Diode') {
      // Draw 1N4001 diode: smaller axial glass package
      ctx.strokeStyle = '#C0C0C0'; // Silver leads
      ctx.lineWidth = 2;
      // Leads
      ctx.beginPath(); ctx.moveTo(-COMP_W/2, 0); ctx.lineTo(-COMP_W/5, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(COMP_W/5, 0); ctx.lineTo(COMP_W/2, 0); ctx.stroke();
      // Glass body (smaller)
      ctx.fillStyle = '#E6E6FA'; // Lavender (glass)
      ctx.beginPath(); ctx.ellipse(0, 0, COMP_W/5, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Cathode band (thinner)
      ctx.fillStyle = '#000000';
      ctx.fillRect(-COMP_W/5, -5, 2*COMP_W/5, 2);
    } else if (comp.type === 'LED') {
      // Draw 5mm LED: accurate dome shape with flat bottom
      ctx.strokeStyle = '#C0C0C0'; // Silver leads
      ctx.lineWidth = 2;
      // Leads
      ctx.beginPath(); ctx.moveTo(-COMP_W/2, 0); ctx.lineTo(-COMP_W/6, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(COMP_W/6, 0); ctx.lineTo(COMP_W/2, 0); ctx.stroke();
      // Plastic base
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(0, 2, COMP_W/6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Lens dome
      ctx.fillStyle = '#FF0000'; // Red LED lens
      ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI, false); ctx.fill(); ctx.stroke();
      // Internal die
      ctx.fillStyle = '#FFFF00';
      ctx.beginPath(); ctx.arc(0, 2, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  const drawGateShape = (ctx, comp) => {
    const x = comp.x - COMP_W/2; const y = comp.y - COMP_H/2; const w = COMP_W; const h = COMP_H;
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = '#222'; ctx.fillStyle = '#fff'; ctx.lineWidth = 2;
    if (comp.type === 'AND' || comp.type === 'NAND' || comp.type === 'OR' || comp.type === 'NOR' || comp.type === 'XOR' || comp.type === 'XNOR' || comp.type === 'NOT') {
      // Draw DIP package: accurate proportions (longer, narrower)
      ctx.fillStyle = '#000000'; // Black plastic
      ctx.fillRect(0, 5, w, h - 10);
      ctx.strokeRect(0, 5, w, h - 10);
      // Notch at top
      ctx.fillStyle = '#333333';
      ctx.fillRect(w/2 - 3, 0, 6, 8);
      // Pins (accurate spacing for 14-pin DIP)
      ctx.fillStyle = '#C0C0C0';
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(-2, 10 + i * 8, 4, 3); // Left pins
        ctx.fillRect(w - 2, 10 + i * 8, 4, 3); // Right pins
      }
      // Label
      ctx.fillStyle = '#FFFFFF'; ctx.font = '8px Arial'; ctx.fillText(comp.type, w/2 - 12, h/2 + 2);
    } else if (['DFF','DFF_EDGE','JKFF','TFF','SHIFT4'].includes(comp.type)) {
      // Draw 16-pin DIP for sequential logic
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 5, w, h - 10);
      ctx.strokeRect(0, 5, w, h - 10);
      // Notch
      ctx.fillStyle = '#333333';
      ctx.fillRect(w/2 - 3, 0, 6, 8);
      // Pins (16-pin DIP)
      ctx.fillStyle = '#C0C0C0';
      for (let i = 0; i < 8; i++) {
        ctx.fillRect(-2, 8 + i * 6, 4, 3); // Left pins
        ctx.fillRect(w - 2, 8 + i * 6, 4, 3); // Right pins
      }
      ctx.fillStyle = '#FFFFFF'; ctx.font = '7px Arial'; ctx.fillText(comp.type, w/2 - 15, h/2 + 2);
    } else if (comp.type === 'NPN') {
      // Draw TO-92 transistor package: accurate small cylindrical shape
      ctx.fillStyle = '#000000'; // Black plastic
      ctx.beginPath(); ctx.ellipse(w/2, h/2, w/4, h/3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Leads (properly spaced)
      ctx.strokeStyle = '#C0C0C0';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w/2 - 12, h/2); ctx.lineTo(w/2 - 22, h/2); ctx.stroke(); // Base
      ctx.beginPath(); ctx.moveTo(w/2, h/2 - 12); ctx.lineTo(w/2, h/2 - 22); ctx.stroke(); // Emitter
      ctx.beginPath(); ctx.moveTo(w/2 + 12, h/2); ctx.lineTo(w/2 + 22, h/2); ctx.stroke(); // Collector
      ctx.fillStyle = '#FFFFFF'; ctx.font = '6px Arial'; ctx.fillText('NPN', w/2 - 6, h/2 + 2);
    } else if (comp.type === 'OpAmp') {
      // Draw OpAmp DIP package: 8-pin accurate proportions
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 5, w, h - 10);
      ctx.strokeRect(0, 5, w, h - 10);
      // Notch
      ctx.fillStyle = '#333333';
      ctx.fillRect(w/2 - 3, 0, 6, 8);
      // Pins (8-pin DIP)
      ctx.fillStyle = '#C0C0C0';
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(-2, 12 + i * 10, 4, 3); // Left pins
        ctx.fillRect(w - 2, 12 + i * 10, 4, 3); // Right pins
      }
      ctx.fillStyle = '#FFFFFF'; ctx.font = '8px Arial'; ctx.fillText('OpAmp', w/2 - 18, h/2 + 2);
    } else if (comp.type === 'MOSFET_N') {
      // Draw TO-220 MOSFET package: accurate power transistor shape
      ctx.fillStyle = '#000000';
      ctx.fillRect(5, h/3, w - 10, 2*h/3);
      ctx.strokeRect(5, h/3, w - 10, 2*h/3);
      // Metal tab (larger)
      ctx.fillStyle = '#C0C0C0';
      ctx.fillRect(15, 0, w - 30, h/3);
      ctx.strokeRect(15, 0, w - 30, h/3);
      // Leads (proper spacing for TO-220)
      ctx.beginPath(); ctx.moveTo(20, h); ctx.lineTo(20, h + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w/2, h); ctx.lineTo(w/2, h + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 20, h); ctx.lineTo(w - 20, h + 8); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '6px Arial'; ctx.fillText('NMOS', w/2 - 12, 2*h/3 + 4);
    } else if (comp.type === 'MOSFET_P') {
      // Draw TO-220 MOSFET package: accurate power transistor shape
      ctx.fillStyle = '#000000';
      ctx.fillRect(5, h/3, w - 10, 2*h/3);
      ctx.strokeRect(5, h/3, w - 10, 2*h/3);
      // Metal tab (larger)
      ctx.fillStyle = '#C0C0C0';
      ctx.fillRect(15, 0, w - 30, h/3);
      ctx.strokeRect(15, 0, w - 30, h/3);
      // Leads (proper spacing for TO-220)
      ctx.beginPath(); ctx.moveTo(20, h); ctx.lineTo(20, h + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w/2, h); ctx.lineTo(w/2, h + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 20, h); ctx.lineTo(w - 20, h + 8); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '6px Arial'; ctx.fillText('PMOS', w/2 - 12, 2*h/3 + 4);
    } else if (comp.type === 'Switch') {
      // Draw toggle switch: realistic SPDT toggle switch
      ctx.fillStyle = '#C0C0C0'; // Metal body
      ctx.fillRect(10, h/3, w - 20, 2*h/3);
      ctx.strokeRect(10, h/3, w - 20, 2*h/3);
      // Toggle lever (bat handle)
      ctx.fillStyle = '#000000';
      ctx.fillRect(w/2 - 3, h/6, 6, h*2/3);
      ctx.strokeRect(w/2 - 3, h/6, 6, h*2/3);
      // Terminals (3 for SPDT)
      ctx.beginPath(); ctx.moveTo(15, h); ctx.lineTo(15, h + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w/2, h); ctx.lineTo(w/2, h + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w - 15, h); ctx.lineTo(w - 15, h + 8); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '6px Arial'; ctx.fillText('SW', w/2 - 6, 2*h/3 + 4);
    } else {
      ctx.beginPath(); ctx.rect(0,0,w,h); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111'; ctx.font = '12px Arial'; ctx.fillText(comp.type, 8, h/2 + 4);
    }
    ctx.restore();
  };

  const drawPinLabels = (ctx, comp) => {
    const pins = getPinPositions(comp);
    ctx.save(); ctx.fillStyle = '#333'; ctx.font = '10px Arial'; ctx.textAlign = 'center';
    if (comp.type === 'DFF' || comp.type === 'DFF_EDGE') {
      const [D, Qb, Q, CLK] = pins;
      ctx.fillText('D', D.x, D.y - 10);
      ctx.fillText('Q̄', Qb.x, Qb.y - 10);
      ctx.fillText('Q', Q.x, Q.y - 10);
      ctx.fillText('CLK', CLK.x, CLK.y + 16);
    } else if (comp.type === 'JKFF') {
      const [J, K, Q, CLK] = pins;
      ctx.fillText('J', J.x, J.y - 10);
      ctx.fillText('K', K.x, K.y - 10);
      ctx.fillText('Q', Q.x, Q.y - 10);
      ctx.fillText('CLK', CLK.x, CLK.y + 16);
    } else if (comp.type === 'TFF') {
      const [T, Q, CLK] = pins;
      ctx.fillText('T', T.x, T.y - 10);
      ctx.fillText('Q', Q.x, Q.y - 10);
      ctx.fillText('CLK', CLK.x, CLK.y + 16);
    } else if (comp.type === 'SHIFT4') {
      const [SI, CLK] = pins;
      ctx.fillText('SI', SI.x, SI.y - 10);
      ctx.fillText('CLK', CLK.x, CLK.y + 16);
      const base = { x: comp.x - COMP_W/4, y: comp.y + COMP_H/2 + 26 };
      ['Q0','Q1','Q2','Q3'].forEach((lab, i) => {
        ctx.fillText(lab, base.x + i*18, base.y);
      });
    } else if (comp.type === 'OpAmp') {
      const [minus, plus, Vplus, Vminus, out] = pins;
      ctx.fillText('-', minus.x, minus.y - 10);
      ctx.fillText('+', plus.x, plus.y - 10);
      ctx.fillText('V+', Vplus.x, Vplus.y - 10);
      ctx.fillText('V-', Vminus.x, Vminus.y + 16);
      ctx.fillText('OUT', out.x, out.y - 10);
    } else if (comp.type === 'MOSFET_N' || comp.type === 'MOSFET_P') {
      const [gate, source, drain] = pins;
      ctx.fillText('G', gate.x, gate.y - 10);
      ctx.fillText('S', source.x, source.y + 16);
      ctx.fillText('D', drain.x, drain.y - 10);
    } else if (comp.type === 'Switch') {
      const [term1, term2] = pins;
      ctx.fillText('1', term1.x, term1.y - 10);
      ctx.fillText('2', term2.x, term2.y - 10);
    } else if (['AND','NAND','OR','NOR','XOR','XNOR','NOT'].includes(comp.type)) {
      const labs = (comp.type === 'NOT') ? ['A','Y'] : ['A','B','Y'];
      pins.forEach((p, i) => ctx.fillText(labs[i] || '', p.x, p.y - 10));
    }
    ctx.restore();
  };

  const drawGrid = (ctx) => {
    if (!ctx) return; ctx.clearRect(0,0,CANVAS_W,CANVAS_H);
    ctx.strokeStyle = '#eef6fb'; ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_W; x += GRID_SIZE) { ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, CANVAS_H); ctx.stroke(); }
    for (let y = 0; y <= CANVAS_H; y += GRID_SIZE) { ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(CANVAS_H, y + 0.5); ctx.stroke(); }
  };

  const drawWires = (ctx, evalRes) => {
    ctx.lineWidth = 5; ctx.lineCap = 'round';

    // Safely compute nets map
    const pinNetRaw = evalRes && evalRes.solver ? evalRes.solver.pinNet : computeNets();
    const pinNet = pinNetRaw || {};
    const digital = (evalRes && evalRes.digital) ? evalRes.digital : {};

    // Stable colors per net
    const netColors = buildNetColors(pinNet);

    wires.forEach((w) => {
      const f = components.find(c => c.id === w.from.compId);
      const t = components.find(c => c.id === w.to.compId);
      if (!f || !t) return;

      const p0 = getPinPositions(f)[w.from.pinIndex];
      const p1 = getPinPositions(t)[w.to.pinIndex];

      const net = pinNet[`${w.from.compId}:${w.from.pinIndex}`];

      let stroke = '#444';
      if (net && netColors[net]) stroke = netColors[net];

      const isDigitalOne = net && typeof digital[net] !== 'undefined' ? !!digital[net] : null;
      ctx.globalAlpha = (isDigitalOne === null) ? 0.9 : (isDigitalOne ? 1.0 : 0.6);

      ctx.strokeStyle = stroke;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
      ctx.globalAlpha = 1.0;
    });

    // Temp wire (rubber band)
    if (tempWire && tempWire.from) {
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#666';
      ctx.beginPath();
      ctx.moveTo(tempWire.from.x, tempWire.from.y);
      const mx = (mousePos && mousePos.x) || tempWire.mouse.x;
      const my = (mousePos && mousePos.y) || tempWire.mouse.y;
      ctx.lineTo(mx, my);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  const drawComponents = (ctx, evalRes) => {
    const solver = evalRes && evalRes.solver ? evalRes.solver : null;
    const digital = evalRes && evalRes.digital ? evalRes.digital : {};
    const compStates = evalRes && evalRes.compStates ? evalRes.compStates : {};
    const litSet = evalRes && evalRes.litSet ? evalRes.litSet : new Set();
    const pinNet = solver ? solver.pinNet : computeNets();

    components.forEach(comp => {
      drawGateShape(ctx, comp);
      if (['Resistor','Capacitor','Inductor','Battery','Diode','LED'].includes(comp.type)) drawPassive(ctx, comp);

      const pins = getPinPositions(comp);
      pins.forEach((p, idx) => {
        const key = `${comp.id}:${idx}`; const root = pinNet ? pinNet[key] : null;
        const isDigital = root && typeof digital[root] !== 'undefined';
        ctx.beginPath(); ctx.fillStyle = '#fff'; ctx.strokeStyle = isDigital ? (digital[root] ? '#2ecc71' : '#b00') : '#333'; ctx.lineWidth = 2;
        ctx.arc(p.x, p.y, PIN_RADIUS, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });

      if (litSet && litSet.has && litSet.has(comp.id)) { ctx.beginPath(); ctx.fillStyle = 'rgba(255,200,60,0.25)'; ctx.arc(comp.x, comp.y, COMP_W, 0, Math.PI * 2); ctx.fill(); }

      const st = compStates[comp.id];
      if (st && typeof st.V === 'number') {
        ctx.fillStyle = '#000'; ctx.font = '11px Arial';
        ctx.fillText(`V:${(st.V||0).toFixed(2)}V`, comp.x - COMP_W/2 + 6, comp.y - COMP_H/2 - 6);
        ctx.fillText(`I:${(st.I||0).toExponential(2)}A`, comp.x - COMP_W/2 + 6, comp.y + COMP_H/2 + 14);
      }

      if (comp.type === 'DFF' || comp.type === 'DFF_EDGE' || comp.type === 'JKFF' || comp.type === 'TFF') {
        const s = seqState.current[comp.id] ? seqState.current[comp.id].q : false;
        ctx.fillStyle = s ? '#2ecc71' : '#b00'; ctx.beginPath(); ctx.arc(comp.x + COMP_W/4, comp.y - COMP_H/4, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      if (comp.type === 'SHIFT4') {
        const bits = seqState.current[comp.id] ? seqState.current[comp.id].bits : [false, false, false, false];
        for (let q = 0; q < 4; q++) {
          ctx.fillStyle = bits[q] ? '#2ecc71' : '#b00'; ctx.beginPath(); ctx.arc(comp.x - COMP_W/4 + q * 18, comp.y + COMP_H/2 + 12, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
      }

      // pin labels for user friendliness
      drawPinLabels(ctx, comp);
    });
  };

  const drawAll = () => { try { const ctx = getCtx(); if (!ctx) return; drawGrid(ctx); const evalRes = evaluateCircuit(); drawWires(ctx, evalRes); drawComponents(ctx, evalRes); } catch (e) { console.error(e); } };

  // ---------- INTERACTION ----------
  const handleCanvasClick = (e) => {
    const rect = canvasRef.current.getBoundingClientRect(); const xRaw = e.clientX - rect.left; const yRaw = e.clientY - rect.top;

    if (selectedType === 'Wire') {
      const hit = findNearestPin(xRaw, yRaw);
      if (!hit) { setTempWire(null); return; } // guard: only react to valid pin hits

      if (!tempWire) {
        setTempWire({ from: { compId: hit.compId, pinIndex: hit.pinIndex, x: hit.x, y: hit.y }, mouse: { x: hit.x, y: hit.y } });
        return;
      }
      const start = tempWire.from;
      if (start.compId === hit.compId && start.pinIndex === hit.pinIndex) { setTempWire(null); return; }
      const exists = wires.some(w => (
        (w.from.compId === start.compId && w.from.pinIndex === start.pinIndex && w.to.compId === hit.compId && w.to.pinIndex === hit.pinIndex) ||
        (w.to.compId === start.compId && w.to.pinIndex === start.pinIndex && w.from.compId === hit.compId && w.from.pinIndex === hit.pinIndex)
      ));
      if (!exists) setWires(prev => [...prev, { from: { compId: start.compId, pinIndex: start.pinIndex }, to: { compId: hit.compId, pinIndex: hit.pinIndex } }]);
      setTempWire(null); return;
    }

    const { x, y } = snapToGridCenter(xRaw, yRaw);
    const newComp = { id: nextId.current++, type: selectedType, x, y };
    if (newComp.type === 'Battery') newComp.voltage = 5;
    if (newComp.type === 'Resistor') newComp.value = 1000;
    if (newComp.type === 'LED') { newComp.vf = 2; newComp.value = 1000; }
    if (newComp.type === 'Diode') { newComp.vf = 0.7; newComp.value = 100; }
    if (newComp.type === 'Capacitor') { newComp.cap = 1e-6; }
    if (newComp.type === 'Inductor') { newComp.ind = 1e-3; }
    if (newComp.type === 'SHIFT4') { seqState.current[newComp.id] = { bits: [false, false, false, false], lastClk: false }; }
    if (['DFF','DFF_EDGE','JKFF','TFF'].includes(newComp.type)) { seqState.current[newComp.id] = { q: false, lastClk: false }; }
    setComponents(prev => [...prev, newComp]);
  };

  const handleMouseMove = (e) => { if (!tempWire) return; const rect = canvasRef.current.getBoundingClientRect(); setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top }); };

  const clearBoard = () => { setComponents([]); setWires([]); setTempWire(null); seqState.current = {}; setValidation({ issues: [], badWires: new Set(), badPins: new Set(), badComps: new Set() }); };

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ marginBottom: 8 }}>
        <label>Component:</label>
        <div style={{ display: 'inline-block', marginLeft: 8 }}>
          <button className="btn btn-warning" onClick={() => setSelectedType('Resistor')}>Resistor</button>
          <button className="btn btn-success" onClick={() => setSelectedType('Diode')}>Diode</button>
          <button className="btn btn-success" onClick={() => setSelectedType('LED')}>LED</button>
          <button className="btn btn-danger" onClick={() => setSelectedType('Battery')}>Battery</button>
          <button className="btn btn-primary" onClick={() => setSelectedType('Capacitor')}>Capacitor</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('Inductor')}>Inductor</button>
          <button className="btn btn-info" onClick={() => setSelectedType('NPN')}>NPN</button>
          <button className="btn btn-secondary" onClick={() => setSelectedType('Wire')}>Wire</button>
          <button className="btn btn-primary" onClick={() => setSelectedType('AND')}>AND</button>
          <button className="btn btn-success" onClick={() => setSelectedType('OR')}>OR</button>
          <button className="btn btn-primary" onClick={() => setSelectedType('NAND')}>NAND</button>
          <button className="btn btn-success" onClick={() => setSelectedType('NOR')}>NOR</button>
          <button className="btn btn-danger" onClick={() => setSelectedType('XOR')}>XOR</button>
          <button className="btn btn-danger" onClick={() => setSelectedType('XNOR')}>XNOR</button>
          <button className="btn btn-info" onClick={() => setSelectedType('NOT')}>NOT</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('DFF')}>DFF</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('DFF_EDGE')}>DFF_EDGE</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('JKFF')}>JKFF</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('TFF')}>TFF</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('SHIFT4')}>SHIFT4</button>
          <button className="btn btn-info" onClick={() => setSelectedType('OpAmp')}>OpAmp</button>
          <button className="btn btn-success" onClick={() => setSelectedType('MOSFET_N')}>NMOS</button>
          <button className="btn btn-danger" onClick={() => setSelectedType('MOSFET_P')}>PMOS</button>
          <button className="btn btn-warning" onClick={() => setSelectedType('Switch')}>Switch</button>
        </div>
        <button className="btn btn-danger" onClick={clearBoard} style={{ marginLeft: 12 }}>Clear</button>
        <span style={{ marginLeft: 12, color: '#555' }}>{selectedType === 'Wire' ? 'Click two pins to connect' : 'Click canvas to place component'}</span>
      </div>

      <div style={{ width: '1000px', margin: '0 auto 8px', textAlign: 'left' }}>
        <strong>Validation:</strong>
        {validation.issues.length === 0 ? (
          <span style={{ marginLeft: 8, color: '#2ecc71' }}>No obvious problems detected</span>
        ) : (
          <ul style={{ marginTop: 6 }}>{validation.issues.map((it, i) => <li key={i} style={{ color: '#ff3b30' }}>{it}</li>)}</ul>
        )}
      </div>

      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
        style={{ border: '1px solid #ccc', cursor: selectedType === 'Wire' ? 'crosshair' : 'pointer', display: 'block', margin: '0 auto' }}
        width={CANVAS_W}
        height={CANVAS_H}
      />
    </div>
  );
}

export default CircuitSim;




