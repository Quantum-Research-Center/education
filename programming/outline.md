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
### 2.1 The Qiskit ecosystem at a glance
### 2.2 Building your first quantum circuit
### 2.3 Inspecting states and operators (qiskit.quantum_info)
### 2.4 Running circuits with Primitives
### 2.5 Transpilation: adapting a circuit for hardware
### 2.6 Simulators, noise, and real quantum hardware
### 2.7 Visualizing circuits and results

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
### 4.1 Multi-qubit statevectors
#### Random quantum state
#### Ordering in Qiskit
#### Two-qubit measurement
#### Entanglement
#### Multi-qubit systems
### 4.2 Visualizing multi-qubit states
#### Multivector on Bloch sphere
#### Qsphere
#### Other visualization methods
### 4.3 Entanglement as a resource

## 5 Unitary Operators & Quantum Gates
### 5.1 Linear transformations
#### Writing an operator in outer product notation
#### Adjoint of an operator \(T^\dagger\)
#### \(TT^\dagger \neq T^\dagger T\)
### 5.2 State evolution
#### Single qubit Unitary operators
#### Unitary gate decompositions
### 5.3 Multiple qubit gates
#### CNOT gate
#### Controlled Gate
#### SWAP gate
### 5.4 Universality
### 5.5 Mapping input to states
### 5.6 Utilizing superposition

## 6 Multi-Qubit Circuits & Composition
### 6.1 Quantum Circuits
#### Creating Quantum circuits in qiskit
### 6.2 Hadamard gate
#### Exercise
#### Creating entangled states
#### Exercise
#### Creating a swap operation using CNOT gates
#### Exercise
#### Constructing single qubit controlled gates
#### Toffoli gate
#### Using Toffoli gate for multi-controlled gates

## 7 No-Cloning & Quantum Teleportation
### 7.1 Qubit copying gate
### 7.2 No-cloning theorem
#### How close can we come to cloning?
#### Implication
### 7.3 Quantum teleportation

## 8 Phase Kickback: Deutsch & Deutsch–Jozsa
### 8.1 Boolean function \(f:\{0,1\}\to\{0,1\}\)
### 8.2 Deutsch Problem
#### Classical solution
### 8.3 Oracles for functions
#### Quantum Parallelism
### 8.4 Deutsch's algorithm
### 8.5 Deutsch-Jozsa algorithm
#### Task:
#### Classical algorithms:
#### Quantum algorithm:
#### Quantum strategy
#### Constructing the Oracle \(U_f\) for constant function
#### Constructing the Oracle \(U_f\) for balanced function
#### Deutsch Oracle
#### Circuit

## 9 Grover’s Search & Amplitude Amplification
### 9.1 Grover's Search algorithm
#### Oracle
#### Reflection
#### Initial State
#### Operations in new 2-dimensional basis
#### Grover's operator
### 9.2 Grover search in qiskit
### 9.3 Amplitude Amplification
#### State preparation

## 10 Quantum Fourier Transform & Phase Estimation
### 10.1 Quantum Fourier Transform
#### Fast Fourier trick
#### Phase gates
#### Swap gate
### 10.2 Phase Estimation
### 10.3 Pseudocode
#### Qiskit implimentation
### 10.4 Controlled \(U^j\) gates

## 11 Order Finding & Factoring
### 11.1 Order-finding algorithm
#### Oracle
### 11.2 Algorithm
### 11.3 Continued fractions
### 11.4 Factoring
### 11.5 Hidden subgroup problem
#### Deutsch Problem
#### Deutsch-Jozsa Problem
#### Simon's algorithm
#### Period-finding
#### Order-finding

## 12 Primitives: Sampler, Estimator & Variational Loops
### 12.1 Primitive
### 12.2 Core Primitives
#### Sampler (For bitstrings and distributions)
#### Estimator (For physical properties/observables)
#### Implementation Tiers
#### Local sampler
### 12.3 Local estimator

## 13 Local Simulation with Qiskit Aer
### 13.1 Qiskit Aer
#### Core functionalities
#### Simulating a Quantum Circuit
#### Simulation methods
#### Saving Simulator state
#### Setting the simulator to a custom state
### 13.2 Backend
#### Backend simulation

## 14 Executing on IBM Quantum Runtime
### 14.1 IBM Runtime Service
#### Credentials
#### Service
#### Ideal circuit
#### Configuration
#### Live properties (update every 24 hours)

## 15 Target Backends & Chip Constraints
### 15.1 Backends (Fake providers)
### 15.2 Backend

## 16 Transpilation: Layout, Routing & Basis Translation
### 16.1 Transpilation
#### Default transpilation
#### Transpiler stages
### 16.2 Initialization stage
### 16.3 Layout stage
#### Built-in pluggins for layout
### 16.4 Routing stage
### 16.5 Manual Layout

## 17 Optimization Levels, Custom Passes & Scheduling
### 17.1 Pass Managers
### 17.2 Passes
#### 1. Layout Selection (Placement)
#### 2. Routing
#### 3. Basis Change
#### 4. Optimizations
#### 5. Scheduling & Noise Mitigation
#### 6. Circuit Analysis
### 17.3 generate_preset_pass_manager
#### Parameters
### 17.4 Custom Pass Managers
### 17.5 Low level details
#### Target
#### CouplingMap
### 17.6 Custom passes
### 17.7 Translation stage
#### Built-in pluggins for translation
### 17.8 Optimization stage
### 17.9 Scheduling stage
#### Built-in pluggins for scheduling

## 18 Density Matrices, Mixed States & Physical Noise
### 18.1 Density operators and subsystems
#### Density operator of a qubit
#### Density operator from statevector
#### Pauli matrices
#### Trace
#### Partial trace
### 18.2 Building noise models
#### Qiskit Aer Noise module
#### Quantum errors
#### Add errors to a noise model

## 19 Readout Errors, Calibration & Fidelity Diagnostics
### 19.1 Readout error and confusion matrices
### 19.2 Device-derived noise and fidelity comparison

## 20 Error Mitigation vs. Error Correction
### 20.1 Readout mitigation and dynamical decoupling
### 20.2 Mitigation overhead vs. fault-tolerant codes

## 21 Algorithmic & Simulation Capstone
### 21.1 Problem 1: Simulating Synthetic "Fractional" Matter
#### 1. Context: The Rules of the Universe
#### 2. The Objective
#### 3. Your Tasks
#### 4. Technical Constraints
#### 5. Deliverables
### 21.2 Problem 3: Flexible Representation of Quantum Images (FRQI)
#### 1. Context: Pixels vs. Amplitudes
#### 2. The Objective
#### 3. Your Tasks
#### 4. Technical Constraints
#### 5. Deliverables
### 21.3 Problem 6: Shor's factoring

## 22 Hardware Optimization Capstone & Next Steps
### 22.1 Problem 2: Forensic Fingerprinting of Quantum Hardware
#### 1. Context: The Digital Fingerprint
#### 2. The Objective
#### 3. Your Tasks
#### 4. Technical Constraints
#### 5. Deliverables
### 22.2 Problem 4: Portfolio Optimization with Real Market Data
#### 1. Context: The Risk-Reward Balance
#### 2. The Objective
#### 3. Your Tasks
#### 4. Technical Constraints
#### 5. Deliverables
### 22.3 Problem 5: Quantum Nim (The State-Eater Game)
#### 1. Context: The Game of Nim
#### 2. The Objective
#### 3. Your Tasks
#### 4. Technical Constraints
#### 5. Deliverables
### 22.4 Reproducible packaging & paths forward
#### Where to go next

