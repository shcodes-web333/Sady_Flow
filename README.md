# StudyFlow - Smart Task Scheduler

A student planner built with HTML, CSS, JavaScript and C++ (WebAssembly).

## Team
- Aya Khaled (25030212)
- Firas Ayman (25030455)
- Yousef Hamdy (25030436)

Course: Data Structure. Supervisor: Dr. Shymaa.

## Run
Open `Code/index.html` in any modern browser.

## C++ data structures (`Code/scheduler.cpp`)
- Priority Queue (binary heap): study order
- Binary Search Tree: deadline alerts sorted by date
- Stack: undo delete

## Rebuild the C++ (needs clang and wasm-ld)
    cd Code
    clang++ --target=wasm32 -O2 -nostdlib -fno-builtin -fno-exceptions -Wl,--no-entry -Wl,--export-dynamic -o s.wasm scheduler.cpp
    echo "const SCHEDULER_WASM = \"$(base64 -w0 s.wasm)\";" > scheduler-wasm.js

## Folders
`Code` project source, `Report` project report, `Presentation` slides.
