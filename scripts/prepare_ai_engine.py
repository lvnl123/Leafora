"""Fetch exact audited engine revision; keep third-party source out of app assets."""
import pathlib, subprocess, shutil
root=pathlib.Path(__file__).resolve().parents[1]
dest=root/'third_party/llama.cpp'
sha='4762ad7316dcdec20016ab5985fb46a27902204d'
if not dest.exists():
    dest.parent.mkdir(exist_ok=True)
    subprocess.run(['git','clone','--depth','1','--branch','b6000','https://github.com/ggml-org/llama.cpp.git',str(dest)],check=True)
actual=subprocess.check_output(['git','-C',str(dest),'rev-parse','HEAD'],text=True).strip()
assert actual==sha, f'Engine revision mismatch: {actual}'
licenses=root/'app/src/main/assets/licenses'
licenses.mkdir(exist_ok=True)
shutil.copyfile(dest/'LICENSE',licenses/'llama.cpp-MIT.txt')
