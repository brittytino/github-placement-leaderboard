#include <iostream>
#include <queue>
#include <string>
#include <vector>

int main() {
    int rows, cols;
    std::cin >> rows >> cols;
    std::vector<std::string> grid(rows);
    for (auto& row : grid) std::cin >> row;

    std::vector<int> dist(rows * cols, -1);
    std::queue<int> todo;
    for (int i = 0; i < rows * cols; i++) {
        if (grid[i / cols][i % cols] == 'S') { dist[i] = 0; todo.push(i); }
    }
    const int dr[] = {1, -1, 0, 0}, dc[] = {0, 0, 1, -1};
    while (!todo.empty()) {
        int at = todo.front(); todo.pop();
        int r = at / cols, c = at % cols;
        if (grid[r][c] == 'E') { std::cout << dist[at] << "\n"; return 0; }
        for (int d = 0; d < 4; d++) {
            int nr = r + dr[d], nc = c + dc[d];
            if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
            if (grid[nr][nc] == '#' || dist[nr * cols + nc] != -1) continue;
            dist[nr * cols + nc] = dist[at] + 1;
            todo.push(nr * cols + nc);
        }
    }
    std::cout << -1 << "\n";
}
