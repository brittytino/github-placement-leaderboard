import csv
import sys

rows = list(csv.reader(sys.stdin))
if rows:
    widths = [max(len(cell) for cell in column) for column in zip(*rows)]
    rows.insert(1, ["-" * max(3, width) for width in widths])
    for row in rows:
        print("| " + " | ".join(cell.ljust(max(3, w)) for cell, w in zip(row, widths)) + " |")
