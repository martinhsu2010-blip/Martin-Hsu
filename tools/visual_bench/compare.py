"""Tabulate matched frames. Deltas are right minus left, in percentage points for pixel percentages."""
import argparse
import json
from pathlib import Path
from statistics import mean

METRICS = ('calls', 'triangles', 'geometries', 'textures', 'meanLuminance', 'whitePct', 'blackPct')
EXPOSURE = ('brightPct', 'nearWhitePct', 'darkPct')


def index(report, flag):
    rows = {}
    for frame in report['frames']:
        if flag and frame['flag'] != flag:
            continue
        key = (frame['preset'], frame['time'], frame['pose'])
        if not flag:
            key += (frame['flag'],)
        if key in rows:
            raise ValueError(f'Duplicate frame {key}')
        rows[key] = frame
    if not rows:
        raise ValueError(f'No frames for {flag or "comparison"}')
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('left', type=Path)
    parser.add_argument('right', type=Path)
    parser.add_argument('--flags', nargs=2, metavar=('LEFT', 'RIGHT'),
                        help='select variants, e.g. city kit')
    args = parser.parse_args()
    a, b = (json.loads(path.read_text()) for path in (args.left, args.right))
    if a['manifest'] != b['manifest']:
        parser.error('Camera or seed mismatch')
    left_flag, right_flag = args.flags or (None, None)
    left, right = index(a, left_flag), index(b, right_flag)
    if left.keys() != right.keys():
        parser.error(f'Unmatched frames: {left.keys() ^ right.keys()}')

    # Reports from before T-028c only have the original metrics.
    metrics = METRICS + tuple(m for m in EXPOSURE
                              if all(m in frame for rows in (left, right) for frame in rows.values()))

    def values(label, first, second):
        cells = []
        for metric in metrics:
            x, y = first[metric], second[metric]
            cells.append(f'{x:.4f} → {y:.4f} ({y-x:+.4f})' if isinstance(x, float)
                         else f'{x} → {y} ({y-x:+})')
        print('|', label, '|', ' | '.join(cells), '|')

    print(f'{args.left} ({left_flag or "all"}) → {args.right} ({right_flag or "all"})')
    print('\n| Frame | ' + ' | '.join(metrics) + ' |')
    print('|---|' + '---:|' * len(metrics))
    for key in left:
        values(' '.join(key), left[key], right[key])
    values('Mean', *({m: mean(row[m] for row in rows.values()) for m in metrics}
                     for rows in (left, right)))


if __name__ == '__main__':
    main()
