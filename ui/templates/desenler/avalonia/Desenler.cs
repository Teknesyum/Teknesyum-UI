// teknesyum-ui template desenler/avalonia/Desenler.cs
#nullable enable
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.Markup.Xaml.MarkupExtensions;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.Threading;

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
        public static object? Kaynak(string ad) => Application.Current?.TryFindResource(ad, out var d) == true ? d : null;
        public static double Sayi(string ad, double yedek) => Kaynak(ad) is double d ? d : yedek;
        public static IBrush? Firca(string ad) => Kaynak(ad) as IBrush;

        public static IBrush? Karisim(string a, string b)
        {
            if (Kaynak(a) is not ISolidColorBrush x || Kaynak(b) is not ISolidColorBrush y)
                return Firca(a);
            return new SolidColorBrush(Color.FromArgb(
                (byte)((x.Color.A + y.Color.A) / 2), (byte)((x.Color.R + y.Color.R) / 2),
                (byte)((x.Color.G + y.Color.G) / 2), (byte)((x.Color.B + y.Color.B) / 2)));
        }

        public static void Boya(TextBlock yazi, string firca)
        {
            yazi.Foreground = Firca(firca);
            yazi.FontSize = Sayi("FontSize1", 14);
            if (Kaynak("FontSans") is FontFamily f)
                yazi.FontFamily = f;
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
            var stil = new Style(x => x.OfType<IkiBasisDugme>().Class("onay"));
            stil.Setters.Add(new Setter(ForegroundProperty, new DynamicResourceExtension("Warning")));
            Styles.Add(stil);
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
            Classes.Set("onay", true);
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
            Classes.Set("onay", false);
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

        public Control? Icerik
        {
            get => kap.Children.Count > 1 ? kap.Children[1] as Control : null;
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
            Background = Brushes.Transparent;
            kap.Children.Add(dolgu);
            Child = kap;
            zaman.Tick += (_, _) => Adim();
            ActualThemeVariantChanged += (_, _) => Boya();
        }

        protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
        {
            base.OnAttachedToVisualTree(e);
            Boya();
        }

        void Boya()
        {
            dolgu.Background = DesenYardim.Firca("Renk1x30");
            BorderBrush = DesenYardim.Firca("BorderDefault");
            BorderThickness = DesenYardim.Kaynak("BorderWidth") is Thickness t ? t : new Thickness(1);
            if (DesenYardim.Kaynak("Radius") is CornerRadius r)
                CornerRadius = r;
        }

        void Dolum(double v) => dolgu.Width = v * Bounds.Width;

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

        protected override void OnPointerPressed(PointerPressedEventArgs e)
        {
            base.OnPointerPressed(e);
            var ayar = e.GetCurrentPoint(this).Properties;
            if (ayar.IsLeftButtonPressed)
                dugme = 0;
            else if (ayar.IsRightButtonPressed)
                dugme = 2;
            else
                return;
            tamam = false;
            e.Handled = true;
            Focus();
            saat.Restart();
            zaman.Start();
        }

        protected override void OnPointerReleased(PointerReleasedEventArgs e)
        {
            base.OnPointerReleased(e);
            var erken = dugme == 0 && !tamam;
            Iptal();
            if (erken)
                Yukle?.Invoke();
        }

        protected override void OnPointerExited(PointerEventArgs e)
        {
            base.OnPointerExited(e);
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
            Control kaynak,
            Func<IReadOnlyList<Border>> hedefler,
            Func<Control, Border, (Uygunluk Durum, string Neden)> degerlendir,
            Action<Control, Border, Uygunluk> birak,
            Action<string, bool> bildir,
            double esik = 4)
        {
            var baslangic = new Point();
            var basili = false;
            var suruklenen = false;
            var sonuc = new Dictionary<Border, (Uygunluk Durum, string Neden)>();
            var eski = new Dictionary<Border, (IBrush? Firca, Thickness Kalinlik)>();

            void Boya(Border h, IBrush? firca)
            {
                if (!eski.ContainsKey(h))
                    eski[h] = (h.BorderBrush, h.BorderThickness);
                h.BorderBrush = firca;
                h.BorderThickness = new Thickness(DesenYardim.Sayi("FocusWidth", 2));
            }

            void Temizle()
            {
                foreach (var (h, e) in eski)
                {
                    h.BorderBrush = e.Firca;
                    h.BorderThickness = e.Kalinlik;
                    ToolTip.SetTip(h, null);
                }
                eski.Clear();
            }

            kaynak.AddHandler(InputElement.PointerPressedEvent, (object? _, PointerPressedEventArgs e) =>
            {
                basili = true;
                suruklenen = false;
                baslangic = e.GetPosition(kaynak);
                e.Pointer.Capture(kaynak);
            });

            kaynak.AddHandler(InputElement.PointerMovedEvent, (object? _, PointerEventArgs e) =>
            {
                if (!basili || suruklenen)
                    return;
                var p = e.GetPosition(kaynak);
                if (Math.Sqrt(Math.Pow(p.X - baslangic.X, 2) + Math.Pow(p.Y - baslangic.Y, 2)) < esik)
                    return;
                suruklenen = true;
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
                    ToolTip.SetTip(h, s.Neden);
                }
            });

            kaynak.AddHandler(InputElement.PointerReleasedEvent, (object? _, PointerReleasedEventArgs e) =>
            {
                if (!basili)
                    return;
                basili = false;
                e.Pointer.Capture(null);
                if (!suruklenen)
                    return;
                e.Handled = true;
                suruklenen = false;
                Border? hedef = null;
                foreach (var h in hedefler())
                    if (new Rect(h.Bounds.Size).Contains(e.GetPosition(h)))
                    {
                        hedef = h;
                        break;
                    }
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
            }, RoutingStrategies.Tunnel);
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
            RowDefinitions.Add(new RowDefinition(GridLength.Auto));
            RowDefinitions.Add(new RowDefinition(new GridLength(1, GridUnitType.Star)));
            var baslikKutusu = new Border { Padding = new Thickness(0, 0, DesenYardim.Sayi("ScrollbarWidth", 8), 0) };
            baslikKutusu.Child = baslikSirasi;
            if (DesenYardim.Firca("Surface") is IBrush yuzey)
                baslikKutusu.Background = yuzey;
            foreach (var g in this.genislikler)
                baslikSirasi.ColumnDefinitions.Add(new ColumnDefinition(g));
            for (var i = 0; i < basliklar.Count; i++)
            {
                var b = new TextBlock { Text = basliklar[i], Margin = new Thickness(DesenYardim.Sayi("Space2", 8)) };
                if (DesenYardim.Kaynak("Label") is ControlTheme tema)
                    b.Theme = tema;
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
                sira.ColumnDefinitions.Add(new ColumnDefinition(g));
            for (var i = 0; i < hucreler.Length && i < genislikler.Count; i++)
            {
                Control c;
                if (hucreler[i] is Control kontrol)
                    c = kontrol;
                else
                {
                    var yazi = new TextBlock { Text = hucreler[i]?.ToString() ?? "" };
                    if (DesenYardim.Kaynak("Body") is ControlTheme tema)
                        yazi.Theme = tema;
                    c = yazi;
                }
                c.Margin = new Thickness(DesenYardim.Sayi("Space2", 8));
                SetColumn(c, i);
                sira.Children.Add(c);
            }
            govde.Children.Add(new Border
            {
                BorderBrush = DesenYardim.Firca("BorderDecorative"),
                BorderThickness = new Thickness(0, 0, 0, DesenYardim.Kaynak("BorderWidth") is Thickness t ? t.Left : 1),
                Child = sira
            });
        }

        public void Temizle() => govde.Children.Clear();
    }

    public sealed class SorunRozeti : Border
    {
        readonly TextBlock yazi = new() { HorizontalAlignment = HorizontalAlignment.Center };

        public SorunRozeti()
        {
            Child = yazi;
            IsVisible = false;
            Background = Brushes.Transparent;
            HorizontalAlignment = HorizontalAlignment.Left;
        }

        public int Adet { get; private set; }

        public void Say(int adet)
        {
            Adet = adet;
            IsVisible = adet > 0;
            yazi.Text = adet.ToString(System.Globalization.CultureInfo.CurrentCulture);
            var firca = DesenYardim.Karisim("Danger", "Warning");
            BorderBrush = firca;
            yazi.Foreground = firca;
            yazi.FontSize = DesenYardim.Sayi("FontSize1", 14);
            if (DesenYardim.Kaynak("FontSans") is FontFamily f)
                yazi.FontFamily = f;
            BorderThickness = DesenYardim.Kaynak("BorderWidth") is Thickness t ? t : new Thickness(1);
            if (DesenYardim.Kaynak("Radius") is CornerRadius r)
                CornerRadius = r;
            MinWidth = DesenYardim.Sayi("IconSize2", 20);
            Padding = new Thickness(DesenYardim.Sayi("Space1", 4), 0);
        }
    }
}
