pairs = {")": "(", "]": "[", "}": "{"}
stack = []
balanced = True
for ch in input():
    if ch in pairs.values():
        stack.append(ch)
    elif ch in pairs and (not stack or stack.pop() != pairs[ch]):
        balanced = False
        break
print("yes" if balanced and not stack else "no")
