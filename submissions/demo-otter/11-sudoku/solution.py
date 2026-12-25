grid = [[int(ch) for ch in input()] for _ in range(9)]

def options(r, c):
    used = set(grid[r]) | {row[c] for row in grid}
    top, left = r // 3 * 3, c // 3 * 3
    used |= {grid[y][x] for y in range(top, top + 3) for x in range(left, left + 3)}
    return [d for d in range(1, 10) if d not in used]

def solve():
    gaps = [(options(r, c), r, c) for r in range(9) for c in range(9) if grid[r][c] == 0]
    if not gaps:
        return True
    choices, r, c = min(gaps, key=lambda gap: len(gap[0]))
    for digit in choices:
        grid[r][c] = digit
        if solve():
            return True
    grid[r][c] = 0
    return False

solve()
for row in grid:
    print("".join(map(str, row)))
