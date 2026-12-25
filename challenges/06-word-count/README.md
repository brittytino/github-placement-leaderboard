Count the words in a text and print the most common ones.

A word is a run of the letters `a` to `z`. Upper and lower case count as the same word, and everything else separates words.

## Input

The first line is an integer `k`. The rest is the text, on one or more lines.

## Output

The `k` most common words, one per line, as `word count`. Order by count, highest first. When counts are equal, order alphabetically. If there are fewer than `k` different words, print them all.

## Example

Input:

```text
2
The cat saw the dog. The dog ran.
```

Output:

```text
the 3
dog 2
```
