events = []
for _ in range(int(input())):
    start, end = map(int, input().split())
    events += [(start, 1), (end, -1)]
rooms = most = 0
for _, change in sorted(events):
    rooms += change
    most = max(most, rooms)
print(most)
