import tempfile, subprocess
with tempfile.NamedTemporaryFile(delete=False, suffix='.ps1', mode='w', encoding='utf-8') as t:
    t.write('write-output"tst"')
    t.close()
    res = subprocess.run(['powershell', '-ExecutionPolicy', 'Bypass', '-File', t.name], capture_output=True, text=True)
    print("STDOUT:", res.stdout)
    print("STDERR:", res.stderr)
    print("CODE:", res.returncode)
