import re
import sys
from collections import Counter

k, _, text = sys.stdin.read().partition("\n")
for word, count in Counter(re.findall(r"[a-z]+", text.lower())).most_common(int(k)):
    print(word, count)
