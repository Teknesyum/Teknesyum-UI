// teknesyum-ui template rehber/avalonia/Rehber.cs
#nullable enable
using System;
using System.Collections.Generic;
using Avalonia;
using Avalonia.Animation;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Controls.Primitives.PopupPositioning;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.Layout;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.Threading;
using Avalonia.VisualTree;

namespace {{AD}}.Kabuk
{
    public sealed record YardimKaydi(string Anahtar, Func<Control, bool> Eslesme, string Ad, string Aciklama);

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
        public static object? Kaynak(string ad) => Application.Current?.TryFindResource(ad, out var d) == true ? d : null;
        public static double Sayi(string ad, double yedek) => Kaynak(ad) is double d ? d : yedek;
        public static IBrush? Firca(string ad) => Kaynak(ad) as IBrush;
        public static TimeSpan Sure(string ad, double ms) => Kaynak(ad) is TimeSpan d ? d : TimeSpan.FromMilliseconds(ms);

        public static void Boya(TextBlock yazi, string firca)
        {
            yazi.Foreground = Firca(firca);
            yazi.FontSize = Sayi("FontSize1", 14);
            if (Kaynak("FontSans") is FontFamily f)
                yazi.FontFamily = f;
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
            if (RehberYardim.Kaynak("Panel") is ControlTheme tema)
                Theme = tema;
            Padding = new Thickness(RehberYardim.Sayi("Space3", 12));
            MaxWidth = RehberYardim.Sayi("ToastWidth", 360);
            Child = new StackPanel { Spacing = RehberYardim.Sayi("Space1", 4), Children = { baslik, aciklama, simdi } };
        }

        public void Doldur(string ad, string metin, string cumle, string etiket)
        {
            baslik.Text = ad;
            aciklama.Text = metin;
            simdi.Text = string.IsNullOrEmpty(cumle) ? "" : etiket + " " + cumle;
            simdi.IsVisible = !string.IsNullOrEmpty(cumle);
            RehberYardim.Boya(baslik, "TextBody");
            if (RehberYardim.Kaynak("WeightSemi") is FontWeight w)
                baslik.FontWeight = w;
            RehberYardim.Boya(aciklama, "TextBody");
            RehberYardim.Boya(simdi, "Success");
        }
    }

    public sealed class RehberBandi : Border
    {
        readonly RehberAyar ayar;
        readonly TextBlock yazi = new() { TextWrapping = TextWrapping.Wrap };

        public RehberBandi(RehberAyar ayar, string metin)
        {
            this.ayar = ayar;
            yazi.Text = metin;
            Child = yazi;
            Background = Brushes.Transparent;
            Transitions = new Transitions { new DoubleTransition { Property = OpacityProperty, Duration = RehberYardim.Sure("TBase", 240) } };
            IsVisible = ayar.Oku("rehberAcik") is not false && ayar.Oku("yardimGoruldu") is not true;
            ActualThemeVariantChanged += (_, _) => Boya();
        }

        protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
        {
            base.OnAttachedToVisualTree(e);
            Boya();
        }

        void Boya()
        {
            var kalinlik = RehberYardim.Kaynak("BorderWidth") is Thickness t ? t.Left : 1;
            BorderThickness = new Thickness(kalinlik * 2);
            BorderBrush = RehberYardim.Firca("Success");
            if (RehberYardim.Kaynak("Radius") is CornerRadius r)
                CornerRadius = r;
            Padding = new Thickness(RehberYardim.Sayi("Space3", 12), RehberYardim.Sayi("Space2", 8));
            RehberYardim.Boya(yazi, "Success");
        }

        public void Goruldu()
        {
            ayar.Yaz("yardimGoruldu", true);
            if (!IsVisible)
                return;
            Opacity = 0;
            DispatcherTimer.RunOnce(() => IsVisible = false, RehberYardim.Sure("TBase", 240));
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
            Placement = PlacementMode.AnchorAndGravity,
            PlacementAnchor = PopupAnchor.TopLeft,
            PlacementGravity = PopupGravity.BottomRight,
            IsLightDismissEnabled = false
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
            pencere.AddHandler(InputElement.KeyDownEvent, Asagi, RoutingStrategies.Tunnel, true);
            pencere.AddHandler(InputElement.KeyUpEvent, Yukari, RoutingStrategies.Tunnel, true);
            pencere.AddHandler(InputElement.PointerMovedEvent, Hareket, RoutingStrategies.Tunnel, true);
            pencere.Deactivated += (_, _) => Kapat();
        }

        public void Kapat()
        {
            acik = false;
            balon.IsOpen = false;
        }

        void Asagi(object? kaynak, KeyEventArgs e)
        {
            if (e.Key != Key.RightCtrl || acik)
                return;
            acik = true;
            Bant.Goruldu();
            Doldur();
        }

        void Yukari(object? kaynak, KeyEventArgs e)
        {
            if (e.Key == Key.RightCtrl)
                Kapat();
        }

        void Hareket(object? kaynak, PointerEventArgs e)
        {
            imlec = e.GetPosition(pencere);
            if (acik)
                Doldur();
        }

        YardimKaydi? Bul()
        {
            for (var n = pencere.InputHitTest(imlec) as Visual; n is not null && n != pencere; n = n.GetVisualParent())
            {
                if (n is not Control c)
                    continue;
                foreach (var k in yardim)
                    if (k.Eslesme(c))
                        return k;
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
            kutu.Measure(Size.Infinity);
            var g = kutu.DesiredSize.Width;
            var y = kutu.DesiredSize.Height;
            var x = Math.Min(imlec.X + pay, pencere.Bounds.Width - g - pay);
            var ust = imlec.Y + pay + y > pencere.Bounds.Height ? imlec.Y - y - pay : imlec.Y + pay;
            balon.HorizontalOffset = Math.Max(pay, x);
            balon.VerticalOffset = Math.Max(pay, ust);
        }

        public static void Yol(Control hedef, RehberAyar? ayar = null)
        {
            if (ayar?.Oku("yolAcik") is false)
                return;
            var katman = AdornerLayer.GetAdornerLayer(hedef);
            if (katman is null)
                return;
            var cerceve = new Border
            {
                IsHitTestVisible = false,
                BorderBrush = RehberYardim.Firca("Success"),
                BorderThickness = new Thickness(RehberYardim.Sayi("FocusWidth", 2)),
                CornerRadius = RehberYardim.Kaynak("Radius") is CornerRadius r ? r : default
            };
            AdornerLayer.SetAdornedElement(cerceve, hedef);
            katman.Children.Add(cerceve);
            DispatcherTimer.RunOnce(() => katman.Children.Remove(cerceve), TimeSpan.FromSeconds(2));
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
            IsVisible = ayar.Oku("rehberAcik") is not false && string.IsNullOrEmpty(ayar.Oku("rehberKarari") as string);
            if (RehberYardim.Kaynak("Panel") is ControlTheme tema)
                Theme = tema;
            Padding = new Thickness(RehberYardim.Sayi("Space3", 12), RehberYardim.Sayi("Space2", 8));
            var devam = new Button { Content = m.Devam, HorizontalAlignment = HorizontalAlignment.Left };
            if (RehberYardim.Kaynak("PrimaryButton") is ControlTheme birincil)
                devam.Theme = birincil;
            var kapat = new Button { Content = m.Kapat, Background = Brushes.Transparent, Foreground = RehberYardim.Firca("TextBody") };
            void Karar(string deger)
            {
                ayar.Yaz("rehberKarari", deger);
                ayar.Yaz("rehberAcik", deger == "devam");
                IsVisible = false;
            }
            devam.Click += (_, _) => Karar("devam");
            kapat.Click += (_, _) => Karar("kapat");
            Child = new StackPanel { Orientation = Orientation.Horizontal, Spacing = RehberYardim.Sayi("Space3", 12), Children = { devam, kapat } };
        }
    }
}
