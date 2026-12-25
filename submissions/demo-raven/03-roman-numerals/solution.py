# Does not handle the subtracting pairs yet.
n = int(input())
for value, symbol in [(1000, "M"), (500, "D"), (100, "C"), (50, "L"), (10, "X"), (5, "V"), (1, "I")]:
    print(symbol * (n // value), end="")
    n %= value
