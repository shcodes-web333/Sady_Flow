// Smart Task Scheduler - Data Structures in C++ (compiled to WebAssembly)
// Each task is identified by its index in the JavaScript array.
// Dates are integers like 20261212, so they can be compared directly.

#define EXPORT extern "C" __attribute__((visibility("default")))
const int MAX = 1000;

struct Task {
    int index;
    int priority;   // 1 = High, 2 = Medium, 3 = Low
    int date;
    bool overdue;
};

// ===================== 1) PRIORITY QUEUE (Binary Heap) =====================
// Insert: O(log n)   Extract: O(log n)
class PriorityQueue {
    Task data[MAX];
    int size = 0;

    // true if a must be studied before b
    bool before(const Task& a, const Task& b) {
        if (a.overdue != b.overdue)   return a.overdue;
        if (a.priority != b.priority) return a.priority < b.priority;
        if (a.date != b.date)         return a.date < b.date;
        return a.index < b.index;
    }
    void swap(int i, int j) { Task t = data[i]; data[i] = data[j]; data[j] = t; }

public:
    void clear() { size = 0; }

    void push(Task t) {
        if (size == MAX) return;
        int i = size++;
        data[i] = t;
        while (i > 0 && before(data[i], data[(i - 1) / 2])) {   // sift up
            swap(i, (i - 1) / 2);
            i = (i - 1) / 2;
        }
    }

    int pop() {
        if (size == 0) return -1;
        int top = data[0].index;
        data[0] = data[--size];
        int i = 0;
        while (true) {                                          // sift down
            int left = 2 * i + 1, right = 2 * i + 2, best = i;
            if (left < size && before(data[left], data[best]))   best = left;
            if (right < size && before(data[right], data[best])) best = right;
            if (best == i) break;
            swap(i, best);
            i = best;
        }
        return top;
    }
};

// ===================== 2) BINARY SEARCH TREE (by deadline) =================
// Insert: O(h)   In-order traversal: O(n)
struct Node { int date, index, left, right; };

class DeadlineTree {
    Node nodes[MAX];
    int count = 0;
    int result[MAX];
    int resultSize = 0;

    void inorder(int n) {
        if (n == -1) return;
        inorder(nodes[n].left);
        result[resultSize++] = nodes[n].index;
        inorder(nodes[n].right);
    }

public:
    void clear() { count = 0; resultSize = 0; }

    void insert(int date, int index) {
        if (count == MAX) return;
        int id = count++;
        nodes[id] = { date, index, -1, -1 };
        if (id == 0) return;
        int cur = 0;
        while (true) {
            int& next = date < nodes[cur].date ? nodes[cur].left : nodes[cur].right;
            if (next == -1) { next = id; return; }
            cur = next;
        }
    }

    void build() { resultSize = 0; if (count > 0) inorder(0); }
    int get(int i) { return (i >= 0 && i < resultSize) ? result[i] : -1; }
};

// ===================== 3) STACK (Undo Delete) - LIFO =======================
// Push: O(1)   Pop: O(1)
class Stack {
    int data[MAX];
    int top = 0;
public:
    void push(int x) { if (top < MAX) data[top++] = x; }
    int pop()        { return top == 0 ? -1 : data[--top]; }
    int size()       { return top; }
};

static PriorityQueue pq;
static DeadlineTree tree;
static Stack undoStack;

// ===================== Functions called from JavaScript ====================
EXPORT void pqClear() { pq.clear(); }
EXPORT void pqPush(int index, int priority, int date, int overdue) {
    pq.push({ index, priority, date, overdue != 0 });
}
EXPORT int  pqPop() { return pq.pop(); }

EXPORT void treeClear() { tree.clear(); }
EXPORT void treeInsert(int date, int index) { tree.insert(date, index); }
EXPORT void treeBuild() { tree.build(); }
EXPORT int  treeGet(int i) { return tree.get(i); }

EXPORT void stackPushId(int x) { undoStack.push(x); }
EXPORT int  stackPopId() { return undoStack.pop(); }
EXPORT int  stackSize() { return undoStack.size(); }
