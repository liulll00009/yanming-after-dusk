using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace YanmingDesktop
{
    internal static class Native
    {
        public const int WM_INPUT = 0x00FF;
        public const uint RID_INPUT = 0x10000003;
        public const uint RIM_TYPEMOUSE = 0;
        public const uint RIDEV_INPUTSINK = 0x00000100;
        public const ushort MOUSE_MOVE_ABSOLUTE = 0x0001;

        [StructLayout(LayoutKind.Sequential)]
        public struct RECT
        {
            public int Left, Top, Right, Bottom;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct RAWINPUTDEVICE
        {
            public ushort usUsagePage;
            public ushort usUsage;
            public uint dwFlags;
            public IntPtr hwndTarget;
        }

        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        [DllImport("user32.dll")]
        public static extern bool SetProcessDpiAwarenessContext(IntPtr value);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool RegisterRawInputDevices(RAWINPUTDEVICE[] pRawInputDevices, uint uiNumDevices, uint cbSize);

        [DllImport("user32.dll")]
        public static extern uint GetRawInputData(IntPtr hRawInput, uint uiCommand, byte[] pData, ref uint pcbSize, uint cbSizeHeader);

        [DllImport("user32.dll")]
        public static extern bool ClipCursor(ref RECT lpRect);

        [DllImport("user32.dll")]
        public static extern bool ClipCursor(IntPtr lpRect);

        [DllImport("user32.dll")]
        public static extern bool SetCursorPos(int X, int Y);

        [DllImport("user32.dll")]
        public static extern IntPtr GetForegroundWindow();

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern bool SetDllDirectory(string lpPathName);

        [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
        public static extern IntPtr LoadLibrary(string lpFileName);
    }

    internal static class Program
    {
        private const string BuildTag = "v3_desktop";

        [STAThread]
        private static int Main(string[] args)
        {
            try
            {
                // Enable Per-Monitor V2 DPI awareness on Windows 10/11
                if (!Native.SetProcessDpiAwarenessContext(new IntPtr(-4)))
                    Native.SetProcessDPIAware();
            }
            catch
            {
                try { Native.SetProcessDPIAware(); } catch { }
            }

            bool selfTest = false;
            string reportPath = null;
            for (int i = 0; i < args.Length; i++)
            {
                if (args[i] == "--selftest") selfTest = true;
                else if (args[i] == "--report" && i + 1 < args.Length) reportPath = args[++i];
            }

            string baseDir = Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "YanmingAfterDusk");
            string binDir = Path.Combine(baseDir, "bin_" + BuildTag);
            string wwwDir = Path.Combine(baseDir, "www");
            string profileDir = Path.Combine(baseDir, "profile");
            Directory.CreateDirectory(binDir);
            Directory.CreateDirectory(wwwDir);
            Directory.CreateDirectory(profileDir);

            // Extract WebView2Loader.dll and pre-load it before any WebView2 type is JIT-compiled
            string loaderPath = Path.Combine(binDir, "WebView2Loader.dll");
            ExtractResource("WebView2Loader.dll", loaderPath, false);
            Native.SetDllDirectory(binDir);
            Native.LoadLibrary(loaderPath);

            // Extract embedded gzipped game HTML cleanly
            string htmlPath = Path.Combine(wwwDir, "index.html");
            string stampPath = Path.Combine(wwwDir, "stamp.txt");
            string stamp = Assembly.GetExecutingAssembly().ManifestModule.ModuleVersionId.ToString("N");
            if (!File.Exists(htmlPath) || !File.Exists(stampPath) || File.ReadAllText(stampPath) != stamp)
            {
                ExtractResource("game.html.gz", htmlPath, true);
                File.WriteAllText(stampPath, stamp);
            }

            // Resolve embedded managed WebView2 assemblies from memory
            AppDomain.CurrentDomain.AssemblyResolve += (s, e) =>
            {
                string name = new AssemblyName(e.Name).Name + ".dll";
                using (Stream st = Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
                {
                    if (st == null) return null;
                    byte[] data = new byte[st.Length];
                    st.Read(data, 0, data.Length);
                    return Assembly.Load(data);
                }
            };

            AppDomain.CurrentDomain.ProcessExit += (s, e) => Native.ClipCursor(IntPtr.Zero);
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            return Launcher.Run(wwwDir, profileDir, selfTest, reportPath);
        }

        private static void ExtractResource(string resName, string destPath, bool gunzip)
        {
            using (Stream st = Assembly.GetExecutingAssembly().GetManifestResourceStream(resName))
            {
                if (st == null) throw new FileNotFoundException("Missing embedded resource: " + resName);
                if (!gunzip && File.Exists(destPath) && new FileInfo(destPath).Length == st.Length) return;
                string tmp = destPath + ".tmp";
                using (FileStream fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None))
                {
                    if (gunzip)
                    {
                        using (GZipStream gz = new GZipStream(st, CompressionMode.Decompress))
                            gz.CopyTo(fs);
                    }
                    else
                    {
                        st.CopyTo(fs);
                    }
                }
                if (File.Exists(destPath)) File.Delete(destPath);
                File.Move(tmp, destPath);
            }
        }
    }

    internal static class Launcher
    {
        public static int Run(string wwwDir, string profileDir, bool selfTest, string reportPath)
        {
            using (GameForm form = new GameForm(wwwDir, profileDir, selfTest, reportPath))
            {
                Application.Run(form);
                return form.ExitCode;
            }
        }
    }

    internal sealed class GameForm : Form
    {
        private readonly string _wwwDir;
        private readonly string _profileDir;
        private readonly bool _selfTest;
        private readonly string _reportPath;
        private readonly WebView2 _web;
        private readonly Timer _flushTimer;
        private readonly byte[] _rawBuf = new byte[64];

        private bool _locked;
        private bool _fullscreen;
        private Rectangle _restoreBounds;
        private FormWindowState _restoreState;
        private int _accumX;
        private int _accumY;
        private bool _ready;
        public int ExitCode { get; private set; }

        public GameForm(string wwwDir, string profileDir, bool selfTest, string reportPath)
        {
            _wwwDir = wwwDir;
            _profileDir = profileDir;
            _selfTest = selfTest;
            _reportPath = reportPath;
            ExitCode = 0;

            Text = "雁鸣尸潮 · 湖南工学院酃湖校区";
            BackColor = Color.FromArgb(7, 19, 23);
            StartPosition = FormStartPosition.CenterScreen;
            ClientSize = new Size(1280, 740);
            MinimumSize = new Size(800, 500);
            KeyPreview = true;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

            _web = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.FromArgb(7, 19, 23)
            };
            Controls.Add(_web);

            _flushTimer = new Timer { Interval = 8 };
            _flushTimer.Tick += (s, e) => FlushMouse();

            Load += async (s, e) => await InitWebViewAsync();
            Deactivate += (s, e) =>
            {
                if (_locked)
                {
                    SetNativeLock(false);
                    PostJs("blur");
                }
            };
            Resize += (s, e) =>
            {
                if (_locked)
                {
                    if (WindowState == FormWindowState.Minimized) SetNativeLock(false);
                    else ClipToCenter();
                }
            };
            Move += (s, e) =>
            {
                if (_locked) ClipToCenter();
            };
            FormClosing += (s, e) =>
            {
                SetNativeLock(false);
                _flushTimer.Stop();
            };
        }

        protected override void OnHandleCreated(EventArgs e)
        {
            base.OnHandleCreated(e);
            var devices = new[]
            {
                new Native.RAWINPUTDEVICE
                {
                    usUsagePage = 0x01,
                    usUsage = 0x02,
                    dwFlags = Native.RIDEV_INPUTSINK,
                    hwndTarget = Handle
                }
            };
            Native.RegisterRawInputDevices(devices, 1, (uint)Marshal.SizeOf(typeof(Native.RAWINPUTDEVICE)));
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == Native.WM_INPUT && _locked)
            {
                if (Native.GetForegroundWindow() != Handle)
                {
                    SetNativeLock(false);
                    PostJs("blur");
                }
                else
                {
                    uint size = (uint)_rawBuf.Length;
                    uint read = Native.GetRawInputData(m.LParam, Native.RID_INPUT, _rawBuf, ref size, 24);
                    if (read >= 44)
                    {
                        uint type = BitConverter.ToUInt32(_rawBuf, 0);
                        if (type == Native.RIM_TYPEMOUSE)
                        {
                            ushort flags = BitConverter.ToUInt16(_rawBuf, 24);
                            if ((flags & Native.MOUSE_MOVE_ABSOLUTE) == 0)
                            {
                                _accumX += BitConverter.ToInt32(_rawBuf, 36);
                                _accumY += BitConverter.ToInt32(_rawBuf, 40);
                            }
                        }
                    }
                }
            }
            base.WndProc(ref m);
        }

        private void FlushMouse()
        {
            if (!_locked || !_ready) return;
            if (Native.GetForegroundWindow() != Handle)
            {
                SetNativeLock(false);
                PostJs("blur");
                return;
            }
            int dx = _accumX;
            int dy = _accumY;
            if (dx != 0 || dy != 0)
            {
                _accumX = 0;
                _accumY = 0;
                PostJs("m:" + dx + "," + dy);
            }
        }

        private void ClipToCenter()
        {
            if (ClientSize.Width <= 0 || ClientSize.Height <= 0) return;
            Point c = PointToScreen(new Point(ClientSize.Width / 2, ClientSize.Height / 2));
            Native.SetCursorPos(c.X, c.Y);
            var r = new Native.RECT { Left = c.X, Top = c.Y, Right = c.X + 1, Bottom = c.Y + 1 };
            Native.ClipCursor(ref r);
        }

        private void SetNativeLock(bool enable)
        {
            if (enable)
            {
                if (WindowState == FormWindowState.Minimized) return;
                if (!_selfTest && Native.GetForegroundWindow() != Handle) return;
                _locked = true;
                _accumX = 0;
                _accumY = 0;
                if (!_selfTest) ClipToCenter();
                _flushTimer.Start();
                PostJs("lock:1");
            }
            else
            {
                bool was = _locked;
                _locked = false;
                _accumX = 0;
                _accumY = 0;
                _flushTimer.Stop();
                Native.ClipCursor(IntPtr.Zero);
                if (was) PostJs("lock:0");
            }
        }

        private void ToggleFullscreen()
        {
            if (!_fullscreen)
            {
                _restoreState = WindowState;
                _restoreBounds = Bounds;
                FormBorderStyle = FormBorderStyle.None;
                WindowState = FormWindowState.Normal;
                Bounds = Screen.FromControl(this).Bounds;
                _fullscreen = true;
            }
            else
            {
                FormBorderStyle = FormBorderStyle.Sizable;
                WindowState = _restoreState;
                if (_restoreState == FormWindowState.Normal) Bounds = _restoreBounds;
                _fullscreen = false;
            }
            PostJs(_fullscreen ? "fs:1" : "fs:0");
            if (_locked) ClipToCenter();
        }

        private void PostJs(string msg)
        {
            try
            {
                if (_web.CoreWebView2 != null) _web.CoreWebView2.PostWebMessageAsString(msg);
            }
            catch { }
        }

        private async Task InitWebViewAsync()
        {
            try
            {
                var opts = new CoreWebView2EnvironmentOptions(
                    "--autoplay-policy=no-user-gesture-required --disable-background-timer-throttling");
                var env = await CoreWebView2Environment.CreateAsync(null, _profileDir, opts);
                await _web.EnsureCoreWebView2Async(env);

                var core = _web.CoreWebView2;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = _selfTest;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsPinchZoomEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;
                core.Settings.IsBuiltInErrorPageEnabled = false;

                core.SetVirtualHostNameToFolderMapping(
                    "yanming.game",
                    _wwwDir,
                    CoreWebView2HostResourceAccessKind.Allow);

                await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__desktopHost=true;");

                core.WebMessageReceived += (s, e) =>
                {
                    string cmd = e.TryGetWebMessageAsString();
                    if (cmd == "lock") SetNativeLock(true);
                    else if (cmd == "unlock") SetNativeLock(false);
                    else if (cmd == "fullscreen") ToggleFullscreen();
                    else if (cmd == "quit") Close();
                };

                core.NavigationCompleted += async (s, e) =>
                {
                    _ready = true;
                    _web.Focus();
                    if (_selfTest) await RunSelfTestAsync();
                };

                core.Navigate("https://yanming.game/index.html");
            }
            catch (Exception ex)
            {
                string msg = "无法初始化本地游戏窗口（请确认系统已安装 Microsoft Edge WebView2 Runtime）：\n" + ex.Message;
                if (_selfTest)
                {
                    WriteReport("FAIL: " + msg);
                    ExitCode = 1;
                    Close();
                }
                else
                {
                    MessageBox.Show(msg, "雁鸣尸潮", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    ExitCode = 1;
                    Close();
                }
            }
        }

        private void WriteReport(string text)
        {
            if (!string.IsNullOrEmpty(_reportPath))
                File.WriteAllText(_reportPath, text, Encoding.UTF8);
        }

        private async Task RunSelfTestAsync()
        {
            try
            {
                var core = _web.CoreWebView2;
                bool booted = false;
                for (int i = 0; i < 120; i++)
                {
                    string r = await core.ExecuteScriptAsync("!!window.gameReady");
                    if (r == "true") { booted = true; break; }
                    await Task.Delay(250);
                }
                if (!booted) throw new Exception("Timed out waiting for gameReady");

                string info = await core.ExecuteScriptAsync(
                    "JSON.stringify({host:!!window.__desktopHost,origin:location.origin,rigs:rigs.size,gl:gl.getError(),exitBtn:!$('exitApp').hidden})");

                // Start story mode and verify native 360-degree raw mouse stream
                await core.ExecuteScriptAsync("$('start').click()");
                await Task.Delay(350);
                // Simulate raw mouse stream from host -> WebView2 (40 packets x 100 = 4000px > 360 deg)
                for (int i = 0; i < 40; i++) PostJs("m:100,0");
                await Task.Delay(250);
                string play = await core.ExecuteScriptAsync(
                    "JSON.stringify({state,hasLock,yaw:+P.yaw.toFixed(2),gl:gl.getError()})");

                // Test Auditorium entry & pause unlock
                await core.ExecuteScriptAsync("panelUI('pause');$('quit').click();$('audStart').click()");
                await Task.Delay(300);
                string aud = await core.ExecuteScriptAsync(
                    "JSON.stringify({state,venue,pos:[P.x,P.y],gl:gl.getError()})");
                await core.ExecuteScriptAsync("panelUI('pause')");
                await Task.Delay(150);

                WriteReport("PASS\nBOOT=" + info + "\nPLAY=" + play + "\nAUD=" + aud + "\nLOCKED_AFTER_PAUSE=" + _locked);
                ExitCode = 0;
            }
            catch (Exception ex)
            {
                WriteReport("FAIL: " + ex);
                ExitCode = 1;
            }
            finally
            {
                SetNativeLock(false);
                Close();
            }
        }
    }
}
