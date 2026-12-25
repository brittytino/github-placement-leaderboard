Simulate Conway's Game of Life. Each cell in the grid is alive (`#`) or empty (`.`), and has up to eight neighbors. Every generation, all cells change at the same moment:

- A living cell with two or three living neighbors stays alive. Otherwise it dies.
- An empty cell with exactly three living neighbors comes to life.

Everything outside the grid is always empty.

## Input

The first line has the number of generations, then the rows and columns. The grid follows, one row per line.

## Output

The grid after that many generations.

## Example

Input:

```text
1 3 3
.#.
.#.
.#.
```

Output:

```text
...
###
...
```
