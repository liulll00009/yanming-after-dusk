"""Build standalone single-file Windows desktop executable 雁鸣尸潮.exe."""
from pathlib import Path
import gzip, subprocess, sys, urllib.request, zipfile

WEBVIEW2_VER = "1.0.2903.40"
NUPKG_URL = f"https://www.nuget.org/api/v2/package/Microsoft.Web.WebView2/{WEBVIEW2_VER}"

root = Path(__file__).resolve().parent
repo_root = root.parent
game_dir = repo_root / "game"
out_dir = repo_root / "outputs" / "雁鸣尸潮"
pkg_dir = root / "sdk" / "pkg"

# 1. Ensure HTML build & icon are up to date
subprocess.run([sys.executable, str(game_dir / "build.py")], check=True)
ico_path = root / "app.ico"
if not ico_path.exists():
    subprocess.run([sys.executable, str(root / "make_icon.py")], check=True)

# 2. Auto-fetch Microsoft.Web.WebView2 NuGet package if missing
core_dll = pkg_dir / "lib" / "net462" / "Microsoft.Web.WebView2.Core.dll"
wf_dll = pkg_dir / "lib" / "net462" / "Microsoft.Web.WebView2.WinForms.dll"
loader_dll = pkg_dir / "runtimes" / "win-x64" / "native" / "WebView2Loader.dll"
if not (core_dll.exists() and wf_dll.exists() and loader_dll.exists()):
    pkg_dir.mkdir(parents=True, exist_ok=True)
    nupkg = root / "sdk" / f"Microsoft.Web.WebView2.{WEBVIEW2_VER}.nupkg"
    print(f"Downloading WebView2 SDK {WEBVIEW2_VER} from NuGet...")
    urllib.request.urlretrieve(NUPKG_URL, nupkg)
    with zipfile.ZipFile(nupkg, "r") as z:
        z.extractall(pkg_dir)

# 3. Gzip-compress standalone HTML to embed inside exe
html_path = out_dir / "雁鸣尸潮.html"
gz_path = root / "game.html.gz"
gz_path.write_bytes(gzip.compress(html_path.read_bytes(), compresslevel=6))
print("Compressed game.html.gz:", gz_path.stat().st_size)

# 4. Locate .NET Framework 4.8 csc.exe and compile single-file exe
csc = Path(r"C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe")
for p in (csc, core_dll, wf_dll, loader_dll):
    assert p.exists(), f"Missing required file: {p}"

exe_out = out_dir / "雁鸣尸潮.exe"
cmd = [
    str(csc),
    "/nologo",
    "/target:winexe",
    "/platform:x64",
    "/optimize+",
    "/codepage:65001",
    f"/win32icon:{ico_path}",
    f"/out:{exe_out}",
    "/reference:System.dll",
    "/reference:System.Drawing.dll",
    "/reference:System.Windows.Forms.dll",
    f"/reference:{core_dll}",
    f"/reference:{wf_dll}",
    f"/resource:{core_dll},Microsoft.Web.WebView2.Core.dll",
    f"/resource:{wf_dll},Microsoft.Web.WebView2.WinForms.dll",
    f"/resource:{loader_dll},WebView2Loader.dll",
    f"/resource:{gz_path},game.html.gz",
    str(root / "Program.cs"),
]
print("Compiling:", exe_out)
r = subprocess.run(cmd, capture_output=True, text=True)
if r.stdout:
    print(r.stdout)
if r.stderr:
    print(r.stderr)
if r.returncode != 0:
    sys.exit(r.returncode)
print("Built desktop exe:", exe_out, exe_out.stat().st_size, "bytes")
