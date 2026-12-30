# Quantum Programming with Qiskit

## 1 Introduction & Quantum Programming Model
### 1.1 Classical vs. quantum programming
#### Quantum dice analogy
#### Superposition & interference
### 1.2 Postulates & program lifecycle
#### State, evolution, measurement & composition
#### End-to-end Qiskit workflow & NISQ
### 1.3 Quantum SDK landscape
#### Qiskit, Cirq & PennyLane
#### History & 6-part roadmap

## 2 A Beginner Tour of Qiskit
### 2.1 Your first Bell circuit
#### The Qiskit ecosystem at a glance
#### Building a Bell circuit step by step
### 2.2 Previewing quantum_info & visualizers
#### States, unitaries & observables
#### Built-in Qiskit visualizers
### 2.3 Previewing primitives, transpilation & backends
#### Primitives: Sampler & Estimator
#### Transpilation & backends

## 3 Single-Qubit States, Bloch Sphere & Measurement
### 3.1 Statevectors & canonical basis states
#### Qubit representation & normalization
#### Creating statevectors in Qiskit
#### Canonical axis states (labels)
### 3.2 Inner products, outer products & Bloch geometry
#### Inner & outer products
#### The Bloch sphere
### 3.3 Born rule & projective measurement
#### Computational-basis & projective measurement

## 4 Multi-Qubit States, Ordering & Entanglement
### 4.1 Tensor products & little-endian ordering
### 4.2 Separable vs. entangled states
#### Entanglement & Bell states
### 4.3 Visualizing multi-qubit pure states

## 5 Unitary Operators & Quantum Gates
### 5.1 Linear operators & adjoints
### 5.2 Single-qubit gates & decompositions
#### State evolution & single-qubit unitaries
#### Mapping inputs & utilizing superposition
### 5.3 Controlled gates, CNOT & universality
#### Multi-qubit controlled gates
#### Universality

## 6 Multi-Qubit Circuits & Composition
### 6.1 Building & composing circuits
### 6.2 Bell, GHZ & SWAP constructions
#### Hadamard, Bell & SWAP constructions
### 6.3 Toffoli & multi-controlled logic

## 7 No-Cloning & Quantum Teleportation
### 7.1 No-cloning theorem & implications
#### Testing a qubit-copying gate
#### Proof of the no-cloning theorem
### 7.2 Quantum teleportation protocol

## 8 Phase Kickback: Deutsch & Deutsch–Jozsa
### 8.1 Reversible Boolean oracles
#### Boolean functions & Deutsch problem
#### Constructing reversible oracles
### 8.2 Deutsch’s algorithm
### 8.3 Deutsch–Jozsa generalization

## 9 Grover’s Search & Amplitude Amplification
### 9.1 Geometric view of Grover iterations
### 9.2 Implementing Grover search in Qiskit
### 9.3 Amplitude amplification

## 10 Quantum Fourier Transform & Phase Estimation
### 10.1 QFT factorization & circuit
### 10.2 Quantum Phase Estimation (QPE)
#### Phase estimation overview
#### Algorithm pseudocode
#### Controlled powers of U

## 11 Order Finding & Factoring
### 11.1 Modular order finding & continued fractions
#### Order-finding setup & algorithm
#### Continued fractions
### 11.2 Factoring reduction (Shor’s core)
### 11.3 Synthesis: the Hidden Subgroup lens

## 12 Primitives: Sampler, Estimator & Variational Loops
### 12.1 Sampling bitstrings with Sampler
#### What is a Primitive?
#### Core Sampler interface
### 12.2 Expectation values with Estimator
### 12.3 Parameterized circuits & variational loops

## 13 Local Simulation with Qiskit Aer
### 13.1 AerSimulator methods & scaling
### 13.2 Seeds, batching & runtime benchmarking

## 14 Executing on IBM Quantum Runtime
### 14.1 Service setup & backend selection
### 14.2 Job submission, monitoring & archival

## 15 Target Backends & Chip Constraints
### 15.1 Coupling maps & connectivity graphs
### 15.2 Native basis gates & calibration target

## 16 Transpilation: Layout, Routing & Basis Translation
### 16.1 Initialization & basis translation
#### Transpilation overview
#### Initialization stage
### 16.2 Automatic & manual qubit layout
#### Automatic layout stage
#### Manual qubit layout
### 16.3 Routing & SWAP overhead

## 17 Optimization Levels, Custom Passes & Scheduling
### 17.1 Preset optimization levels (0–3)
#### Preset pass manager
#### Translation & optimization stages
### 17.2 DAGCircuit & custom transpiler passes
#### Pass managers & passes
#### Custom pass managers & DAG internals
#### Writing custom passes
### 17.3 Scheduling & timing alignment

## 18 Density Matrices, Mixed States & Physical Noise
### 18.1 Density operators, partial trace & purity
### 18.2 Coherent vs. incoherent noise channels
### 18.3 Composing NoiseModel in Aer

## 19 Readout Errors, Calibration & Fidelity Diagnostics
### 19.1 Readout error & confusion matrices
### 19.2 Device-derived noise & fidelity comparison

## 20 Error Mitigation vs. Error Correction
### 20.1 Readout mitigation & dynamical decoupling
### 20.2 Mitigation overhead vs. fault-tolerant codes

## 21 Algorithmic & Simulation Capstone
### 21.1 Shor’s factoring or synthetic matter simulation
#### Synthetic fractional matter simulation
#### Shor’s factoring
### 21.2 Quantum image encoding (FRQI)

## 22 Hardware Optimization Capstone & Next Steps
### 22.1 Hardware fingerprinting, portfolio optimization, or Quantum Nim
#### Forensic hardware fingerprinting
#### Portfolio optimization
#### Quantum Nim
### 22.2 Reproducible packaging & paths forward

