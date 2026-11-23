// teknesyum-ui template rehber/wpf/Rehber.cs
#nullable enable
using System;
using System.Collections.Generic;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Animation;
using System.Windows.Threading;

namespace {{AD}}.Kabuk
{
    public sealed record YardimKaydi(string Anahtar, Func<FrameworkElement, bool> Eslesme, string Ad, string Aciklama);

    public sealed record RehberAyar(Func<string, object?> Oku, Action<string, object?> Yaz);

    public sealed class RehberMetinleri
    {
        public string Bant { get; set; } = "Rehberi açmak için sağ Ctrl tuşunu basılı tut…";
        public string Simdi { get; set; } = "Şimdi:";
        public string Devam { get; set; } = "Rehberle devam";
        public string Kapat { get; set; } = "Rehberi kapat";
    }

    static class RehberYardim
    {
        public static object? Kaynak(string ad) => Application.Current?.TryFindResource(ad);
        public static double Sayi(string ad, double yedek) => Kaynak(ad) is double d ? d : yedek;
        public static TimeSpan Sure(string ad, double ms) => Kaynak(ad) is TimeSpan d ? d : TimeSpan.FromMilliseconds(ms);

        public static void Boya(TextBlock yazi, string firca)
        {
            yazi.SetResourceReference(TextBlock.ForegroundProperty, firca);
            yazi.SetResourceReference(TextBlock.FontSizeProperty, "FontSize1");
            yazi.SetResourceReference(TextBlock.FontFamilyProperty, "FontSans");
        }
    }

    public sealed class RehberBalonu : Border
    {
        readonly TextBlock baslik = new();
        readonly TextBlock aciklama = new() { TextWrapping = TextWrapping.Wrap };
        readonly TextBlock simdi = new() { TextWrapping = TextWrapping.Wrap };

        public RehberBalonu()
        {
            IsHitTestVisible = false;
            SetResourceReference(StyleProperty, "Panel");
            Padding = new Thickness(RehberYardim.Sayi("Space3", 12));
            MaxWidth = RehberYardim.Sayi("ToastWidth", 360);
            var yigin = new StackPanel();
            foreach (var y in new[] { baslik, aciklama, simdi })
                yigin.Children.Add(y);
            aciklama.Margin = new Thickness(0, RehberYardim.Sayi("Space1", 4), 0, 0);
            simdi.Margin = new Thickness(0, RehberYardim.Sayi("Space1", 4), 0, 0);
            Child = yigin;
            RehberYardim.Boya(baslik, "TextBody");
            baslik.SetResourceReference(TextBlock.FontWeightProperty, "WeightSemi");
            RehberYardim.Boya(aciklama, "TextBody");
            RehberYardim.Boya(simdi, "Success");
        }

        public void Doldur(string ad, string metin, string cumle, string etiket)
        {
            baslik.Text = ad;
            aciklama.Text = metin;
            simdi.Text = string.IsNullOrEmpty(cumle) ? "" : etiket + " " + cumle;
            simdi.Visibility = string.IsNullOrEmpty(cumle) ? Visibility.Collapsed : Visibility.Visible;
        }
    }

    public sealed class RehberBandi : Border
    {
        readonly RehberAyar ayar;

        public RehberBandi(RehberAyar ayar, string metin)
        {
            this.ayar = ayar;
            var yazi = new TextBlock { Text = metin, TextWrapping = TextWrapping.Wrap };
            RehberYardim.Boya(yazi, "Success");
            Child = yazi;
            Background = Brushes.Transparent;
            SetResourceReference(BorderBrushProperty, "Success");
            SetResourceReference(CornerRadiusProperty, "Radius");
            var kalinlik = RehberYardim.Kaynak("BorderWidth") is Thickness t ? t.Left : 1;
            BorderThickness = new Thickness(kalinlik * 2);
            Padding = new Thickness(RehberYardim.Sayi("Space3", 12), RehberYardim.Sayi("Space2", 8), RehberYardim.Sayi("Space3", 12), RehberYardim.Sayi("Space2", 8));
            Visibility = ayar.Oku("rehberAcik") is not false && ayar.Oku("yardimGoruldu") is not true ? Visibility.Visible : Visibility.Collapsed;
        }

        public void Goruldu()
        {
            ayar.Yaz("yardimGoruldu", true);
            if (Visibility != Visibility.Visible)
                return;
            var sure = RehberYardim.Sure("TBase", 240);
            var animasyon = new DoubleAnimation(0, sure);
            animasyon.Completed += (_, _) => Visibility = Visibility.Collapsed;
            BeginAnimation(OpacityProperty, animasyon);
        }
    }

    sealed class YolCercevesi : Adorner
    {
        readonly Pen kalem;

        public YolCercevesi(UIElement hedef, Brush firca, double kalinlik) : base(hedef)
        {
            IsHitTestVisible = false;
            kalem = new Pen(firca, kalinlik);
        }

        protected override void OnRender(DrawingContext cizim)
        {
            var kutu = new Rect(AdornedElement.RenderSize);
            var pay = kalem.Thickness / 2;
            kutu.Inflate(-pay, -pay);
            cizim.DrawRectangle(null, kalem, kutu);
        }
    }

    public sealed class Rehber
    {
        readonly Window pencere;
        readonly IReadOnlyList<YardimKaydi> yardim;
        readonly Func<string> bolum;
        readonly Func<string, string> simdi;
        readonly Func<string>? calisiyor;
        readonly RehberMetinleri metin;
        readonly RehberBalonu kutu = new();
        readonly Popup balon = new()
        {
            Placement = PlacementMode.Relative,
            AllowsTransparency = true,
            StaysOpen = true,
            PopupAnimation = PopupAnimation.None,
            IsHitTestVisible = false
        };
        bool acik;
        Point imlec;

        public RehberBandi Bant { get; }

        public Rehber(Window pencere, IReadOnlyList<YardimKaydi> yardim, Func<string> bolum, Func<string, string> simdi, RehberAyar ayar, Func<string>? calisiyor = null, RehberMetinleri? metin = null)
        {
            this.pencere = pencere;
            this.yardim = yardim;
            this.bolum = bolum;
            this.simdi = simdi;
            this.calisiyor = calisiyor;
            this.metin = metin ?? new RehberMetinleri();
            Bant = new RehberBandi(ayar, this.metin.Bant);
            balon.PlacementTarget = pencere;
            balon.Child = kutu;
            pencere.PreviewKeyDown += Asagi;
            pencere.PreviewKeyUp += Yukari;
            pencere.PreviewMouseMove += Hareket;
            pencere.Deactivated += (_, _) => Kapat();
        }

        public void Kapat()
        {
            acik = false;
            balon.IsOpen = false;
        }

        void Asagi(object kaynak, KeyEventArgs e)
        {
            if (e.Key != Key.RightCtrl || acik)
                return;
            acik = true;
            Bant.Goruldu();
            Doldur();
        }

        void Yukari(object kaynak, KeyEventArgs e)
        {
            if (e.Key == Key.RightCtrl)
                Kapat();
        }

        void Hareket(object kaynak, MouseEventArgs e)
        {
            imlec = e.GetPosition(pencere);
            if (acik)
                Doldur();
        }

        YardimKaydi? Bul()
        {
            DependencyObject? n = pencere.InputHitTest(imlec) as DependencyObject;
            while (n is not null && !ReferenceEquals(n, pencere))
            {
                if (n is FrameworkElement c)
                    foreach (var k in yardim)
                        if (k.Eslesme(c))
                            return k;
                n = n is Visual or System.Windows.Media.Media3D.Visual3D ? VisualTreeHelper.GetParent(n) : LogicalTreeHelper.GetParent(n);
            }
            var acikBolum = bolum();
            foreach (var k in yardim)
                if (k.Anahtar == acikBolum)
                    return k;
            return null;
        }

        void Doldur()
        {
            var bulunan = Bul();
            if (bulunan is null)
            {
                balon.IsOpen = false;
                return;
            }
            var cumle = calisiyor?.Invoke();
            if (string.IsNullOrEmpty(cumle))
                cumle = simdi(bolum());
            kutu.Doldur(bulunan.Ad, bulunan.Aciklama, cumle, metin.Simdi);
            Yerlestir();
            balon.IsOpen = true;
        }

        void Yerlestir()
        {
            var pay = RehberYardim.Sayi("Space4", 16);
            kutu.Measure(new Size(double.PositiveInfinity, double.PositiveInfinity));
            var g = kutu.DesiredSize.Width;
            var y = kutu.DesiredSize.Height;
            var x = Math.Min(imlec.X + pay, pencere.ActualWidth - g - pay);
            var ust = imlec.Y + pay + y > pencere.ActualHeight ? imlec.Y - y - pay : imlec.Y + pay;
            balon.HorizontalOffset = Math.Max(pay, x);
            balon.VerticalOffset = Math.Max(pay, ust);
        }

        public static void Yol(UIElement hedef, RehberAyar? ayar = null)
        {
            if (ayar?.Oku("yolAcik") is false)
                return;
            var katman = AdornerLayer.GetAdornerLayer(hedef);
            if (katman is null || RehberYardim.Kaynak("Success") is not Brush firca)
                return;
            var cerceve = new YolCercevesi(hedef, firca, RehberYardim.Sayi("FocusWidth", 2));
            katman.Add(cerceve);
            var zaman = new DispatcherTimer { Interval = TimeSpan.FromSeconds(2) };
            zaman.Tick += (_, _) =>
            {
                zaman.Stop();
                katman.Remove(cerceve);
            };
            zaman.Start();
        }

        public static bool IlkBasis(RehberAyar ayar, Func<bool> atlanan, Action git, Action bildir)
        {
            if (ayar.Oku("rehberAcik") is false || ayar.Oku("ilkBasisYapildi") is true)
                return false;
            ayar.Yaz("ilkBasisYapildi", true);
            if (!atlanan())
                return false;
            git();
            bildir();
            return true;
        }
    }

    public sealed class RehberDevam : Border
    {
        public RehberDevam(RehberAyar ayar, RehberMetinleri? metin = null)
        {
            var m = metin ?? new RehberMetinleri();
            Visibility = ayar.Oku("rehberAcik") is not false && string.IsNullOrEmpty(ayar.Oku("rehberKarari") as string) ? Visibility.Visible : Visibility.Collapsed;
            SetResourceReference(StyleProperty, "Panel");
            Padding = new Thickness(RehberYardim.Sayi("Space3", 12), RehberYardim.Sayi("Space2", 8), RehberYardim.Sayi("Space3", 12), RehberYardim.Sayi("Space2", 8));
            var devam = new Button { Content = m.Devam, HorizontalAlignment = HorizontalAlignment.Left };
            devam.SetResourceReference(StyleProperty, "PrimaryButton");
            var kapat = new Button { Content = m.Kapat, Background = Brushes.Transparent, Margin = new Thickness(RehberYardim.Sayi("Space3", 12), 0, 0, 0) };
            kapat.SetResourceReference(Control.ForegroundProperty, "TextBody");
            void Karar(string deger)
            {
                ayar.Yaz("rehberKarari", deger);
                ayar.Yaz("rehberAcik", deger == "devam");
                Visibility = Visibility.Collapsed;
            }
            devam.Click += (_, _) => Karar("devam");
            kapat.Click += (_, _) => Karar("kapat");
            var sira = new StackPanel { Orientation = Orientation.Horizontal };
            sira.Children.Add(devam);
            sira.Children.Add(kapat);
            Child = sira;
        }
    }
}
