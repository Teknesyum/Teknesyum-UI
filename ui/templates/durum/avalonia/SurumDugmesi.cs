// teknesyum-ui template durum/avalonia/SurumDugmesi.cs
#nullable enable
using System;
using System.Threading.Tasks;
using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Avalonia.Controls.Documents;
using Avalonia.Controls.Presenters;
using Avalonia.Controls.Primitives;
using Avalonia.Controls.Primitives.PopupPositioning;
using Avalonia.Controls.Templates;
using Avalonia.Layout;
using Avalonia.Markup.Xaml.MarkupExtensions;
using Avalonia.Media;
using Avalonia.Styling;
using Avalonia.Threading;

namespace {{AD}}.Kabuk
{
    public enum SurumDurumu
    {
        Guncel,
        Var,
        Hata
    }

    public sealed record SurumSonucu(SurumDurumu Durum, string Surum = "", string Notlar = "", string Mesaj = "");

    public sealed class SurumDugmesi : Button
    {
        public static readonly StyledProperty<string> SurumProperty =
            AvaloniaProperty.Register<SurumDugmesi, string>(nameof(Surum), "");
        public static readonly StyledProperty<string> DenetleMetniProperty =
            AvaloniaProperty.Register<SurumDugmesi, string>(nameof(DenetleMetni), "Güncellemeleri denetle");
        public static readonly StyledProperty<string> DenetleniyorMetniProperty =
            AvaloniaProperty.Register<SurumDugmesi, string>(nameof(DenetleniyorMetni), "Güncelleme denetleniyor…");
        public static readonly StyledProperty<string> GuncelMetniProperty =
            AvaloniaProperty.Register<SurumDugmesi, string>(nameof(GuncelMetni), "Güncel sürümdesiniz");
        public static readonly StyledProperty<string> HataMetniProperty =
            AvaloniaProperty.Register<SurumDugmesi, string>(nameof(HataMetni), "Güncelleme denetlenemedi");

        public string Surum { get => GetValue(SurumProperty); set => SetValue(SurumProperty, value); }
        public string DenetleMetni { get => GetValue(DenetleMetniProperty); set => SetValue(DenetleMetniProperty, value); }
        public string DenetleniyorMetni { get => GetValue(DenetleniyorMetniProperty); set => SetValue(DenetleniyorMetniProperty, value); }
        public string GuncelMetni { get => GetValue(GuncelMetniProperty); set => SetValue(GuncelMetniProperty, value); }
        public string HataMetni { get => GetValue(HataMetniProperty); set => SetValue(HataMetniProperty, value); }
        public bool OnayIste { get; set; }
        public Func<Task<SurumSonucu>>? Denetle { get; set; }
        public Func<SurumSonucu, Task>? Kur { get; set; }
        public Func<SurumSonucu, Task<bool>>? Sor { get; set; }

        readonly Popup bildirim = new()
        {
            Placement = PlacementMode.AnchorAndGravity,
            PlacementAnchor = PopupAnchor.TopLeft,
            PlacementGravity = PopupGravity.BottomRight,
            IsLightDismissEnabled = false
        };
        readonly DispatcherTimer zaman = new();
        bool calisiyor;
        int nesil;

        public SurumDugmesi()
        {
            Background = Brushes.Transparent;
            BorderThickness = default;
            Padding = default;
            Cursor = new Avalonia.Input.Cursor(Avalonia.Input.StandardCursorType.Hand);
            Template = new FuncControlTemplate<SurumDugmesi>((d, _) => new ContentPresenter
            {
                Name = "PART_Icerik",
                [!ContentPresenter.ContentProperty] = d[!ContentProperty],
                [!TextElement.ForegroundProperty] = d[!ForegroundProperty],
                VerticalContentAlignment = VerticalAlignment.Center
            });
            Styles.Add(Kural(null, "LabelVersionBrush"));
            Styles.Add(Kural(":pointerover", "Renk1"));
            Styles.Add(Kural(":focus-visible", "Renk1"));
            ToolTip.SetTip(this, DenetleMetni);
            AutomationProperties.SetName(this, DenetleMetni);
            zaman.Tick += (_, _) => Kapat();
            LogicalChildren.Add(bildirim);
        }

        static Style Kural(string? durum, string firca)
        {
            var stil = new Style(x => durum is null ? x.OfType<SurumDugmesi>() : x.OfType<SurumDugmesi>().Class(durum));
            stil.Setters.Add(new Setter(ForegroundProperty, new DynamicResourceExtension(firca)));
            if (durum is null)
            {
                stil.Setters.Add(new Setter(FontSizeProperty, new DynamicResourceExtension("LabelVersionSize")));
                stil.Setters.Add(new Setter(FontWeightProperty, new DynamicResourceExtension("LabelVersionWeight")));
                stil.Setters.Add(new Setter(FontFamilyProperty, new DynamicResourceExtension("FontSans")));
                stil.Setters.Add(new Setter(MinHeightProperty, new DynamicResourceExtension("TargetMin")));
                stil.Setters.Add(new Setter(MinWidthProperty, new DynamicResourceExtension("TargetMin")));
            }
            return stil;
        }

        protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
        {
            base.OnPropertyChanged(change);
            if (change.Property == SurumProperty)
                Content = Surum;
            if (change.Property == DenetleMetniProperty)
            {
                ToolTip.SetTip(this, DenetleMetni);
                AutomationProperties.SetName(this, DenetleMetni);
            }
        }

        protected override async void OnClick()
        {
            base.OnClick();
            if (calisiyor || Denetle is null)
                return;
            calisiyor = true;
            Goster(DenetleniyorMetni, "Renk1", false);
            try
            {
                var s = await Denetle();
                if (s.Durum == SurumDurumu.Guncel)
                    Goster(GuncelMetni + " (" + Surum + ")", "Success", true);
                else if (s.Durum == SurumDurumu.Hata)
                    Goster(string.IsNullOrWhiteSpace(s.Mesaj) ? HataMetni : HataMetni + ": " + s.Mesaj, "DangerText", true);
                else
                {
                    Kapat();
                    if ((!OnayIste || Sor is null || await Sor(s)) && Kur is not null)
                        await Kur(s);
                }
            }
            catch (Exception e)
            {
                Goster(HataMetni + ": " + e.Message, "DangerText", true);
            }
            finally
            {
                calisiyor = false;
            }
        }

        object? Kaynak(string ad) => Application.Current?.TryFindResource(ad, out var d) == true ? d : null;

        void Goster(string metin, string firca, bool sonra)
        {
            nesil++;
            zaman.Stop();
            var ilk = !bildirim.IsOpen;
            var kutu = bildirim.Child as Border;
            var yazi = kutu?.Child as TextBlock;
            if (kutu is null || yazi is null)
            {
                yazi = new TextBlock { TextWrapping = TextWrapping.Wrap };
                kutu = new Border
                {
                    MaxWidth = Kaynak("ToastWidth") is double c ? c : 360,
                    Opacity = 0,
                    IsHitTestVisible = false,
                    Child = yazi,
                    Transitions = new Avalonia.Animation.Transitions
                    {
                        new Avalonia.Animation.DoubleTransition { Property = OpacityProperty, Duration = Kaynak("TBase") is TimeSpan d ? d : TimeSpan.FromMilliseconds(240) }
                    }
                };
                if (Kaynak("Panel") is ControlTheme tema)
                    kutu.Theme = tema;
                kutu.Padding = new Thickness(12, 8);
                AutomationProperties.SetLiveSetting(kutu, AutomationLiveSetting.Polite);
                bildirim.Child = kutu;
            }
            yazi.Text = metin;
            if (Kaynak(firca) is IBrush f)
                yazi.Foreground = f;
            var pay = Kaynak("ToastInset") is double a ? a : 24;
            var baslik = Kaynak("TitleBarHeightMax") is double h ? h : 40;
            bildirim.PlacementTarget = TopLevel.GetTopLevel(this);
            bildirim.HorizontalOffset = pay;
            bildirim.VerticalOffset = pay / 3 + baslik;
            bildirim.IsOpen = true;
            if (ilk)
                Dispatcher.UIThread.Post(() => kutu.Opacity = 1, DispatcherPriority.Background);
            else
                kutu.Opacity = 1;
            if (!sonra)
                return;
            zaman.Interval = Kaynak("ToastLife") is TimeSpan l ? l : TimeSpan.FromSeconds(6);
            zaman.Start();
        }

        void Kapat()
        {
            zaman.Stop();
            if (bildirim.Child is not Border kutu || !bildirim.IsOpen)
                return;
            kutu.Opacity = 0;
            var bu = ++nesil;
            var sure = Kaynak("TBase") is TimeSpan d ? d : TimeSpan.FromMilliseconds(240);
            DispatcherTimer.RunOnce(() =>
            {
                if (bu == nesil)
                    bildirim.IsOpen = false;
            }, sure);
        }
    }
}
