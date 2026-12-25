# Grabs the biggest coin first, which is not always best.
amount = int(input())
used = 0
for coin in sorted(map(int, input().split()), reverse=True):
    used += amount // coin
    amount %= coin
print(-1 if amount else used)
