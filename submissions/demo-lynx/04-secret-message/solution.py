k = int(input()) % 26
out = ""
for ch in input():
    if ch.isalpha():
        base = ord("A") if ch.isupper() else ord("a")
        ch = chr((ord(ch) - base - k) % 26 + base)
    out += ch
print(out)
