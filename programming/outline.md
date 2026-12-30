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
### 2.1 The Qiskit ecosystem at a glance {qiskit}
### 2.2 Building your first quantum circuit
### 2.3 Inspecting states and operators (qiskit.quantum_info)
### 2.4 Running circuits with Primitives
### 2.5 Transpilation: adapting a circuit for hardware
### 2.6 Simulators, noise, and real quantum hardware
### 2.7 Visualizing circuits and results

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
### 4.1 Multi-qubit statevectors
#### 4.1.1 Random quantum state
#### 4.1.2 Ordering in Qiskit
#### 4.1.3 Two-qubit measurement
#### 4.1.4 Entanglement {entanglement}
#### 4.1.5 Multi-qubit systems
### 4.2 Visualizing multi-qubit states
#### 4.2.1 Multivector on Bloch sphere
#### 4.2.2 Qsphere
#### 4.2.3 Other visualization methods
### 4.3 Entanglement as a resource {entanglement}

## 5 Unitary Operators & Quantum Gates {linear-operators, pauli-gates, hadamard-gate, controlled-unitaries}
### 5.1 Linear transformations
#### 5.1.1 Writing an operator in outer product notation
#### 5.1.2 Adjoint of an operator \(T^\dagger\)
#### 5.1.3 \(TT^\dagger \neq T^\dagger T\)
### 5.2 State evolution
#### 5.2.1 Single qubit Unitary operators {unitary-operators}
#### 5.2.2 Unitary gate decompositions
### 5.3 Multiple qubit gates
#### 5.3.1 CNOT gate {controlled-not-gate}
#### 5.3.2 Controlled Gate
#### 5.3.3 SWAP gate {swap-gate}
### 5.4 Universality {universal-gate-sets}
### 5.5 Mapping input to states
### 5.6 Utilizing superposition

## 6 Multi-Qubit Circuits & Composition {bell-states, ghz-states, gate-decomposition}
### 6.1 Quantum Circuits {quantum-circuits}
#### 6.1.1 Creating Quantum circuits in qiskit {quantum-circuits}
### 6.2 Hadamard gate {hadamard-gate}
#### 6.2.1 Exercise
#### 6.2.2 Creating entangled states
#### 6.2.3 Exercise
#### 6.2.4 Creating a swap operation using CNOT gates
#### 6.2.5 Exercise
#### 6.2.6 Constructing single qubit controlled gates
#### 6.2.7 Toffoli gate {toffoli-gate}
#### 6.2.8 Using Toffoli gate for multi-controlled gates {toffoli-gate}

## 7 No-Cloning & Quantum Teleportation {dynamic-circuits}
### 7.1 Qubit copying gate
### 7.2 No-cloning theorem {no-cloning-theorem}
#### 7.2.1 How close can we come to cloning?
#### 7.2.2 Implication
### 7.3 Quantum teleportation {quantum-teleportation}

## 8 Phase Kickback: Deutsch & Deutsch–Jozsa {deutsch-jozsa-separation}
### 8.1 Boolean function \(f:\{0,1\}\to\{0,1\}\)
### 8.2 Deutsch Problem
#### 8.2.1 Classical solution
### 8.3 Oracles for functions
#### 8.3.1 Quantum Parallelism
### 8.4 Deutsch's algorithm {deutschjozsa-algorithm}
### 8.5 Deutsch-Jozsa algorithm {deutschjozsa-algorithm}
#### 8.5.1 Task:
#### 8.5.2 Classical algorithms:
#### 8.5.3 Quantum algorithm:
#### 8.5.4 Quantum strategy
#### 8.5.5 Constructing the Oracle \(U_f\) for constant function
#### 8.5.6 Constructing the Oracle \(U_f\) for balanced function
#### 8.5.7 Deutsch Oracle
#### 8.5.8 Circuit

## 9 Grover’s Search & Amplitude Amplification {grovers-algorithm}
### 9.1 Grover's Search algorithm
#### 9.1.1 Oracle
#### 9.1.2 Reflection
#### 9.1.3 Initial State
#### 9.1.4 Operations in new 2-dimensional basis
#### 9.1.5 Grover's operator
### 9.2 Grover search in qiskit
### 9.3 Amplitude Amplification {amplitude-amplification}
#### 9.3.1 State preparation {state-preparation}

## 10 Quantum Fourier Transform & Phase Estimation
### 10.1 Quantum Fourier Transform {quantum-fourier-transform}
#### 10.1.1 Fast Fourier trick
#### 10.1.2 Phase gates
#### 10.1.3 Swap gate {swap-gate}
### 10.2 Phase Estimation {phase-estimation}
### 10.3 Pseudocode
#### 10.3.1 Qiskit implimentation
### 10.4 Controlled \(U^j\) gates

## 11 Order Finding & Factoring
### 11.1 Order-finding algorithm
#### 11.1.1 Oracle
### 11.2 Algorithm {shors-algorithm}
### 11.3 Continued fractions
### 11.4 Factoring
### 11.5 Hidden subgroup problem {hidden-subgroup-problem}
#### 11.5.1 Deutsch Problem
#### 11.5.2 Deutsch-Jozsa Problem
#### 11.5.3 Simon's algorithm {simons-algorithm}
#### 11.5.4 Period-finding {shors-algorithm}
#### 11.5.5 Order-finding {shors-algorithm}

## 12 Primitives: Sampler, Estimator & Variational Loops {qiskit, variational-quantum-circuits}
### 12.1 Primitive
### 12.2 Core Primitives
#### 12.2.1 Sampler (For bitstrings and distributions)
#### 12.2.2 Estimator (For physical properties/observables)
#### 12.2.3 Implementation Tiers
#### 12.2.4 Local sampler
### 12.3 Local estimator

## 13 Local Simulation with Qiskit Aer {qiskit}
### 13.1 Qiskit Aer
#### 13.1.1 Core functionalities
#### 13.1.2 Simulating a Quantum Circuit
#### 13.1.3 Simulation methods
#### 13.1.4 Saving Simulator state
#### 13.1.5 Setting the simulator to a custom state
### 13.2 Backend
#### 13.2.1 Backend simulation

## 14 Executing on IBM Quantum Runtime {superconducting-qubits}
### 14.1 IBM Runtime Service
#### 14.1.1 Credentials
#### 14.1.2 Service
#### 14.1.3 Ideal circuit
#### 14.1.4 Configuration
#### 14.1.5 Live properties (update every 24 hours)

## 15 Target Backends & Chip Constraints {superconducting-qubits, qubit-routing}
### 15.1 Backends (Fake providers)
### 15.2 Backend

## 16 Transpilation: Layout, Routing & Basis Translation {qubit-routing, circuit-synthesis}
### 16.1 Transpilation {gate-decomposition}
#### 16.1.1 Default transpilation
#### 16.1.2 Transpiler stages
### 16.2 Initialization stage
### 16.3 Layout stage
#### 16.3.1 Built-in pluggins for layout
### 16.4 Routing stage
### 16.5 Manual Layout

## 17 Optimization Levels, Custom Passes & Scheduling {circuit-optimization, circuit-synthesis}
### 17.1 Pass Managers
### 17.2 Passes
#### 17.2.1 1. Layout Selection (Placement)
#### 17.2.2 2. Routing
#### 17.2.3 3. Basis Change
#### 17.2.4 4. Optimizations
#### 17.2.5 5. Scheduling & Noise Mitigation
#### 17.2.6 6. Circuit Analysis
### 17.3 generate_preset_pass_manager
#### 17.3.1 Parameters
### 17.4 Custom Pass Managers
### 17.5 Low level details
#### 17.5.1 Target
#### 17.5.2 CouplingMap
### 17.6 Custom passes
### 17.7 Translation stage
#### 17.7.1 Built-in pluggins for translation
### 17.8 Optimization stage
### 17.9 Scheduling stage
#### 17.9.1 Built-in pluggins for scheduling

## 18 Density Matrices, Mixed States & Physical Noise {decoherence}
### 18.1 Density operators and subsystems {density-operator}
#### 18.1.1 Density operator of a qubit {density-operator}
#### 18.1.2 Density operator from statevector {density-operator}
#### 18.1.3 Pauli matrices
#### 18.1.4 Trace
#### 18.1.5 Partial trace
### 18.2 Building noise models {noise-models-for-error-correction}
#### 18.2.1 Qiskit Aer Noise module
#### 18.2.2 Quantum errors
#### 18.2.3 Add errors to a noise model

## 19 Readout Errors, Calibration & Fidelity Diagnostics {measurement, noise-models-for-error-correction}
### 19.1 Readout error and confusion matrices
### 19.2 Device-derived noise and fidelity comparison

## 20 Error Mitigation vs. Error Correction {quantum-error-mitigation}
### 20.1 Readout mitigation and dynamical decoupling
### 20.2 Mitigation overhead vs. fault-tolerant codes

## 21 Algorithmic & Simulation Capstone {shors-algorithm}
### 21.1 Problem 1: Simulating Synthetic "Fractional" Matter
#### 21.1.1 1. Context: The Rules of the Universe
#### 21.1.2 2. The Objective
#### 21.1.3 3. Your Tasks
#### 21.1.4 4. Technical Constraints
#### 21.1.5 5. Deliverables
### 21.2 Problem 3: Flexible Representation of Quantum Images (FRQI)
#### 21.2.1 1. Context: Pixels vs. Amplitudes
#### 21.2.2 2. The Objective
#### 21.2.3 3. Your Tasks
#### 21.2.4 4. Technical Constraints
#### 21.2.5 5. Deliverables
### 21.3 Problem 6: Shor's factoring

## 22 Hardware Optimization Capstone & Next Steps {quantum-approximate-optimization-algorithm}
### 22.1 Problem 2: Forensic Fingerprinting of Quantum Hardware
#### 22.1.1 1. Context: The Digital Fingerprint
#### 22.1.2 2. The Objective
#### 22.1.3 3. Your Tasks
#### 22.1.4 4. Technical Constraints
#### 22.1.5 5. Deliverables
### 22.2 Problem 4: Portfolio Optimization with Real Market Data
#### 22.2.1 1. Context: The Risk-Reward Balance
#### 22.2.2 2. The Objective
#### 22.2.3 3. Your Tasks
#### 22.2.4 4. Technical Constraints
#### 22.2.5 5. Deliverables
### 22.3 Problem 5: Quantum Nim (The State-Eater Game)
#### 22.3.1 1. Context: The Game of Nim
#### 22.3.2 2. The Objective
#### 22.3.3 3. Your Tasks
#### 22.3.4 4. Technical Constraints
#### 22.3.5 5. Deliverables
### 22.4 Reproducible packaging & paths forward
#### 22.4.1 Where to go next
