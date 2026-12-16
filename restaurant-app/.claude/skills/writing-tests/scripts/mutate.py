#!/usr/bin/env python3
"""Mutation check: prove that each test fails when the behaviour it names is broken.

Usage (from anywhere, with the plan's Node version active and CHROME_BIN set to the test browser):

    python3 -I .claude/skills/writing-tests/scripts/mutate.py mutations.json [--out results.json]

mutations.json is a list of entries:

    {"tests": ["<full test name>", ...],   # tests this mutation must make fail
     "desc": "drop the final % 10",         # shown in the report table
     "file": "src/app/validators/pesel-validator.ts",   # relative to restaurant-app/
     "old": "exact text, must occur once", "new": "replacement"}

Each mutation is applied alone, the tests run (the whole suite, or only the specs
--cmd includes), and the file is restored byte for byte, also on errors or Ctrl-C
(not when the process is killed). A suite that does not compile proves
nothing, so such a mutation is reported as invalid, not as a kill.

Prints a markdown table (test | mutation | failed as expected) and exits non-zero
if any listed test survived its mutation or any mutation was invalid.
"""
import argparse
import json
import os
import re
import shlex
import subprocess
import sys
from pathlib import Path

APP = Path(__file__).resolve().parents[4]          # .../restaurant-app
DEFAULT_CMD = 'pnpm exec ng test --watch=false'
ANSI = re.compile(r'\x1b\[[0-9;]*[A-Za-z]')
# Vitest: " FAIL   restaurant-app (chromium)  src/app/x.spec.ts > Describe > it name"; the name is
# reported as Karma did, every describe name and the it name joined by spaces.
FAILED = re.compile(r'^ FAIL .*?\.spec\.ts > (.+?)\s*$', re.M)
TOTAL = re.compile(r'^\s*Tests +(.+?)\s*$', re.M)


def run_suite(cmd):
    run = subprocess.run(shlex.split(cmd), cwd=APP, capture_output=True, text=True, timeout=600)
    out = ANSI.sub('', run.stdout + run.stderr)
    totals = TOTAL.findall(out)
    return {
        'failed': sorted({name.replace(' > ', ' ') for name in FAILED.findall(out)}),
        'total': totals[-1] if totals else None,
        # No tests executed (build error, runner crash) proves nothing either.
        'compile_error': '[ERROR]' in out or 'error TS' in out or not totals or 'passed' not in totals[-1] and 'failed' not in totals[-1],
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('mutations')
    parser.add_argument('--out', help='write raw results as JSON')
    parser.add_argument('--cmd', default=os.environ.get('MUTATION_TEST_CMD', DEFAULT_CMD))
    args = parser.parse_args()
    mutations = json.load(open(args.mutations, encoding='utf-8'))

    baseline = run_suite(args.cmd)
    if baseline['compile_error'] or baseline['failed']:
        sys.exit(f"Suite is not green before mutating ({baseline['total']}); fix that first.")
    print(f"baseline: {baseline['total']}", file=sys.stderr)

    results, rows, problems = [], [], 0
    for m in mutations:
        path = APP / m['file']
        original = path.read_text(encoding='utf-8')
        count = original.count(m['old'])
        if count != 1:
            result = {'error': f"old text found {count} times in {m['file']}"}
        else:
            try:
                path.write_text(original.replace(m['old'], m['new']), encoding='utf-8')
                result = run_suite(args.cmd)
            finally:
                path.write_text(original, encoding='utf-8')
        results.append({**m, **result})
        print(f"{m['desc']}: {result.get('error') or result['total']}", file=sys.stderr)

        for test in m['tests']:
            if result.get('error'):
                verdict = f"invalid: {result['error']}"
            elif result['compile_error']:
                verdict = 'invalid: does not compile'
            elif test in result['failed']:
                verdict = 'yes'
            else:
                verdict = 'NO'
            problems += verdict != 'yes'
            rows.append(f"| {test} | {m['desc']} | {verdict} |")

    if args.out:
        json.dump(results, open(args.out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('| Test | Mutation | Failed as expected |')
    print('|---|---|---|')
    print('\n'.join(rows))
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    main()
