# Quantum Programming with Qiskit

## 1 Introduction & Quantum Programming Model {qiskit}
### 1.1 Classical vs. quantum programming
#### 1.1.1 Quantum dice analogy
#### 1.1.2 Superposition & interference
### 1.2 Postulates & program lifecycle
#### 1.2.1 State, evolution, measurement & composition
#### 1.2.2 End-to-end Qiskit workflow & NISQ
### 1.3 Quantum SDK landscape {quantum-software-development-kits, quantum-programming-languages}
#### 1.3.1 Qiskit, Cirq & PennyLane
#### 1.3.2 History & 6-part roadmap

## 2 A Beginner Tour of Qiskit {quantum-software-development-kits}
### 2.1 Your first Bell circuit
### 2.2 Previewing quantum_info & visualizers
### 2.3 Previewing primitives, transpilation & backends

## 3 Single-Qubit States, Bloch Sphere & Measurement {bloch-sphere}
### 3.1 Statevectors & canonical basis states {state-vectors}
#### 3.1.1 Qubit representation & normalization
#### 3.1.2 Creating statevectors in Qiskit {state-vectors}
#### 3.1.3 Canonical axis states (labels)
### 3.2 Inner products, outer products & Bloch geometry
#### 3.2.1 Inner & outer products
#### 3.2.2 The Bloch sphere
### 3.3 Born rule & projective measurement {measurement}
#### 3.3.1 Computational-basis & projective measurement

## 4 Multi-Qubit States, Ordering & Entanglement {tensor-product, entanglement-measures}
### 4.1 Tensor products & little-endian ordering
### 4.2 Separable vs. entangled states
### 4.3 Visualizing multi-qubit pure states

## 5 Unitary Operators & Quantum Gates {linear-operators, pauli-gates, hadamard-gate, controlled-unitaries}
### 5.1 Linear operators & adjoints
### 5.2 Single-qubit gates & decompositions
### 5.3 Controlled gates, CNOT & universality

## 6 Multi-Qubit Circuits & Composition {bell-states, ghz-states, gate-decomposition}
### 6.1 Building & composing circuits
### 6.2 Bell, GHZ & SWAP constructions
### 6.3 Toffoli & multi-controlled logic

## 7 No-Cloning & Quantum Teleportation {dynamic-circuits}
### 7.1 No-cloning theorem & implications
### 7.2 Quantum teleportation protocol

## 8 Phase Kickback: Deutsch & Deutsch–Jozsa {deutsch-jozsa-separation}
### 8.1 Reversible Boolean oracles
### 8.2 Deutsch’s algorithm
### 8.3 Deutsch–Jozsa generalization

## 9 Grover’s Search & Amplitude Amplification {grovers-algorithm}
### 9.1 Geometric view of Grover iterations
### 9.2 Implementing Grover search in Qiskit
### 9.3 Amplitude amplification

## 10 Quantum Fourier Transform & Phase Estimation
### 10.1 QFT factorization & circuit
### 10.2 Quantum Phase Estimation (QPE)

## 11 Order Finding & Factoring
### 11.1 Modular order finding & continued fractions
### 11.2 Factoring reduction (Shor’s core)
### 11.3 Synthesis: the Hidden Subgroup lens

## 12 Primitives: Sampler, Estimator & Variational Loops {qiskit, variational-quantum-circuits}
### 12.1 Sampling bitstrings with Sampler
### 12.2 Expectation values with Estimator
### 12.3 Parameterized circuits & variational loops

## 13 Local Simulation with Qiskit Aer {qiskit}
### 13.1 AerSimulator methods & scaling
### 13.2 Seeds, batching & runtime benchmarking

## 14 Executing on IBM Quantum Runtime {superconducting-qubits}
### 14.1 Service setup & backend selection
### 14.2 Job submission, monitoring & archival

## 15 Target Backends & Chip Constraints {superconducting-qubits, qubit-routing}
### 15.1 Coupling maps & connectivity graphs
### 15.2 Native basis gates & calibration target

## 16 Transpilation: Layout, Routing & Basis Translation {qubit-routing, circuit-synthesis}
### 16.1 Initialization & basis translation
### 16.2 Automatic & manual qubit layout
### 16.3 Routing & SWAP overhead

## 17 Optimization Levels, Custom Passes & Scheduling {circuit-optimization, circuit-synthesis}
### 17.1 Preset optimization levels (0–3)
### 17.2 DAGCircuit & custom transpiler passes
### 17.3 Scheduling & timing alignment

## 18 Density Matrices, Mixed States & Physical Noise {decoherence}
### 18.1 Density operators, partial trace & purity
### 18.2 Coherent vs. incoherent noise channels
### 18.3 Composing NoiseModel in Aer

## 19 Readout Errors, Calibration & Fidelity Diagnostics {measurement, noise-models-for-error-correction}
### 19.1 Readout error & confusion matrices
### 19.2 Device-derived noise & fidelity comparison

## 20 Error Mitigation vs. Error Correction {quantum-error-mitigation}
### 20.1 Readout mitigation & dynamical decoupling
### 20.2 Mitigation overhead vs. fault-tolerant codes

## 21 Algorithmic & Simulation Capstone {shors-algorithm}
### 21.1 Shor’s factoring or synthetic matter simulation
### 21.2 Quantum image encoding (FRQI)

## 22 Hardware Optimization Capstone & Next Steps {quantum-approximate-optimization-algorithm}
### 22.1 Hardware fingerprinting, portfolio optimization, or Quantum Nim
### 22.2 Reproducible packaging & paths forward
