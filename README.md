# ds-mini-project-
# SomaiyaSat Radio Traffic Control

Ground-segment web app for the SomaiyaSat PocketQube mission (KJ Somaiya, Data Structures lab mini project).
It decides what a satellite transmits during a short LEO pass when TT&C, SSTV, Codec2 and M17 compete for one radio link.

## Run
Requires Node.js 18+. No npm install needed.

    node server.js        # then open http://localhost:3000

## Where each data structure is used
| File | Structure | Job in the system |
|---|---|---|
| core.js | Array of structures | Packet store (id, mode, size, priority, status) |
| ds/sll.js | Singly linked list (tail pointer) | Mission event log |
| ds/stack.js | Stack | Link-budget formula: infix to postfix, then evaluation |
| ds/queue.js | Static circular queue | Six RF time-slots on the shared radio front-end |
| ds/bst.js | BST built from doubly-linked-list nodes | Priority index: next packet to send is the leftmost node |
| ds/graph.js | Graph (adjacency list), BFS and DFS | Subsystem dependencies and failure impact |
| ds/sort.js | Bubble, insertion, merge, quick sort; binary search | Packet archive reports and lookup by id |
| ds/hash.js | Hash table on a circular array | Command and mode dictionary (linear probing, tombstones, rehash) |

## API
GET /api/state, POST /api/packets, POST /api/budget, POST /api/pass, POST /api/subsystem, POST /api/command, GET /api/archive?key=&alg=&find=

State is kept in memory and resets when the server restarts.

website
https://somaiyasat-radiotc.onrender.com/
