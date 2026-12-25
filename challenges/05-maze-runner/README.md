Find the length of the shortest path through a maze. You can move up, down, left and right, but not diagonally.

- `S` is the start
- `E` is the exit
- `#` is a wall
- `.` is open floor

## Input

The first line has the number of rows and columns, each up to 200. The maze follows, one row per line.

## Output

The smallest number of steps from `S` to `E`, or `-1` if there is no way through.

## Example

Input:

```text
3 4
S.#E
..#.
....
```

Output:

```text
7
```
