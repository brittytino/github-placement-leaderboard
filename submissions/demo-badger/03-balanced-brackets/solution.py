# Counts each kind of bracket. Misses the ordering cases.
line = input()
same = all(line.count(a) == line.count(b) for a, b in ["()", "[]", "{}"])
print("yes" if same else "no")
