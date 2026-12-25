steps, rows, cols = map(int, input().split())
grid = [input() for _ in range(rows)]
alive = {(r, c) for r in range(rows) for c in range(cols) if grid[r][c] == "#"}

def neighbors(r, c):
    return sum((r + y, c + x) in alive for y in (-1, 0, 1) for x in (-1, 0, 1) if y or x)

for _ in range(steps):
    alive = {
        (r, c) for r in range(rows) for c in range(cols)
        if neighbors(r, c) == 3 or (neighbors(r, c) == 2 and (r, c) in alive)
    }
for r in range(rows):
    print("".join("#" if (r, c) in alive else "." for c in range(cols)))
