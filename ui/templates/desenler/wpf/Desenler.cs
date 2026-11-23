// teknesyum-ui template desenler/wpf/Desenler.cs
#nullable enable
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Threading;

namespace {{AD}}.Kabuk
{
    public enum Uygunluk
    {
        Temiz,
        Uyari,
        Iki,
        Kural
    }

    static class DesenYardim
    {
        public static object? Kaynak(string ad) => Application.Current?.TryFindResource(ad);
        public static double Sayi(string ad, double yedek) => Kaynak(ad) is double d ? d : yedek;
        public static Brush? Firca(string ad) => Kaynak(ad) as Brush;

        public static Brush? Karisim(string a, string b)
        {
            if (Kaynak(a) is not SolidColorBrush x || Kaynak(b) is not SolidColorBrush y)
                return Firca(a);
            return new SolidColorBrush(Color.FromArgb(
                (byte)((x.Color.A + y.Color.A) / 2), (byte)((x.Color.R + y.Color.R) / 2),
                (byte)((x.Color.G + y.Color.G) / 2), (byte)((x.Color.B + y.Color.B) / 2)));
        }

        public static void Boya(TextBlock yazi, string firca)
        {
            yazi.SetResourceReference(TextBlock.ForegroundProperty, firca);
            yazi.SetResourceReference(TextBlock.FontSizeProperty, "FontSize1");
            yazi.SetResourceReference(TextBlock.FontFamilyProperty, "FontSans");
        }
    }

    public sealed class IkiBasisDugme : Button
    {
        readonly DispatcherTimer zaman = new();
        object? ilk;
        bool onay;

        public string OnayMetni { get; set; } = "Onaylamak için tekrar bas";
        public TimeSpan Sure { get; set; } = TimeSpan.FromSeconds(3);
        public Action? Calistir { get; set; }

        public IkiBasisDugme()
        {
            zaman.Tick += (_, _) => Geri();
        }

        protected override void OnClick()
        {
            base.OnClick();
            if (onay)
            {
                Geri();
                Calistir?.Invoke();
                return;
            }
            ilk = Content;
            Content = OnayMetni;
            onay = true;
            SetResourceReference(ForegroundProperty, "Warning");
            zaman.Interval = Sure;
            zaman.Start();
        }

        void Geri()
        {
            zaman.Stop();
            if (!onay)
                return;
            onay = false;
            Content = ilk;
            ClearValue(ForegroundProperty);
        }
    }

    public sealed class UzunBasisYuvasi : Border
    {
        readonly Border dolgu = new() { HorizontalAlignment = HorizontalAlignment.Left, IsHitTestVisible = false };
        readonly Grid kap = new();
        readonly DispatcherTimer zaman = new() { Interval = TimeSpan.FromMilliseconds(16) };
        readonly Stopwatch saat = new();
        int dugme = -1;
        bool tamam;

        public TimeSpan Sure { get; set; } = TimeSpan.FromSeconds(1);
        public Action? Yukle { get; set; }
        public Action? Kaydet { get; set; }
        public Action? Sil { get; set; }

        public UIElement? Icerik
        {
            get => kap.Children.Count > 1 ? kap.Children[1] : null;
            set
            {
                while (kap.Children.Count > 1)
                    kap.Children.RemoveAt(1);
                if (value is not null)
                    kap.Children.Add(value);
            }
        }

        public UzunBasisYuvasi()
        {
            Focusable = true;
            ClipToBounds = true;
            dolgu.SetResourceReference(BackgroundProperty, "Renk1x30");
            SetResourceReference(BorderBrushProperty, "BorderDefault");
            SetResourceReference(BorderThicknessProperty, "BorderWidth");
            SetResourceReference(CornerRadiusProperty, "Radius");
            kap.Children.Add(dolgu);
            Child = kap;
            zaman.Tick += (_, _) => Adim();
        }

        void Dolum(double v) => dolgu.Width = v * ActualWidth;

        void Adim()
        {
            var v = Math.Min(1, saat.Elapsed.TotalMilliseconds / Sure.TotalMilliseconds);
            Dolum(v);
            if (v < 1)
                return;
            zaman.Stop();
            tamam = true;
            if (dugme == 0)
                Kaydet?.Invoke();
            else if (dugme == 2)
                Sil?.Invoke();
            Dolum(0);
            dugme = -1;
        }

        void Iptal()
        {
            zaman.Stop();
            Dolum(0);
            dugme = -1;
        }

        protected override void OnMouseDown(MouseButtonEventArgs e)
        {
            base.OnMouseDown(e);
            if (e.ChangedButton == MouseButton.Left)
                dugme = 0;
            else if (e.ChangedButton == MouseButton.Right)
                dugme = 2;
            else
                return;
            tamam = false;
            e.Handled = true;
            Focus();
            saat.Restart();
            zaman.Start();
        }

        protected override void OnMouseUp(MouseButtonEventArgs e)
        {
            base.OnMouseUp(e);
            var erken = dugme == 0 && !tamam;
            Iptal();
            if (erken)
                Yukle?.Invoke();
        }

        protected override void OnMouseLeave(MouseEventArgs e)
        {
            base.OnMouseLeave(e);
            Iptal();
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            base.OnKeyDown(e);
            if (e.Key is Key.Enter or Key.Space)
            {
                e.Handled = true;
                Yukle?.Invoke();
            }
        }
    }

    public static class SurukleUygunluk
    {
        public static void Baglan(
            FrameworkElement kaynak,
            Func<IReadOnlyList<Border>> hedefler,
            Func<FrameworkElement, Border, (Uygunluk Durum, string Neden)> degerlendir,
            Action<FrameworkElement, Border, Uygunluk> birak,
            Action<string, bool> bildir,
            double esik = 4)
        {
            var baslangic = new Point();
            var basili = false;
            var suruklenen = false;
            var sonuc = new Dictionary<Border, (Uygunluk Durum, string Neden)>();
            var eski = new Dictionary<Border, (Brush? Firca, Thickness Kalinlik, object? Ipucu)>();

            void Boya(Border h, Brush? firca)
            {
                if (!eski.ContainsKey(h))
                    eski[h] = (h.BorderBrush, h.BorderThickness, h.ToolTip);
                h.BorderBrush = firca;
                h.BorderThickness = new Thickness(DesenYardim.Sayi("FocusWidth", 2));
            }

            void Temizle()
            {
                foreach (var (h, e) in eski)
                {
                    h.BorderBrush = e.Firca;
                    h.BorderThickness = e.Kalinlik;
                    h.ToolTip = e.Ipucu;
                }
                eski.Clear();
            }

            kaynak.MouseLeftButtonDown += (_, e) =>
            {
                basili = true;
                suruklenen = false;
                baslangic = e.GetPosition(kaynak);
            };

            kaynak.MouseMove += (_, e) =>
            {
                if (!basili || suruklenen || e.LeftButton != MouseButtonState.Pressed)
                    return;
                var p = e.GetPosition(kaynak);
                if ((p - baslangic).Length < esik)
                    return;
                suruklenen = true;
                kaynak.CaptureMouse();
                sonuc.Clear();
                if (kaynak is Border kb)
                    Boya(kb, DesenYardim.Firca("TextBody"));
                foreach (var h in hedefler())
                {
                    var s = degerlendir(kaynak, h);
                    sonuc[h] = s;
                    Boya(h, s.Durum switch
                    {
                        Uygunluk.Temiz => DesenYardim.Firca("Success"),
                        Uygunluk.Uyari => DesenYardim.Firca("Warning"),
                        Uygunluk.Iki => DesenYardim.Karisim("Danger", "Warning"),
                        _ => DesenYardim.Firca("Danger")
                    });
                    h.ToolTip = s.Neden;
                }
            };

            kaynak.PreviewMouseLeftButtonUp += (_, e) =>
            {
                if (!basili)
                    return;
                basili = false;
                if (!suruklenen)
                    return;
                e.Handled = true;
                suruklenen = false;
                kaynak.ReleaseMouseCapture();
                var hedef = hedefler().FirstOrDefault(h => new Rect(0, 0, h.ActualWidth, h.ActualHeight).Contains(e.GetPosition(h)));
                var durum = hedef is not null && sonuc.TryGetValue(hedef, out var s) ? s : default;
                Temizle();
                if (hedef is null)
                    return;
                if (durum.Durum == Uygunluk.Kural)
                {
                    bildir(durum.Neden, true);
                    return;
                }
                if (durum.Durum != Uygunluk.Temiz)
                    bildir(durum.Neden, false);
                birak(kaynak, hedef, durum.Durum);
            };
        }
    }

    public sealed class SabitTablo : Grid
    {
        readonly Grid baslikSirasi = new();
        readonly StackPanel govde = new();
        readonly IReadOnlyList<GridLength> genislikler;

        public SabitTablo(IReadOnlyList<string> basliklar, IReadOnlyList<GridLength>? genislikler = null)
        {
            this.genislikler = genislikler ?? basliklar.Select(_ => new GridLength(1, GridUnitType.Star)).ToArray();
            RowDefinitions.Add(new RowDefinition { Height = GridLength.Auto });
            RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
            var baslikKutusu = new Border { Padding = new Thickness(0, 0, DesenYardim.Sayi("ScrollbarWidth", 8), 0) };
            baslikKutusu.SetResourceReference(Border.BackgroundProperty, "Surface");
            baslikKutusu.Child = baslikSirasi;
            foreach (var g in this.genislikler)
                baslikSirasi.ColumnDefinitions.Add(new ColumnDefinition { Width = g });
            for (var i = 0; i < basliklar.Count; i++)
            {
                var b = new TextBlock { Text = basliklar[i], Margin = new Thickness(DesenYardim.Sayi("Space2", 8)) };
                b.SetResourceReference(StyleProperty, "Label");
                SetColumn(b, i);
                baslikSirasi.Children.Add(b);
            }
            Children.Add(baslikKutusu);
            var kaydirici = new ScrollViewer { VerticalScrollBarVisibility = ScrollBarVisibility.Auto, HorizontalScrollBarVisibility = ScrollBarVisibility.Disabled, Content = govde };
            SetRow(kaydirici, 1);
            Children.Add(kaydirici);
        }

        public void Satir(params object[] hucreler)
        {
            var sira = new Grid();
            foreach (var g in genislikler)
                sira.ColumnDefinitions.Add(new ColumnDefinition { Width = g });
            for (var i = 0; i < hucreler.Length && i < genislikler.Count; i++)
            {
                FrameworkElement c;
                if (hucreler[i] is FrameworkElement oge)
                    c = oge;
                else
                {
                    var yazi = new TextBlock { Text = hucreler[i]?.ToString() ?? "" };
                    yazi.SetResourceReference(StyleProperty, "Body");
                    c = yazi;
                }
                c.Margin = new Thickness(DesenYardim.Sayi("Space2", 8));
                SetColumn(c, i);
                sira.Children.Add(c);
            }
            var kutu = new Border
            {
                BorderThickness = new Thickness(0, 0, 0, DesenYardim.Kaynak("BorderWidth") is Thickness t ? t.Left : 1),
                Child = sira
            };
            kutu.SetResourceReference(Border.BorderBrushProperty, "BorderDecorative");
            govde.Children.Add(kutu);
        }

        public void Temizle() => govde.Children.Clear();
    }

    public sealed class SorunRozeti : Border
    {
        readonly TextBlock yazi = new() { HorizontalAlignment = HorizontalAlignment.Center };

        public SorunRozeti()
        {
            Child = yazi;
            Visibility = Visibility.Collapsed;
            Background = Brushes.Transparent;
            HorizontalAlignment = HorizontalAlignment.Left;
            yazi.SetResourceReference(TextBlock.FontSizeProperty, "FontSize1");
            yazi.SetResourceReference(TextBlock.FontFamilyProperty, "FontSans");
            SetResourceReference(BorderThicknessProperty, "BorderWidth");
            SetResourceReference(CornerRadiusProperty, "Radius");
            MinWidth = DesenYardim.Sayi("IconSize2", 20);
            Padding = new Thickness(DesenYardim.Sayi("Space1", 4), 0, DesenYardim.Sayi("Space1", 4), 0);
        }

        public int Adet { get; private set; }

        public void Say(int adet)
        {
            Adet = adet;
            Visibility = adet > 0 ? Visibility.Visible : Visibility.Collapsed;
            yazi.Text = adet.ToString(System.Globalization.CultureInfo.CurrentCulture);
            var firca = DesenYardim.Karisim("Danger", "Warning");
            BorderBrush = firca;
            yazi.Foreground = firca;
        }
    }
}
