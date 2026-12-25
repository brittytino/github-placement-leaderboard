import re
import sys
from collections import Counter

k, _, text = sys.stdin.read().partition("\n")
counts = Counter(re.findall(r"[a-z]+", text.lower()))
for word, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))[: int(k)]:
    print(word, count)
