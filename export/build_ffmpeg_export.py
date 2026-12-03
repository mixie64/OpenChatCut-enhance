# -*- coding: utf-8 -*-
"""Prepare the low-memory export pipeline and write its launcher command."""
import os, sys, subprocess

# Regenerate ASS from the live project so captions match frontend edits.
WITH_SUBS = os.environ.get('OCC_SUBS', '0') == '1'
GEN_ASS = r'<APP_DIR>\_work_branch\src\generate_ass.py'
if WITH_SUBS:
    try:
        subprocess.run([sys.executable, GEN_ASS], check=True, capture_output=True, timeout=30)
    except Exception as e:
        print('WARN ASS generation failed:', e, file=sys.stderr)

PIPELINE = r'<APP_DIR>\_work_branch\src\export_pipeline.py'
PY = r'os.environ.get("OCC_PYTHON", sys.executable)'
cmd = [PY, PIPELINE]
with open(r'<APP_DIR>\_work_branch\export_cmd.txt', 'w', encoding='utf-8') as f:
    f.write(' '.join(f'"{x}"' if ' ' in x else x for x in cmd))
print('PIPELINE command written to export_cmd.txt')
