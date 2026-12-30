// Local Windows host for the same WebGL build. WebView2, not a global
// cursor hook, owns pointer lock and restores the cursor on focus loss.
using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class CityWindow : Form {
    readonly WebView2 game = new WebView2();
    const string Local = "http://127.0.0.1:8765/";
    const string Caption = "Živinice 3D | Walk + FPV";
    FormWindowState oldState;
    [STAThread] static void Main() {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new CityWindow());
    }
    CityWindow() {
        Text = Caption;
        StartPosition = FormStartPosition.CenterScreen;
        ClientSize = new Size(1280, 720);
        MinimumSize = new Size(800, 540);
        BackColor = Color.FromArgb(16, 27, 37);
        game.Dock = DockStyle.Fill;
        game.DefaultBackgroundColor = BackColor;
        game.AllowExternalDrop = false;
        Controls.Add(game);
        Shown += Open;
    }
    async void Open(object sender, EventArgs args) {
        try {
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Zivinice3D", "GameView");
            var env = await CoreWebView2Environment.CreateAsync(null, profile, null);
            if (IsDisposed) return;
            await game.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            var view = game.CoreWebView2;
            view.Settings.AreDefaultContextMenusEnabled = false;
            view.Settings.IsZoomControlEnabled = false;
            view.Settings.IsPinchZoomEnabled = false;
            view.Settings.IsStatusBarEnabled = false;
            view.Settings.AreBrowserAcceleratorKeysEnabled = false;
            view.NewWindowRequested += (s, e) => e.Handled = true;
            view.DownloadStarting += (s, e) => e.Cancel = true;
            view.ContainsFullScreenElementChanged += (s, e) => {
                if (view.ContainsFullScreenElement) {
                    oldState = WindowState;
                    WindowState = FormWindowState.Normal;
                    FormBorderStyle = FormBorderStyle.None;
                    WindowState = FormWindowState.Maximized;
                } else {
                    FormBorderStyle = FormBorderStyle.Sizable;
                    WindowState = oldState;
                }
            };
            string html = Path.GetFullPath(Path.Combine(Application.StartupPath, "..", "Zivinice.html"));
            string offline = new Uri(html).AbsoluteUri + "?site=ljiljan&dry=1";
            string online = Local + "?site=ljiljan&dry=1";
            view.NavigationStarting += (s, e) => {
                if (e.Uri != online && e.Uri != offline) e.Cancel = true;
            };
            bool fallback = false;
            view.NavigationCompleted += (s, e) => {
                if (!e.IsSuccess && !fallback && File.Exists(html)) {
                    fallback = true;
                    Text = Caption + " | Offline";
                    view.Navigate(offline);
                } else if (!e.IsSuccess) {
                    Text = Caption + " | " + e.WebErrorStatus;
                } else if (ContainsFocus || ActiveForm == this) game.Focus();
            };
            view.Navigate(online);
        } catch (Exception ex) {
            if (!IsDisposed) MessageBox.Show(this, ex.Message, Caption);
        }
    }
}
