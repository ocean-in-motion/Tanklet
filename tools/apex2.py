"""Swap the original Operation Apex for the rebuild (apex2/).

The original Apex code in index.html is wrapped in /*APEX1:BEGIN*/ ... /*APEX1:END*/ markers.
swap() removes every marked piece and puts apex2/art.js + apex2/apex2.js where the first one was.
The beta build uses this; the live game keeps the original until the rebuild is launched.
"""
import os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B, E = '/*APEX1:BEGIN*/', '/*APEX1:END*/'

def module():
    return '\n'.join(open(os.path.join(root, 'apex2', f), encoding='utf-8').read() for f in ('art.js', 'apex2.js'))

def swap(s):
    assert s.count(B) == s.count(E) and s.count(B) > 0, 'Apex markers missing or unbalanced'
    out, i, first = [], 0, True
    while True:
        b = s.find(B, i)
        if b < 0:
            out.append(s[i:]); break
        e = s.find(E, b)
        assert e > b
        out.append(s[i:b])
        if first:
            out.append('\n' + module() + '\n'); first = False
        i = e + len(E)
    r = ''.join(out)
    assert B not in r and E not in r
    return r
